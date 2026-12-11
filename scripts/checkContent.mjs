import fs from 'fs'
import path from 'path'

// Runs after `next build`. Fails the build when the site would silently
// publish less than upstream has, or when links the site itself generates
// lead nowhere. Problems in the upstream text (an anchor to a heading that
// does not exist) are reported but do not fail the build.
//
// content-collections skips a document it cannot parse without failing the
// build, so comparing what is on disk with what was generated is the only
// way to notice.

const generated = await import(
  path.resolve('.content-collections/generated/index.js')
)
const { allCips, allCps, allCipAnnexes, allCpsAnnexes } = generated

// Same as MOVED_STUB in lib/annex-slug.ts: stubs are not published.
const MOVED_STUB = /^Moved to \[[^\]]*\]\(\.\/README\.md\)\.?$/i

const errors = []
const warnings = []

function markdownFiles(type) {
  const root = path.join('content', type)
  if (!fs.existsSync(root)) return { main: [], annex: [] }
  const files = fs.globSync('**/*.md', { cwd: root })
  const main = new RegExp(`^${type.toUpperCase()}-[^/]+/page\\.md$`)
  return {
    main: files.filter((f) => main.test(f)),
    annex: files.filter(
      (f) =>
        !main.test(f) &&
        !f.endsWith('README.md') &&
        !MOVED_STUB.test(fs.readFileSync(path.join(root, f), 'utf8').trim()),
    ),
  }
}

const cip = markdownFiles('cip')
const cps = markdownFiles('cps')
const counts = [
  ['CIPs', cip.main.length, allCips.length],
  ['CPSs', cps.main.length, allCps.length],
  ['CIP annexes', cip.annex.length, allCipAnnexes.length],
  ['CPS annexes', cps.annex.length, allCpsAnnexes.length],
]
for (const [label, onDisk, built] of counts) {
  if (onDisk !== built) {
    errors.push(
      `${label}: ${onDisk} files fetched but ${built} built; a file failed to parse`,
    )
  }
}

// Pages, keyed by URL
const pages = new Map()
for (const doc of allCips) pages.set(`/cip/${doc.slug}`, doc.html)
for (const doc of allCps) pages.set(`/cps/${doc.slug}`, doc.html)
const annexUrl = (type, slug) => {
  const parts = slug.split('-')
  return `/${type}/${parts.slice(0, 2).join('-')}/annex/${parts.slice(2).join('-')}`
}
for (const [type, annexes] of [
  ['cip', allCipAnnexes],
  ['cps', allCpsAnnexes],
]) {
  for (const annex of annexes) {
    const url = annexUrl(type, annex.slug)
    if (pages.has(url)) errors.push(`Two annex files share the URL ${url}`)
    pages.set(url, annex.html)
  }
}

// A rendering problem can swallow the rest of a document (an unclosed math
// block once hid 61 of CIP-0201's 73 headings), so compare heading counts.
function sourceHeadings(markdown) {
  let fence = null
  let count = 0
  for (const line of markdown.replace(/^---[\s\S]*?\n---\n/, '').split('\n')) {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)
    if (marker) {
      fence =
        fence === null ? marker[1][0] : marker[1][0] === fence ? null : fence
      continue
    }
    if (fence === null && /^#{1,6}\s+\S/.test(line)) count++
  }
  return count
}
const docSources = [
  ...allCips.map((doc) => ['cip', doc]),
  ...allCps.map((doc) => ['cps', doc]),
  ...allCipAnnexes.map((doc) => ['cip', doc]),
  ...allCpsAnnexes.map((doc) => ['cps', doc]),
]
for (const [type, doc] of docSources) {
  const file = path.join('content', type, doc._meta.filePath)
  if (!fs.existsSync(file)) continue
  const expected = sourceHeadings(fs.readFileSync(file, 'utf8'))
  const rendered = (doc.html.match(/<h[1-6][\s>]/g) ?? []).length
  // A hand-written table of contents heading is removed on purpose
  if (rendered < expected - 1) {
    errors.push(
      `${file}: ${expected} headings in the source but ${rendered} rendered; part of the document is missing`,
    )
  }
}

const idCache = new Map()
const idsOf = (url) => {
  if (!idCache.has(url)) {
    const ids = [...pages.get(url).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
    idCache.set(url, new Set(ids))
  }
  return idCache.get(url)
}
const decode = (value) => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

// Anchors written in a document's HTML carry the 'user-content-' prefix
// (lib/user-content.ts); components/markdown.tsx scrolls '#figure-1' to
// 'user-content-figure-1' in the browser.
const hasAnchor = (url, anchor) =>
  idsOf(url).has(anchor) || idsOf(url).has(`user-content-${anchor}`)

let checked = 0
for (const [url, html] of pages) {
  for (const match of html.matchAll(/<a\s[^>]*href="([^"]*)"/g)) {
    const href = match[1].replace(/&#x26;|&amp;/g, '&')
    if (/^\/(cip|cps)\//.test(href)) {
      checked++
      const [target, anchor] = href.split('#')
      if (!pages.has(target)) {
        errors.push(`${url} links to ${target}, which is not a page`)
      } else if (anchor && !hasAnchor(target, decode(anchor))) {
        warnings.push(`${url} links to ${href}: no such heading`)
      }
    } else if (href.startsWith('/cips/')) {
      checked++
      if (!fs.existsSync(path.join('public', href.split(/[?#]/)[0]))) {
        errors.push(`${url} links to ${href}, which is not a hosted file`)
      }
    }
  }
}

console.log(
  `Content check: ${allCips.length} CIPs, ${allCps.length} CPSs, ` +
    `${allCipAnnexes.length + allCpsAnnexes.length} annexes, ${checked} internal links.`,
)
if (warnings.length) {
  console.log(
    `${warnings.length} links point at headings that do not exist (upstream text):`,
  )
  for (const warning of warnings.slice(0, 20)) console.log(`  ${warning}`)
}
if (errors.length) {
  console.error(`Content check failed:`)
  for (const error of errors) console.error(`  ${error}`)
  process.exit(1)
}

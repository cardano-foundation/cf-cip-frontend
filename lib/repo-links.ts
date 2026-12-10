import fs from 'node:fs'
import path from 'node:path'
import { annexParam, isMovedStub } from './annex-slug'

// Resolves links found in CIP/CPS markdown to where they should point on this
// site. Build-time only (reads content/ from disk).
//
// Links are resolved like GitHub does: relative to the directory of the file
// that contains them, so './x', 'x', '../CIP-0008/README.md' and
// 'schemas/a.json' all work. The resolved repository path is then mapped:
//   merged CIP/CPS        -> /cip/CIP-NNNN (or /cps/...)
//   other markdown file   -> its annex page
//   CIP data file         -> the copy served from /cips/cipN/ (copySpecFiles)
//   image                 -> raw.githubusercontent.com
//   anything else         -> the GitHub file or directory view

const REPO = 'https://github.com/cardano-foundation/CIPs'
const RAW = 'https://raw.githubusercontent.com/cardano-foundation/CIPs/master'
const CONTENT_ROOT = path.resolve(process.cwd(), 'content')
// Keep in sync with scripts/copySpecFiles.mjs
const HOSTED_EXTENSIONS = new Set([
  '.json',
  '.jsonld',
  '.cddl',
  '.nq',
  '.csv',
  '.txt',
])

const DOC_PATH = /^(CIP|CPS)-(\d{4})(?:\/(.*))?$/

type Target = { repoPath: string; suffix: string }

// 'CIP-0030/README.md' -> content/cip/CIP-0030/page.md
function contentPath(repoPath: string): string | null {
  const match = repoPath.match(DOC_PATH)
  if (!match) return null
  const local = repoPath.replace(/(^|\/)README\.md$/i, '$1page.md')
  return path.join(CONTENT_ROOT, match[1].toLowerCase(), local)
}

function stat(file: string | null) {
  if (!file) return null
  try {
    return fs.statSync(file)
  } catch {
    return null
  }
}

function splitSuffix(url: string) {
  const index = url.search(/[?#]/)
  return index === -1
    ? { pathPart: url, suffix: '' }
    : { pathPart: url.slice(0, index), suffix: url.slice(index) }
}

// A relative URL, resolved against the containing file's directory
// ('CIP-0030' or 'CIP-0088/CIPs/0025'). Null for absolute URLs and anchors.
export function resolveRelative(sourceDir: string, url: string): Target | null {
  if (!url || /^([a-z][a-z0-9+.-]*:|#|\/)/i.test(url)) return null
  const { pathPart, suffix } = splitSuffix(url)
  let decoded = pathPart
  try {
    decoded = decodeURI(pathPart)
  } catch {
    // keep as written
  }
  const joined = path.posix.normalize(path.posix.join(sourceDir, decoded))
  if (joined.startsWith('..')) return null
  return { repoPath: joined.replace(/\/$/, ''), suffix }
}

// An absolute link into the CIPs repository's master branch.
export function resolveGithub(url: string): Target | null {
  const match = url.match(
    /^https?:\/\/github\.com\/cardano-foundation\/CIPs\/(?:tree|blob)\/master\/([^?#]*)([?#].*)?$/i,
  )
  if (!match) return null
  return { repoPath: match[1].replace(/\/$/, ''), suffix: match[2] ?? '' }
}

// Page on this site for a repository path, or null if it has none.
export function sitePageFor({ repoPath, suffix }: Target): string | null {
  const match = repoPath.match(DOC_PATH)
  if (!match) return null
  const [, type, number, rest = ''] = match
  const base = `/${type.toLowerCase()}/${type}-${number}`

  if (rest === '' || /^README\.md$/i.test(rest)) {
    return stat(contentPath(`${type}-${number}/README.md`))
      ? base + suffix
      : null
  }

  // A directory with a README renders as an annex page
  const info = stat(contentPath(repoPath))
  if (info?.isDirectory()) {
    return stat(path.join(contentPath(repoPath)!, 'page.md'))
      ? `${base}/annex/${annexParam(`${rest}/page.md`)}${suffix}`
      : null
  }
  if (/\.md$/i.test(rest) && info) {
    if (isMovedStub(fs.readFileSync(contentPath(repoPath)!, 'utf8'))) {
      return base + suffix
    }
    const local = rest.replace(/(^|\/)README\.md$/i, '$1page.md')
    return `${base}/annex/${annexParam(local)}${suffix}`
  }
  return null
}

// Final URL for a link target that is not a page on this site.
export function fileUrlFor({ repoPath, suffix }: Target): string {
  const match = repoPath.match(DOC_PATH)
  const file = contentPath(repoPath)
  const info = stat(file)
  const extension = path.extname(repoPath).toLowerCase()

  if (
    match?.[1] === 'CIP' &&
    match[3] &&
    info?.isFile() &&
    HOSTED_EXTENSIONS.has(extension)
  ) {
    return `/cips/cip${parseInt(match[2], 10)}/${match[3]}${suffix}`
  }
  if (info?.isDirectory() || (!extension && !info)) {
    return `${REPO}/tree/master/${repoPath}${suffix}`
  }
  return `${REPO}/blob/master/${repoPath}${suffix}`
}

export function rawUrlFor({ repoPath, suffix }: Target): string {
  return `${RAW}/${repoPath}${suffix}`
}

// Link href as it should be published.
export function rewriteHref(sourceDir: string, url: string): string {
  const relative = resolveRelative(sourceDir, url)
  if (relative) return sitePageFor(relative) ?? fileUrlFor(relative)

  // Absolute GitHub links stay external unless the site has the page
  const github = resolveGithub(url)
  if (github) return sitePageFor(github) ?? url

  return url
}

// Image src as it should be published.
export function rewriteImageSrc(sourceDir: string, src: string): string {
  const relative = resolveRelative(sourceDir, src)
  return relative ? rawUrlFor(relative) : src
}

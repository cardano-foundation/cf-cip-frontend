import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Element, Root } from 'hast'
import { USER_CONTENT_PREFIX } from './user-content'

const doubled = USER_CONTENT_PREFIX + USER_CONTENT_PREFIX
const KEYS = ['id', 'name', 'ariaDescribedBy', 'ariaLabelledBy'] as const

const once = (value: unknown) =>
  typeof value === 'string' && value.startsWith(doubled)
    ? value.slice(USER_CONTENT_PREFIX.length)
    : value

const decode = (fragment: string) => {
  try {
    return decodeURIComponent(fragment)
  } catch {
    return fragment
  }
}

// Runs right after rehype-sanitize and keeps in-page links working:
// - GFM footnote ids already carry the prefix (remark-rehype adds it), so
//   the sanitizer's second one is removed again.
// - A link to '#figure-1' points at the author's <a id="figure-1">, which is
//   now 'user-content-figure-1', so the link is rewritten to match.
// Links from other pages and from outside the site are resolved in the
// browser by components/markdown.tsx.
const rehypeUserContentIds: Plugin<[], Root> = () => (tree) => {
  // Every link target in the document: ids, and names on <a>
  const ids = new Set<string>()
  visit(tree, 'element', (node: Element) => {
    for (const key of KEYS) {
      const value = node.properties[key]
      if (value === undefined) continue
      node.properties[key] = Array.isArray(value)
        ? (value.map(once) as typeof value)
        : (once(value) as typeof value)
    }
    if (typeof node.properties.id === 'string') ids.add(node.properties.id)
    // <a name="operating-costs"> is a link target too
    if (node.tagName === 'a' && typeof node.properties.name === 'string') {
      ids.add(node.properties.name)
    }
  })

  visit(tree, 'element', (node: Element) => {
    const href = node.properties.href
    if (node.tagName !== 'a' || typeof href !== 'string') return
    if (!href.startsWith('#') || href.startsWith(`#${USER_CONTENT_PREFIX}`)) {
      return
    }
    const target = USER_CONTENT_PREFIX + decode(href.slice(1))
    if (ids.has(target)) node.properties.href = `#${target}`
  })
}

export default rehypeUserContentIds

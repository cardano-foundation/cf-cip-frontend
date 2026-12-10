import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'unified'
import type { Root, RootContent, Text, Link, PhrasingContent } from 'mdast'

interface RemarkLinkMentionsOptions {
  // Directory of the markdown file inside the CIPs repository, e.g.
  // 'CIP-0030' or 'CIP-0088/CIPs/0025'
  sourceDir: string
}

// 'CIP-30', 'CIP-0030', 'CPS-10'. Unhyphenated forms ('CIP30') are mostly
// identifiers in code and are left alone.
const MENTION = /\b(CIP|CPS)-(\d{1,4})\b/g

// Nodes whose text must not become a link
const SKIP = new Set([
  'link',
  'linkReference',
  'definition',
  'heading',
  'code',
  'inlineCode',
  'html',
  'math',
  'inlineMath',
  'image',
  'imageReference',
])

const exists = new Map<string, boolean>()
function docExists(type: string, id: string) {
  const key = `${type}/${id}`
  if (!exists.has(key)) {
    exists.set(
      key,
      fs.existsSync(
        path.join(process.cwd(), 'content', type.toLowerCase(), id, 'page.md'),
      ),
    )
  }
  return exists.get(key)!
}

// Turns plain-text mentions of merged CIPs/CPSs into links. Only the first
// mention of each document per section (## heading) is linked, so prose
// that repeats 'CIP-30' twenty times is not a wall of links. A document never
// links to itself.
const remarkLinkMentions: Plugin<[RemarkLinkMentionsOptions], Root> = (
  options,
) => {
  const self = options.sourceDir.includes('/') ? null : options.sourceDir

  return (tree) => {
    let linked = new Set<string>()

    const splitText = (node: Text): PhrasingContent[] | null => {
      const parts: PhrasingContent[] = []
      let last = 0
      for (const match of node.value.matchAll(MENTION)) {
        const [text, type, number] = match
        const id = `${type}-${number.padStart(4, '0')}`
        if (id === self || linked.has(id) || !docExists(type, id)) continue
        linked.add(id)
        if (match.index > last) {
          parts.push({
            type: 'text',
            value: node.value.slice(last, match.index),
          })
        }
        const link: Link = {
          type: 'link',
          url: `/${type.toLowerCase()}/${id}`,
          children: [{ type: 'text', value: text }],
        }
        parts.push(link)
        last = match.index + text.length
      }
      if (parts.length === 0) return null
      if (last < node.value.length) {
        parts.push({ type: 'text', value: node.value.slice(last) })
      }
      return parts
    }

    const walk = (node: Root | RootContent) => {
      if (SKIP.has(node.type) || !('children' in node)) return
      const children = node.children as RootContent[]
      for (let i = 0; i < children.length; i++) {
        const child = children[i]
        if (child.type === 'text') {
          const parts = splitText(child)
          if (parts) {
            children.splice(i, 1, ...parts)
            i += parts.length - 1
          }
        } else {
          walk(child)
        }
      }
    }

    for (const child of tree.children) {
      if (child.type === 'heading' && child.depth <= 2) linked = new Set()
      walk(child)
    }
  }
}

export default remarkLinkMentions

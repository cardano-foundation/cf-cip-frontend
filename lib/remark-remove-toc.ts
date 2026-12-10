import { visit } from 'unist-util-visit'
import type { Node, Parent } from 'unist'

interface HeadingNode extends Parent {
  type: 'heading'
  depth: number
}

interface ValueNode extends Node {
  value: string
}

interface LinkNode extends Node {
  type: 'link'
  url: string
}

// Hand-written tables of contents duplicate the site's own outline, so they
// are dropped. A section counts as a TOC only when its title is exactly a TOC
// title AND its body is nothing but lists of same-page '#anchor' links: a
// looser match once deleted real spec sections such as CIP-1694's
// 'The contents of the constitution' and CIP-0011's 'address_index value'.
const TOC_TITLES = new Set(['table of contents', 'contents', 'toc'])

export default function remarkRemoveToc() {
  return (tree: Node) => {
    const root = tree as Parent
    const kept: Node[] = []
    const children = root.children

    for (let i = 0; i < children.length; ) {
      const node = children[i]

      if (node.type === 'heading' && isTocTitle(nodeText(node))) {
        const depth = (node as HeadingNode).depth
        let end = i + 1
        while (
          end < children.length &&
          !(
            children[end].type === 'heading' &&
            (children[end] as HeadingNode).depth <= depth
          )
        ) {
          end++
        }
        if (isTocBody(children.slice(i + 1, end))) {
          i = end
          continue
        }
      }

      if (node.type === 'html' && isTocDetailsOpen((node as ValueNode).value)) {
        let end = i + 1
        while (end < children.length && !isDetailsClose(children[end])) end++
        if (end < children.length && isTocBody(children.slice(i + 1, end))) {
          i = end + 1
          continue
        }
      }

      kept.push(node)
      i++
    }

    root.children = kept as Parent['children']
  }
}

function isTocTitle(text: string): boolean {
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  return TOC_TITLES.has(normalized)
}

function isTocBody(nodes: Node[]): boolean {
  const lists = nodes.filter((n) => n.type === 'list')
  if (lists.length === 0) return false

  const onlyListsAndSeparators = nodes.every(
    (n) =>
      n.type === 'list' ||
      n.type === 'thematicBreak' ||
      (n.type === 'html' &&
        /^\s*<!--[\s\S]*-->\s*$/.test((n as ValueNode).value)),
  )
  if (!onlyListsAndSeparators) return false

  const urls: string[] = []
  for (const list of lists) {
    visit(list, 'link', (link: LinkNode) => {
      urls.push(link.url)
    })
  }
  // Tolerate the odd typo in a hand-written TOC (CIP-0140 has '(memory)').
  const anchors = urls.filter((url) => url.startsWith('#')).length
  return urls.length > 0 && anchors / urls.length >= 0.8
}

function isTocDetailsOpen(value: string): boolean {
  const lower = value.toLowerCase()
  if (!lower.includes('<details') || !lower.includes('<summary')) return false
  const summary = lower.match(/<summary[^>]*>([\s\S]*?)<\/summary>/)
  if (!summary) return false
  return isTocTitle(summary[1].replace(/<[^>]+>/g, ' '))
}

function isDetailsClose(node: Node): boolean {
  return (
    node.type === 'html' &&
    (node as ValueNode).value.trim().toLowerCase() === '</details>'
  )
}

function nodeText(node: Node): string {
  if ('value' in node && typeof (node as ValueNode).value === 'string') {
    return (node as ValueNode).value
  }
  if ('children' in node) {
    return (node as Parent).children.map(nodeText).join('')
  }
  return ''
}

import { visit, SKIP } from 'unist-util-visit'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import type { Node, Parent } from 'unist'

interface HtmlNode extends Node {
  type: 'html'
  value: string
}

const COMMENT = /<!--[\s\S]*?-->/g

// Removes HTML comments (<!-- ... -->) so commented-out text in a CIP is not
// published. CommonMark already parses a comment as one raw HTML node, blank
// lines included, so stripping those nodes is enough.
//
// Replaces remark-comment@1.0.0 (unmaintained), whose parser crashes the whole
// build on a comment that starts with a line break, as CIP-0205 has.
export default function remarkStripComments() {
  return (tree: Node) => {
    visit(tree, 'html', (node: HtmlNode, index, parent: Parent | undefined) => {
      if (!parent || index === undefined || !node.value.includes('<!--')) {
        return
      }
      const value = node.value.replace(COMMENT, '')
      if (value.trim() === '') {
        parent.children.splice(index, 1)
        return [SKIP, index]
      }
      node.value = value
    })
  }
}

// The same comments removed from the markdown source itself, for text built
// from it rather than from the page (the search index, page descriptions),
// so commented-out text is not published there either. Comments are found
// by parsing, so a '<!--' inside a code block is kept, as on the page.
export function stripMarkdownComments(markdown: string) {
  const ranges: [number, number][] = []
  visit(
    unified().use(remarkParse).parse(markdown),
    'html',
    (node: HtmlNode) => {
      const start = node.position?.start.offset
      const end = node.position?.end.offset
      if (
        start !== undefined &&
        end !== undefined &&
        node.value.includes('<!--')
      ) {
        ranges.push([start, end])
      }
    },
  )
  let result = markdown
  for (const [start, end] of ranges.reverse()) {
    result =
      result.slice(0, start) +
      result.slice(start, end).replace(COMMENT, '') +
      result.slice(end)
  }
  return result
}

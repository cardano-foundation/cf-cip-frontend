import { visit, EXIT, SKIP } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root, Element } from 'hast'

// Box drawing (U+2500–257F) and block elements (U+2580–259F).
const BOX_DRAWING = /[\u2500-\u259f]/

// Chivo Mono has no box-drawing glyphs, so ASCII diagrams and trees fall back
// glyph by glyph to fonts with other advance widths and stop lining up. This
// marks every <pre> that contains such characters with data-box-drawing;
// content.css gives those blocks a system mono stack that has the full set.
const rehypeBoxDrawing: Plugin<[], Root> = () => (tree) => {
  visit(tree, 'element', (node: Element) => {
    if (node.tagName !== 'pre') return
    if (containsBoxDrawing(node)) node.properties.dataBoxDrawing = ''
    return SKIP
  })
}

function containsBoxDrawing(node: Element): boolean {
  let found = false
  visit(node, 'text', (text) => {
    if (BOX_DRAWING.test(text.value)) {
      found = true
      return EXIT
    }
  })
  return found
}

export default rehypeBoxDrawing

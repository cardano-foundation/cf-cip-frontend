import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root, Element } from 'hast'

const isTableWrap = (node: Root | Element) =>
  node.type === 'element' &&
  Array.isArray(node.properties?.className) &&
  node.properties.className.includes('table-wrap')

// Wraps every content table (markdown and raw HTML) in div.table-wrap, the
// scroll container that carries the table's border, radius and card surface
// (app/styles/content.css). A <table> cannot clip its own rounded corners or
// scroll on its own without losing table layout.
const rehypeWrapTables: Plugin<[], Root> = () => (tree) => {
  visit(tree, 'element', (node: Element, index, parent) => {
    if (node.tagName !== 'table' || !parent || index === undefined) return
    if (isTableWrap(parent)) return
    parent.children[index] = {
      type: 'element',
      tagName: 'div',
      properties: { className: ['table-wrap'] },
      children: [node],
    }
  })
}

export default rehypeWrapTables

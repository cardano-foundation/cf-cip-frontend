import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root, Element } from 'hast'

// Adds a copy button to every code block rendered by rehype-pretty-code. The
// click is handled in components/markdown.tsx by event delegation, so the
// HTML stays static.
const rehypeCopyCode: Plugin<[], Root> = () => (tree) => {
  visit(tree, 'element', (node: Element) => {
    // rehype-pretty-code sets the attribute under its literal name
    const properties = node.properties ?? {}
    const isCodeFigure =
      'data-rehype-pretty-code-figure' in properties ||
      'dataRehypePrettyCodeFigure' in properties
    if (node.tagName !== 'figure' || !isCodeFigure) return
    node.children.push({
      type: 'element',
      tagName: 'button',
      properties: {
        type: 'button',
        className: ['copy-code'],
        dataCopyCode: '',
        ariaLabel: 'Copy code',
      },
      children: [{ type: 'text', value: 'Copy' }],
    })
  })
}

export default rehypeCopyCode

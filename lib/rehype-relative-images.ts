import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root, Element } from 'hast'

// Raw HTML kept by allowDangerousHtml; not part of the base hast types.
type Raw = { type: 'raw'; value: string }
import { rewriteImageSrc } from './repo-links'

interface RehypeRelativeImagesOptions {
  // Directory of the markdown file inside the CIPs repository, e.g.
  // 'CIP-0030' or 'CIP-0088/CIPs/0025'
  sourceDir: string
}

// src attribute of an <img> tag written as raw HTML in the markdown.
const RAW_IMG_SRC = /(<img\b[^>]*?\ssrc\s*=\s*)(["'])(.*?)\2/gi

// Points relative image paths at the upstream repository, resolved against
// the directory of the file that contains them. Covers markdown images and
// <img> tags embedded as raw HTML, which stay unparsed 'raw' nodes.
const rehypeRelativeImages: Plugin<[RehypeRelativeImagesOptions], Root> = (
  options,
) => {
  return (tree) => {
    visit(tree, (node: Root['children'][number] | Root | Raw) => {
      if (node.type === 'element') {
        const element = node as Element
        const src = element.properties?.src
        if (element.tagName === 'img' && typeof src === 'string') {
          element.properties.src = rewriteImageSrc(options.sourceDir, src)
        }
      } else if (node.type === 'raw') {
        node.value = node.value.replace(
          RAW_IMG_SRC,
          (_: string, prefix: string, quote: string, src: string) =>
            `${prefix}${quote}${rewriteImageSrc(options.sourceDir, src)}${quote}`,
        )
      }
    })
  }
}

export default rehypeRelativeImages

import { visit } from 'unist-util-visit'
import type { Plugin } from 'unified'
import type { Root } from 'mdast'
import { rewriteHref } from './repo-links'

interface RemarkRelativeLinksOptions {
  // Directory of the markdown file inside the CIPs repository, e.g.
  // 'CIP-0030' or 'CIP-0088/CIPs/0025'
  sourceDir: string
}

// Rewrites every link (inline and reference-style definitions) to where it
// should go on this site; see lib/repo-links.ts.
const remarkRelativeLinks: Plugin<[RemarkRelativeLinksOptions], Root> = (
  options,
) => {
  return (tree) => {
    visit(tree, ['link', 'definition'], (node) => {
      if ('url' in node && typeof node.url === 'string') {
        node.url = rewriteHref(options.sourceDir, node.url)
      }
    })
  }
}

export default remarkRelativeLinks

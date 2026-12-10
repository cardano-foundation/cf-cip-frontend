import { getDocIndex } from '@/lib/doc-index'
import { SITE_URL } from '@/lib/doc-metadata'
import { markdownUrl } from '@/lib/doc-source'
import type { DocSummary } from '@/lib/doc-types'

// Index for LLMs and other tools (https://llmstxt.org): every document with a
// link to its raw markdown. Prerendered at build time.
export const dynamic = 'force-static'

const line = (doc: DocSummary) => {
  const id = doc.url.split('/').pop()
  const details = [doc.status, doc.category].filter(Boolean).join(', ')
  return `- [${id}: ${doc.title}](${SITE_URL}${markdownUrl(doc.url)})${details ? `: ${details}` : ''}`
}

export function GET() {
  const docs = getDocIndex()
  const body = `# Cardano Improvement Proposals

> Cardano Improvement Proposals (CIPs) describe standards, processes and changes for the Cardano ecosystem; Cardano Problem Statements (CPSs) describe problems that CIPs may solve. The canonical source is https://github.com/cardano-foundation/CIPs.

Each link below is the document's raw markdown, front matter included. Status values: Proposed, Active and Inactive for CIPs; Open and Solved for CPSs. CIP-0001 defines the process, CIP-9999 the CPS process.

## CIPs

${docs
  .filter((doc) => doc.type === 'CIP')
  .map(line)
  .join('\n')}

## CPSs

${docs
  .filter((doc) => doc.type === 'CPS')
  .map(line)
  .join('\n')}

## Optional

- [All documents with metadata (JSON)](${SITE_URL}/documents.json)
- [Recent changes (Atom)](${SITE_URL}/feed.xml)
- [Full-text search index (JSON)](${SITE_URL}/search-index.json)
`
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

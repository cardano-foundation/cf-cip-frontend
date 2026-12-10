import { getSearchIndex } from '@/lib/doc-index'

// Prerendered at build time; fetched by the command palette and /search the
// first time someone searches, instead of bundling every document into JS.
export const dynamic = 'force-static'

export function GET() {
  return Response.json(getSearchIndex())
}

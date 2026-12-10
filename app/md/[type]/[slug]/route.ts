import { docSlugs, docSource } from '@/lib/doc-source'

// Raw markdown of each document, served as /cip/CIP-0030.md and
// /cps/CPS-0001.md (rewritten in next.config.ts) for tools and LLMs.
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return (['cip', 'cps'] as const).flatMap((type) =>
    docSlugs(type).map((slug) => ({ type, slug })),
  )
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ type: string; slug: string }> },
) {
  const { type, slug } = await params
  const source = type === 'cip' || type === 'cps' ? docSource(type, slug) : null
  if (source === null) return new Response('Not found', { status: 404 })
  return new Response(source, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}

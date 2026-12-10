import { allCips, allCps } from 'content-collections'
import { SITE_URL } from '@/lib/doc-metadata'

// Metadata of every merged CIP and CPS for tools and integrations.
// Prerendered at build time.
export const dynamic = 'force-static'

const names = (values: unknown[] | null | undefined) =>
  (values ?? [])
    .map((value) => (typeof value === 'string' ? value : JSON.stringify(value)))
    .map((value) => value.replace(/\s*<[^>]*>/g, '').trim())
    .filter(Boolean)

export function GET() {
  const documents = [
    ...[...allCips]
      .sort((a, b) => a.CIP - b.CIP)
      .map((cip) => ({
        id: cip.slug,
        type: 'CIP',
        number: cip.CIP,
        title: cip.Title,
        status: cip.Status,
        category: cip.Category ?? null,
        authors: names(cip.Authors),
        implementors: names(cip.Implementors),
        created: cip.Created,
        updated: cip.Updated,
        url: `${SITE_URL}/cip/${cip.slug}`,
        markdown: `${SITE_URL}/cip/${cip.slug}.md`,
        source: `https://github.com/cardano-foundation/CIPs/tree/master/${cip.slug}`,
      })),
    ...[...allCps]
      .sort((a, b) => a.CPS - b.CPS)
      .map((cps) => ({
        id: cps.slug,
        type: 'CPS',
        number: cps.CPS,
        title: cps.Title,
        status: cps.Status,
        category: cps.Category ?? null,
        authors: names(cps.Authors),
        implementors: [],
        created: cps.Created,
        updated: cps.Updated,
        url: `${SITE_URL}/cps/${cps.slug}`,
        markdown: `${SITE_URL}/cps/${cps.slug}.md`,
        source: `https://github.com/cardano-foundation/CIPs/tree/master/${cps.slug}`,
      })),
  ]
  return Response.json(documents)
}

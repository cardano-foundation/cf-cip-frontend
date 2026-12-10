// Server-only: imports the full collections. Import from Server Components and
// Route Handlers only; client code receives the slim results via props/fetch.
import { allCips, allCps } from 'content-collections'
import type { DocSummary, SearchIndex } from '@/lib/doc-types'

const baseStatus = (status: string | undefined) =>
  status?.split(' ')[0].toLowerCase() || ''

const cleanNames = (names: unknown[]): string[] =>
  names
    .map((name) =>
      String(name)
        .replace(/<[^>]*>/g, '')
        .trim(),
    )
    .filter(Boolean)

const sortedCips = () => [...allCips].sort((a, b) => a.CIP - b.CIP)
const sortedCps = () => [...allCps].sort((a, b) => a.CPS - b.CPS)

export function getDocIndex(): DocSummary[] {
  return [
    ...sortedCips().map((cip) => ({
      id: `CIP-${cip.CIP}`,
      type: 'CIP' as const,
      number: cip.CIP,
      url: `/cip/${cip.slug}`,
      title: cip.Title,
      status: baseStatus(cip.Status),
      category: cip.Category || '',
      created: cip.Created,
      updated: cip.Updated,
    })),
    ...sortedCps().map((cps) => ({
      id: `CPS-${cps.CPS}`,
      type: 'CPS' as const,
      number: cps.CPS,
      url: `/cps/${cps.slug}`,
      title: cps.Title,
      status: baseStatus(cps.Status),
      category: cps.Category || '',
      created: cps.Created,
      updated: cps.Updated,
    })),
  ]
}

export function getSearchIndex(): SearchIndex {
  const index: SearchIndex = {}
  for (const cip of sortedCips()) {
    index[`/cip/${cip.slug}`] = {
      content: cip.content || '',
      authors: cleanNames(cip.Authors),
      implementors: cleanNames(cip.Implementors ?? []),
    }
  }
  for (const cps of sortedCps()) {
    index[`/cps/${cps.slug}`] = {
      content: cps.content || '',
      authors: cleanNames(cps.Authors),
      implementors: [],
    }
  }
  return index
}

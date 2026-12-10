// Server-only: which documents link to which, from the rendered HTML of every
// CIP, CPS and annex (annex links count for their parent document).
import {
  allCipAnnexes,
  allCips,
  allCps,
  allCpsAnnexes,
} from 'content-collections'
import { getDocIndex } from '@/lib/doc-index'
import type { DocSummary } from '@/lib/doc-types'

const LINK = /href="\/(?:cip|cps)\/((?:CIP|CPS)-\d{4})(?=[/#"])/g

let cache: Map<string, DocSummary[]> | null = null

function build(): Map<string, DocSummary[]> {
  const docs = new Map(
    getDocIndex().map((doc) => [doc.url.split('/').pop()!, doc]),
  )
  const sources = [
    ...allCips.map((doc) => ({ id: doc.slug, html: doc.html })),
    ...allCps.map((doc) => ({ id: doc.slug, html: doc.html })),
    ...allCipAnnexes.map((annex) => ({
      id: annex.cipDirName!,
      html: annex.html,
    })),
    ...allCpsAnnexes.map((annex) => ({
      id: annex.cpsDirName!,
      html: annex.html,
    })),
  ]

  const referrers = new Map<string, Set<string>>()
  for (const { id, html } of sources) {
    for (const [, target] of html.matchAll(LINK)) {
      if (target === id) continue
      if (!referrers.has(target)) referrers.set(target, new Set())
      referrers.get(target)!.add(id)
    }
  }

  const result = new Map<string, DocSummary[]>()
  for (const [target, ids] of referrers) {
    result.set(
      target,
      [...ids]
        .map((id) => docs.get(id))
        .filter((doc): doc is DocSummary => Boolean(doc))
        .sort((a, b) => a.type.localeCompare(b.type) || a.number - b.number),
    )
  }
  return result
}

// Documents that link to the given one ('CIP-0030'), CIPs then CPSs by number.
export function getBacklinks(id: string): DocSummary[] {
  cache ??= build()
  return cache.get(id) ?? []
}

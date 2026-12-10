'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import type { DocSummary, SearchIndex } from '@/lib/doc-types'

const DocIndexContext = createContext<DocSummary[] | null>(null)

export function DocIndexProvider({
  docs,
  children,
}: {
  docs: DocSummary[]
  children: React.ReactNode
}) {
  return (
    <DocIndexContext.Provider value={docs}>{children}</DocIndexContext.Provider>
  )
}

export function useDocIndex(): DocSummary[] {
  const docs = useContext(DocIndexContext)
  if (!docs) {
    throw new Error('useDocIndex must be used within DocIndexProvider')
  }
  return docs
}

// One request per page load, shared by every caller.
let searchIndexPromise: Promise<SearchIndex> | null = null

function loadSearchIndex(): Promise<SearchIndex> {
  searchIndexPromise ??= fetch('/search-index.json')
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response.json() as Promise<SearchIndex>
    })
    .catch((error) => {
      // Allow a retry on the next call; title/ID search keeps working.
      searchIndexPromise = null
      throw error
    })
  return searchIndexPromise
}

// Full-text search data, loaded once `enabled` becomes true. Null until then.
export function useSearchIndex(enabled = true): SearchIndex | null {
  const [index, setIndex] = useState<SearchIndex | null>(null)

  useEffect(() => {
    if (!enabled || index) return
    let cancelled = false
    loadSearchIndex()
      .then((loaded) => {
        if (!cancelled) setIndex(loaded)
      })
      .catch((error) => console.error('Search index failed to load', error))
    return () => {
      cancelled = true
    }
  }, [enabled, index])

  return index
}

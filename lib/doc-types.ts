// Client-safe shapes for the document index. The full collections (compiled
// HTML and markdown of every document) must never be imported from client
// code: they once shipped a 14.5 MB chunk to every visitor.

export type DocType = 'CIP' | 'CPS'

// Everything the sidebar and command palette need to list a document.
// Built on the server (lib/doc-index.ts) and passed down from the layout.
export type DocSummary = {
  id: string // 'CIP-30' (unpadded, as listed in the sidebar)
  type: DocType
  number: number
  url: string // '/cip/CIP-0030'
  title: string
  status: string // base status, lower case: 'active', 'proposed', ...
  category: string
  created: string
  updated: string
}

// Full-text search data, served as /search-index.json and fetched lazily.
export type SearchEntry = {
  content: string
  authors: string[]
  implementors: string[]
}

export type SearchIndex = Record<string, SearchEntry> // keyed by url

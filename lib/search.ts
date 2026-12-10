import React from 'react'
import type { DocSummary, SearchIndex } from '@/lib/doc-types'

export type SearchableItem = {
  id: string
  title: string
  url: string
  type: 'CIP' | 'CPS'
  content: string
  status: string
  category: string
  authors: string[]
  implementors: string[]
  created: string
}

export type ScoredItem = SearchableItem & { score: number }

// Combines the always-available document list with the lazily loaded
// full-text data. Before that data arrives, ID and title search still work.
export function getAllSearchableItems(
  docs: DocSummary[],
  searchIndex: SearchIndex | null = null,
): SearchableItem[] {
  return docs.map((doc) => {
    const entry = searchIndex?.[doc.url]
    return {
      id: doc.id,
      title: doc.title,
      url: doc.url,
      type: doc.type,
      content: entry?.content ?? '',
      status: doc.status,
      category: doc.category,
      authors: entry?.authors ?? [],
      implementors: entry?.implementors ?? [],
      created: doc.created,
    }
  })
}

export function getFilterOptions(items: SearchableItem[]) {
  const categorySet = new Set<string>()
  const statusSet = new Set<string>()
  const typeSet = new Set<string>()
  const authorSet = new Set<string>()
  const implementorSet = new Set<string>()

  items.forEach((item) => {
    if (item.category) categorySet.add(item.category)
    if (item.status) statusSet.add(item.status)
    typeSet.add(item.type)
    item.authors.forEach((a) => {
      if (a) authorSet.add(a)
    })
    item.implementors.forEach((i) => {
      if (i) implementorSet.add(i)
    })
  })

  return {
    categories: [
      { label: 'All Categories', value: '' },
      ...Array.from(categorySet)
        .sort()
        .map((cat) => ({ label: cat, value: cat })),
    ],
    statuses: [
      { label: 'All Statuses', value: '' },
      ...Array.from(statusSet)
        .sort()
        .map((status) => ({
          label: status.charAt(0).toUpperCase() + status.slice(1),
          value: status,
        })),
    ],
    types: [
      { label: 'All Types', value: '' },
      ...Array.from(typeSet)
        .sort()
        .map((type) => ({ label: type, value: type })),
    ],
    authors: [
      { label: 'All Authors', value: '' },
      ...Array.from(authorSet)
        .sort()
        .map((a) => ({ label: a, value: a })),
    ],
    implementors: [
      { label: 'All Implementors', value: '' },
      ...Array.from(implementorSet)
        .sort()
        .map((i) => ({ label: i, value: i })),
    ],
  }
}

// 'CIP-0030', 'cip 30', 'cip30', 'CPS-9' or a bare '30'
const ID_QUERY = /^(cip|cps)?[\s_-]*0*(\d{1,4})$/i

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

type IndexedFields = {
  title: string
  titleWords: string[]
  meta: string
  headings: string
  content: string
}

// Normalised copies of each document's text, keyed by URL so callers that
// rebuild item objects on every keystroke still hit the cache.
const fieldCache = new Map<string, IndexedFields>()

function indexedFields(item: SearchableItem): IndexedFields {
  const key = `${item.url}|${item.content.length}`
  const cached = fieldCache.get(key)
  if (cached) return cached

  const title = normalize(item.title)
  const fields = {
    title: ` ${title} `,
    titleWords: title.split(' '),
    meta: ` ${normalize(
      [...item.authors, ...item.implementors, item.category].join(' '),
    )} `,
    headings: ` ${normalize(
      item.content
        .split('\n')
        .filter((line) => line.trimStart().startsWith('#'))
        .join(' '),
    )} `,
    content: ` ${normalize(item.content)} `,
  }
  fieldCache.set(key, fields)
  return fields
}

function countOccurrences(haystack: string, needle: string, max: number) {
  let count = 0
  let index = haystack.indexOf(needle)
  while (index !== -1 && count < max) {
    count++
    index = haystack.indexOf(needle, index + needle.length)
  }
  return count
}

function documentNumber(item: SearchableItem): number | null {
  if (item.type !== 'CIP' && item.type !== 'CPS') return null
  const match = item.id.match(/(\d+)$/)
  return match ? parseInt(match[1], 10) : null
}

export function scoreItem(item: SearchableItem, query: string): number {
  const raw = query.trim()
  if (!raw) return 0

  let score = 0

  // A query that names a document ('CIP-0030', 'cip 30', '30') puts that
  // document first, whatever else matches.
  const idQuery = raw.match(ID_QUERY)
  if (idQuery) {
    const number = parseInt(idQuery[2], 10)
    const prefix = idQuery[1]?.toUpperCase()
    if (documentNumber(item) === number && (!prefix || prefix === item.type)) {
      score += 1000
    }
  }

  const q = normalize(raw)
  const terms = q.split(' ').filter(Boolean)
  if (terms.length === 0) return score

  const fields = indexedFields(item)

  // Every term must appear somewhere; each field weighs differently.
  let termScore = 0
  for (const term of terms) {
    const padded = ` ${term} `
    let best = 0
    if (fields.titleWords.includes(term)) best = Math.max(best, 50)
    else if (fields.titleWords.some((w) => w.startsWith(term)))
      best = Math.max(best, 40)
    else if (fields.title.includes(term)) best = Math.max(best, 25)
    if (fields.meta.includes(padded)) best = Math.max(best, 35)
    else if (fields.meta.includes(term)) best = Math.max(best, 20)
    if (fields.headings.includes(term)) best = Math.max(best, 15)
    const occurrences = countOccurrences(fields.content, term, 20)
    if (occurrences > 0) best = Math.max(best, 5) + Math.min(occurrences, 20)

    if (best === 0) return score
    termScore += best
  }
  score += termScore

  // Whole-phrase bonuses for multi-word queries
  if (terms.length > 1) {
    if (fields.title.includes(q)) score += 60
    else if (fields.headings.includes(q)) score += 25
    else if (fields.content.includes(q)) score += 15
  }

  return score
}

export type SearchFilters = {
  categories?: string[]
  statuses?: string[]
  types?: string[]
  authors?: string[]
  implementors?: string[]
}

export type SortOption =
  | 'relevance'
  | 'number-asc'
  | 'number-desc'
  | 'title-asc'
  | 'title-desc'
  | 'created-asc'
  | 'created-desc'

function extractNumber(id: string): number {
  const match = id.match(/\d+/)
  return match ? parseInt(match[0], 10) : 0
}

export function searchItems(
  items: SearchableItem[],
  query: string,
  filters: SearchFilters = {},
  sort: SortOption = 'relevance',
  limit?: number,
): ScoredItem[] {
  const {
    categories = [],
    statuses = [],
    types = [],
    authors = [],
    implementors = [],
  } = filters

  // Apply filters
  let filtered = items.filter((item) => {
    if (categories.length > 0 && !categories.includes(item.category)) {
      return false
    }
    if (statuses.length > 0 && !statuses.includes(item.status)) {
      return false
    }
    if (types.length > 0 && !types.includes(item.type)) {
      return false
    }
    if (authors.length > 0 && !item.authors.some((a) => authors.includes(a))) {
      return false
    }
    if (
      implementors.length > 0 &&
      !item.implementors.some((i) => implementors.includes(i))
    ) {
      return false
    }
    return true
  })

  const q = query.trim()

  // If no query, return all filtered items with score 0
  if (!q) {
    const results = filtered.map((item) => ({ ...item, score: 0 }))
    return applySorting(results, sort, limit)
  }

  // Score and filter by match
  const scored = filtered
    .map((item) => ({ ...item, score: scoreItem(item, q) }))
    .filter((item) => item.score > 0)

  return applySorting(scored, sort, limit)
}

function applySorting(
  items: ScoredItem[],
  sort: SortOption,
  limit?: number,
): ScoredItem[] {
  const sorted = [...items]
  const byNumber = (a: ScoredItem, b: ScoredItem) =>
    extractNumber(a.id) - extractNumber(b.id)

  switch (sort) {
    case 'relevance':
      // Without a query every score is 0, so this falls back to number order.
      sorted.sort((a, b) => b.score - a.score || byNumber(a, b))
      break
    case 'number-asc':
      sorted.sort((a, b) => extractNumber(a.id) - extractNumber(b.id))
      break
    case 'number-desc':
      sorted.sort((a, b) => extractNumber(b.id) - extractNumber(a.id))
      break
    case 'title-asc':
      sorted.sort((a, b) => a.title.localeCompare(b.title))
      break
    case 'title-desc':
      sorted.sort((a, b) => b.title.localeCompare(a.title))
      break
    case 'created-asc':
      sorted.sort((a, b) => a.created.localeCompare(b.created))
      break
    case 'created-desc':
      sorted.sort((a, b) => b.created.localeCompare(a.created))
      break
  }

  return limit ? sorted.slice(0, limit) : sorted
}

function queryTerms(searchTerm: string): string[] {
  return searchTerm
    .split(/[^A-Za-z0-9]+/)
    .filter((term) => term.length >= 2)
    .sort((a, b) => b.length - a.length)
}

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function highlightSearchTerm(
  text: string,
  searchTerm: string,
): React.ReactNode {
  if (!searchTerm || !text) return text

  const terms = [searchTerm.trim(), ...queryTerms(searchTerm)].filter(Boolean)
  const regex = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi')
  const lowerTerms = new Set(terms.map((term) => term.toLowerCase()))
  const parts = text.split(regex)

  return parts.map((part, index) => {
    if (lowerTerms.has(part.toLowerCase())) {
      return React.createElement(
        'mark',
        {
          key: index,
          // One highlight style everywhere: tint-strong with primary text.
          // The negative margin keeps the padding out of the text flow, so a
          // match inside a word ("wallet|s") does not open a gap.
          className: 'bg-tint-strong text-foreground -mx-0.5 rounded-sm px-0.5',
        },
        part,
      )
    }
    return part
  })
}

export function getContentSnippet(
  content: string,
  searchTerm: string,
  maxLength: number = 100,
): string {
  if (!content || !searchTerm) return ''

  const lowerContent = content.toLowerCase()
  // Prefer the whole phrase, then the longest single word that occurs
  const candidates = [searchTerm.trim(), ...queryTerms(searchTerm)]
  let index = -1
  for (const candidate of candidates) {
    index = lowerContent.indexOf(candidate.toLowerCase())
    if (index !== -1) break
  }

  if (index === -1) return ''

  const start = Math.max(0, index - Math.floor(maxLength / 2))
  const end = Math.min(content.length, start + maxLength)

  let snippet = content.slice(start, end)

  snippet = snippet
    .replace(/#{1,6}\s*/g, '') // Remove headers
    .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold
    .replace(/\*(.*?)\*/g, '$1') // Remove italic
    .replace(/`(.*?)`/g, '$1') // Remove inline code
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Remove links, keep text
    .trim()

  // Add ellipsis if truncated
  if (start > 0) snippet = '...' + snippet
  if (end < content.length) snippet = snippet + '...'

  return snippet
}

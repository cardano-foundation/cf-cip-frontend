// Server-only: upstream commit history per document, written by
// scripts/fetchLastUpdated.mjs. Empty when building without a fetch.
import fs from 'node:fs'
import { getDocIndex } from '@/lib/doc-index'
import type { DocSummary } from '@/lib/doc-types'

export const REPO_URL = 'https://github.com/cardano-foundation/CIPs'

export type HistoryEntry = {
  sha: string
  date: string
  message: string
  pr: number | null
  bulk: boolean // repository-wide housekeeping commit
}

let cache: Record<string, HistoryEntry[]> | null = null

function readHistory(): Record<string, HistoryEntry[]> {
  if (cache) return cache
  try {
    cache = JSON.parse(fs.readFileSync('./data/history.json', 'utf8'))
  } catch {
    cache = {}
  }
  return cache!
}

// Most recent first. dirName is the upstream directory, e.g. 'CIP-0030'.
export function getHistory(dirName: string): HistoryEntry[] {
  return readHistory()[dirName] ?? []
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

// '29 Sept 2026'; UTC so server output never depends on the build machine.
export const formatDate = (iso: string) => dateFormat.format(new Date(iso))

// Commit subject without the trailing '(#123)' PR reference.
export function commitTitle(entry: HistoryEntry): string {
  return entry.message.replace(/\s*\(#\d+\)\s*$/, '') || entry.sha.slice(0, 7)
}

export function commitUrl(entry: HistoryEntry): string {
  return entry.pr
    ? `${REPO_URL}/pull/${entry.pr}`
    : `${REPO_URL}/commit/${entry.sha}`
}

export type Change = HistoryEntry & { docs: DocSummary[] }

// Substantive commits across all documents, newest first. A commit touching
// several documents is listed once with all of them.
export function getRecentChanges(limit = 50): Change[] {
  const docsByDir = new Map(
    getDocIndex().map((doc) => [doc.url.split('/').pop()!, doc]),
  )
  const bySha = new Map<string, Change>()
  for (const [dirName, entries] of Object.entries(readHistory())) {
    const doc = docsByDir.get(dirName)
    if (!doc) continue
    for (const entry of entries) {
      if (entry.bulk || !entry.date) continue
      const change = bySha.get(entry.sha)
      if (change) change.docs.push(doc)
      else bySha.set(entry.sha, { ...entry, docs: [doc] })
    }
  }
  return [...bySha.values()]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit)
}

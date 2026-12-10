// Server-only: the registry.json published by some CIPs (metadata labels,
// asset name labels, CBOR tags, networks...), as rows for a table.
import fs from 'node:fs'
import path from 'node:path'

export type Registry = {
  columns: { key: string; label: string }[]
  rows: Record<string, string>[]
  url: string // hosted copy, from scripts/copySpecFiles.mjs
}

const label = (key: string) => {
  const words = key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const cell = (value: unknown): string => {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.map(cell).join(', ')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

// slug: 'CIP-0010'. Null when the document has no tabular registry.
export function getRegistry(slug: string): Registry | null {
  const file = path.join(process.cwd(), 'content', 'cip', slug, 'registry.json')
  let data: unknown
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }

  // Arrays of records, or a record of records keyed by name (CIP-0034)
  let records: Record<string, unknown>[]
  let keyColumn: string | null = null
  if (Array.isArray(data)) {
    records = data
  } else if (data && typeof data === 'object') {
    keyColumn = 'key'
    records = Object.entries(data).map(([key, value]) => ({
      key,
      ...(value as Record<string, unknown>),
    }))
  } else {
    return null
  }
  if (
    records.length === 0 ||
    !records.every((r) => r && typeof r === 'object' && !Array.isArray(r))
  ) {
    return null
  }

  const keys: string[] = []
  for (const record of records) {
    for (const key of Object.keys(record)) {
      if (!keys.includes(key)) keys.push(key)
    }
  }

  return {
    columns: keys.map((key) => ({
      key,
      label: key === keyColumn ? 'Key' : label(key),
    })),
    rows: records.map((record) =>
      Object.fromEntries(keys.map((key) => [key, cell(record[key])])),
    ),
    url: `/cips/cip${parseInt(slug.split('-')[1], 10)}/registry.json`,
  }
}

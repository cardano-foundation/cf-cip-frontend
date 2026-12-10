// Server-only: the published markdown of each CIP/CPS, front matter included,
// as fetched from upstream (README.md is stored as page.md).
import fs from 'node:fs'
import path from 'node:path'
import { allCips, allCps } from 'content-collections'

type DocType = 'cip' | 'cps'

const collections = { cip: allCips, cps: allCps }

export function docSlugs(type: DocType): string[] {
  return collections[type].map((doc) => doc.slug)
}

export function docSource(type: DocType, slug: string): string | null {
  const doc = collections[type].find((doc) => doc.slug === slug)
  if (!doc) return null
  return fs.readFileSync(
    path.join(process.cwd(), 'content', type, doc._meta.filePath),
    'utf8',
  )
}

// '/cip/CIP-0030' -> '/cip/CIP-0030.md'
export const markdownUrl = (url: string) => `${url}.md`

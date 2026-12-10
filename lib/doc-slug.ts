import type { DocType } from '@/lib/doc-types'

// Turns any way people write a document ID in a URL ('CIP-0030', 'cip-30',
// 'CIP30', 'cip_30', '30') into the canonical slug 'CIP-0030'. Returns null
// for anything else, so routes can answer 404 instead of crashing with a 500.
export function canonicalDocSlug(type: DocType, slug: string): string | null {
  let value = slug
  try {
    value = decodeURIComponent(slug)
  } catch {
    return null
  }
  const match = value.trim().match(/^(cip|cps)?[-_ ]?0*(\d{1,4})$/i)
  if (!match) return null
  if (match[1] && match[1].toUpperCase() !== type) return null
  return `${type}-${match[2].padStart(4, '0')}`
}

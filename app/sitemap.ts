import type { MetadataRoute } from 'next'
import { allCipAnnexes, allCpsAnnexes } from 'content-collections'
import { getDocIndex } from '@/lib/doc-index'
import { SITE_URL } from '@/lib/doc-metadata'

const lastModified = (date: string | undefined) => {
  const parsed = date ? new Date(date) : null
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed : undefined
}

// Annex slugs are '<DOC>-<annex>', e.g. 'CIP-0088-CIPs-0025'
const annexUrl = (type: 'cip' | 'cps', slug: string) => {
  const parts = slug.split('-')
  return `/${type}/${parts.slice(0, 2).join('-')}/annex/${parts.slice(2).join('-')}`
}

export default function sitemap(): MetadataRoute.Sitemap {
  const docs = getDocIndex()
  const updatedByDoc = new Map(
    docs.map((doc) => [doc.url.split('/').pop()!, lastModified(doc.updated)]),
  )

  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/changes`, changeFrequency: 'daily', priority: 0.6 },
    { url: `${SITE_URL}/proposals`, changeFrequency: 'daily', priority: 0.6 },
    { url: `${SITE_URL}/contributors`, priority: 0.3 },
    ...docs.map((doc) => ({
      url: `${SITE_URL}${doc.url}`,
      lastModified: lastModified(doc.updated),
      priority: 0.8,
    })),
    ...(
      [
        ['cip', allCipAnnexes],
        ['cps', allCpsAnnexes],
      ] as const
    ).flatMap(([type, annexes]) =>
      annexes.map((annex) => ({
        url: `${SITE_URL}${annexUrl(type, annex.slug)}`,
        lastModified: updatedByDoc.get(
          annex.slug.split('-').slice(0, 2).join('-'),
        ),
        priority: 0.4,
      })),
    ),
  ]
}

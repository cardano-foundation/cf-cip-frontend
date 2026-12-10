import type { Metadata } from 'next'

export const SITE_URL = 'https://cips.cardano.org'
export const SITE_NAME = 'Cardano Improvement Proposals'
export const SITE_DESCRIPTION =
  'Home of Cardano Improvement Proposals (CIPs) and Cardano Problem Statements (CPSs).'

// Next merges metadata shallowly: a page that sets `openGraph` or `twitter`
// replaces the layout's, image included. Pages therefore pass these images
// explicitly. Both are generated at build time by app/opengraph-image.tsx and
// app/twitter-image.tsx, which Next serves at these paths.
const openGraphImage = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  type: 'image/png',
  alt: SITE_NAME,
}
const twitterImage = { ...openGraphImage, url: '/twitter-image' }

// First paragraph of the '## Abstract' section, as plain text.
export function abstractSummary(markdown: string, maxLength = 200) {
  const section = markdown.match(
    /^##\s+Abstract\s*$([\s\S]*?)(?=^#{1,6}\s|$(?![\s\S]))/im,
  )
  if (!section) return undefined
  const paragraph = section[1]
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find((block) => block && !block.startsWith('<!--'))
  if (!paragraph) return undefined

  const text = paragraph
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // links
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1') // reference links
    .replace(/<[^>]+>/g, '') // html
    .replace(/[*_`]+/g, '') // emphasis and code marks
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return undefined
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength).replace(/\s+\S*$/, '')}…`
}

export function documentMetadata({
  title,
  path,
  description = SITE_DESCRIPTION,
  markdownPath,
}: {
  title: string
  path: string
  description?: string
  markdownPath?: string // raw markdown version of the page, if any
}): Metadata {
  return {
    title,
    description,
    alternates: {
      canonical: path,
      ...(markdownPath && { types: { 'text/markdown': markdownPath } }),
    },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      type: 'article',
      images: [openGraphImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      creator: '@Cardano_CF',
      images: [twitterImage],
    },
  }
}

import type { NextConfig } from 'next'
import { withContentCollections } from '@content-collections/next'

const nextConfig: NextConfig = {
  pageExtensions: ['js', 'jsx', 'mdx', 'ts', 'tsx'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
    ],
  },
  async headers() {
    return [
      {
        // Specification files copied by scripts/copySpecFiles.mjs; let
        // browser-based schema validators fetch them.
        source: '/cips/:path*',
        headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }],
      },
      {
        // Machine-readable views of the documents
        source:
          '/:path(cip/CIP-\\d{4}\\.md|cps/CPS-\\d{4}\\.md|llms\\.txt|documents\\.json|search-index\\.json|feed\\.xml)',
        headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }],
      },
    ]
  },
  async redirects() {
    return [
      // There is no separate index page; search lists every document.
      { source: '/cip', destination: '/search?type=CIP', permanent: false },
      { source: '/cps', destination: '/search?type=CPS', permanent: false },
    ]
  },
  async rewrites() {
    return [
      {
        source: '/cips/cip:code([0-9]{1,4})',
        destination: '/cip/CIP-:code',
      },
      // Raw markdown: /cip/CIP-0030.md (app/md/[type]/[slug]/route.ts)
      {
        source: '/:type(cip|cps)/:slug([A-Z]{3}-\\d{4})\\.md',
        destination: '/md/:type/:slug',
      },
    ]
  },
}

export default withContentCollections(nextConfig)

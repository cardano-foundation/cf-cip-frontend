import { documentMetadata } from '@/lib/doc-metadata'

// The search page is a Client Component, so its metadata lives here.
export const metadata = {
  ...documentMetadata({
    title: 'Search',
    path: '/search',
    description: 'Search CIPs and CPSs by title, ID or full text.',
  }),
  // Query-string variants are not worth indexing; links are still followed.
  robots: { index: false, follow: true },
}

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}

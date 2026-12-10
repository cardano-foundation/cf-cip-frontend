import Link from 'next/link'
import { allCipAnnexes } from 'content-collections'
import { notFound, permanentRedirect } from 'next/navigation'
import { canonicalDocSlug } from '@/lib/doc-slug'
import { documentMetadata } from '@/lib/doc-metadata'
import Markdown from '@/components/markdown'
import {
  MobileTableOfContents,
  TableOfContents,
} from '@/components/table-of-contents'

export async function generateStaticParams() {
  return allCipAnnexes.map((annex) => {
    const parts = annex.slug.split('-')
    const slugParam = parts.slice(0, 2).join('-')
    const annexParam = parts.slice(2).join('-')
    return { slug: slugParam, annex: annexParam }
  })
}

type AnnexParams = { slug: string; annex: string }

function getAnnexFromParams(slug: string, annexSlug: string) {
  const canonical = canonicalDocSlug('CIP', slug)
  const annex =
    canonical &&
    allCipAnnexes.find((annex) => annex.slug === `${canonical}-${annexSlug}`)
  if (!canonical) notFound()
  // /cip/CIP-0008/annex/CIP-0008 was a 'Moved to README' stub
  if (!annex && annexSlug.toUpperCase() === canonical) {
    permanentRedirect(`/cip/${canonical}`)
  }
  if (!annex) notFound()
  if (slug !== canonical) {
    permanentRedirect(`/cip/${canonical}/annex/${annexSlug}`)
  }
  return { annex, docSlug: canonical, annexName: annexSlug.split('.')[0] }
}

export async function generateMetadata(props: {
  params: Promise<AnnexParams>
}) {
  const params = await props.params
  const { docSlug, annexName } = getAnnexFromParams(params.slug, params.annex)

  return documentMetadata({
    title: `${docSlug} | ${annexName}`,
    path: `/cip/${docSlug}/annex/${params.annex}`,
  })
}

export default async function CipAnnex(props: {
  params: Promise<AnnexParams>
}) {
  const params = await props.params
  const { annex, docSlug, annexName } = getAnnexFromParams(
    params.slug,
    params.annex,
  )

  return (
    <div className="flex w-full max-w-7xl min-w-0 justify-center pt-16 pb-8">
      <div className="w-full max-w-7xl min-w-full px-4 sm:px-6 lg:px-12">
        <div className="relative flex flex-col xl:flex-row xl:gap-12">
          <div className="w-full min-w-0 overflow-hidden xl:max-w-4xl xl:flex-1">
            <article className="min-w-0 space-y-8">
              <header className="space-y-6">
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-muted-foreground font-mono text-2xl font-semibold sm:text-3xl">
                          <Link
                            href={`/cip/${docSlug}`}
                            className="hover:text-foreground uppercase underline-offset-4 hover:underline"
                          >
                            {docSlug}
                          </Link>{' '}
                          - Annex
                        </span>
                      </div>
                    </div>
                    <h1 className="text-3xl leading-tight font-bold tracking-tight break-words sm:text-4xl lg:text-5xl xl:text-6xl">
                      {annexName}
                    </h1>
                  </div>
                </div>
              </header>

              <MobileTableOfContents />

              <div className="typography min-w-full overflow-x-auto break-words">
                <Markdown content={annex.html} />
              </div>
            </article>
          </div>

          <aside className="relative mt-8 space-y-6 xl:mt-0 xl:w-80 xl:shrink-0">
            <div className="sticky top-4 hidden xl:block">
              <TableOfContents />
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

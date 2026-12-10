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
    <div className="flex w-full min-w-0 justify-center pt-[calc(var(--island-clearance,3.625rem)+var(--site-space-md))] pb-16">
      <div className="w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-12">
        {/* Same frame as the CIP page: 768px article, sticky TOC from xl. */}
        <div className="flex w-full max-w-3xl min-w-0 flex-col xl:max-w-[67rem] xl:flex-row xl:gap-12">
          <article className="w-full min-w-0 space-y-12 xl:max-w-3xl xl:flex-1">
            <header className="space-y-4">
              <p className="flex min-h-10 flex-wrap items-center gap-x-2 font-mono text-eyebrow text-muted-foreground">
                <Link
                  href={`/cip/${docSlug}`}
                  className="transition-colors duration-(--site-duration-fast) ease-site hover:text-accent-text"
                >
                  {docSlug}
                </Link>
                <span aria-hidden="true">·</span>
                <span className="eyebrow">Annex</span>
              </p>
              <h1 className="text-h1 text-balance break-words text-foreground">
                {annexName}
              </h1>
            </header>

            <MobileTableOfContents />

            <div className="typography min-w-0 break-words">
              <Markdown content={annex.html} />
            </div>
          </article>

          <aside className="hidden xl:block xl:w-64 xl:shrink-0">
            <div className="sticky top-8">
              <TableOfContents />
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

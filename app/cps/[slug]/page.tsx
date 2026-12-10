import { allCps } from 'content-collections'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import Markdown from '@/components/markdown'
import {
  MobileTableOfContents,
  TableOfContents,
} from '@/components/table-of-contents'
import { OpenButton } from '@/components/open-button'
import { DocumentMetadata } from '@/components/document-metadata'
import { DocumentHistory } from '@/components/document-history'
import { ReferencedBy } from '@/components/referenced-by'
import { OpenChanges } from '@/components/open-changes'
import { findCandidate } from '@/lib/proposals'
import { canonicalDocSlug } from '@/lib/doc-slug'
import { abstractSummary, documentMetadata } from '@/lib/doc-metadata'

export async function generateStaticParams() {
  return allCps.map((cps) => ({ slug: cps.slug }))
}

// Any spelling of the ID (cip-30, CIP30, 30) redirects to /cps/CPS-0030;
// anything unparseable is a 404 rather than a crash.
function getCpsFromParams(slug: string) {
  const canonical = canonicalDocSlug('CPS', slug)
  const cps = canonical && allCps.find((cps) => cps.slug === canonical)
  if (!cps) {
    // A number tentatively given to a proposal still in review
    const candidate = canonical && findCandidate(canonical)
    if (candidate) redirect(candidate.url)
    notFound()
  }
  if (slug !== cps.slug) permanentRedirect(`/cps/${cps.slug}`)
  return cps
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>
}) {
  const params = await props.params
  const cps = getCpsFromParams(params.slug)

  return documentMetadata({
    title: `${cps.slug} | ${cps.Title}`,
    path: `/cps/${cps.slug}`,
    markdownPath: `/cps/${cps.slug}.md`,
    description: abstractSummary(cps.content),
  })
}

export default async function Cps(props: {
  params: Promise<{ slug: string }>
}) {
  const params = await props.params
  const cps = getCpsFromParams(params.slug)

  const cleanedHtml = cps.html ?? ''
  const githubUrl = `https://github.com/cardano-foundation/CIPs/blob/master/${cps.slug}`
  const siteUrl = `https://cips.cardano.org/cps/${cps.slug}`

  return (
    <div className="flex w-full max-w-7xl min-w-0 justify-center pt-16 pb-8">
      <div className="w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-12">
        <div className="relative flex flex-col xl:flex-row xl:gap-12">
          <div className="w-full min-w-0 overflow-hidden xl:max-w-4xl xl:flex-1">
            <article className="min-w-0 space-y-8">
              <header className="space-y-6">
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-muted-foreground font-mono text-2xl font-semibold sm:text-3xl">
                          CPS-{String(cps.CPS).padStart(4, '0')}
                        </span>
                      </div>

                      <OpenButton
                        githubUrl={githubUrl}
                        siteUrl={siteUrl}
                        type="CPS"
                        className="flex"
                      />
                    </div>
                    <h1 className="text-3xl leading-tight font-bold tracking-tight break-words sm:text-4xl lg:text-5xl xl:text-6xl">
                      {cps.Title}
                    </h1>
                  </div>
                </div>

                <DocumentMetadata document={cps} type="CPS" />

                <OpenChanges id={cps.slug} />
              </header>

              <MobileTableOfContents />

              <div className="typography min-w-0 overflow-x-auto break-words">
                <Markdown content={cleanedHtml} />
              </div>

              <ReferencedBy id={cps.slug} />
              <DocumentHistory dirName={cps.slug} />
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

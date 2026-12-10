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
    <div className="flex w-full min-w-0 justify-center pt-[calc(var(--island-clearance,3.625rem)+var(--site-space-md))] pb-16">
      <div className="w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-12">
        {/* Article sized for 18px body text (max 768px), with the sticky
          table of contents beside it from xl up. Shared by CIP, CPS and
          both annex pages. */}
        <div className="flex w-full max-w-3xl min-w-0 flex-col xl:max-w-[67rem] xl:flex-row xl:gap-12">
          <article className="w-full min-w-0 space-y-12 xl:max-w-3xl xl:flex-1">
            <header className="space-y-8">
              <div className="space-y-4">
                <div className="flex min-h-10 items-center justify-between gap-4">
                  <p className="font-mono text-eyebrow text-muted-foreground">
                    CPS-{String(cps.CPS).padStart(4, '0')}
                  </p>
                  <OpenButton
                    githubUrl={githubUrl}
                    siteUrl={siteUrl}
                    type="CPS"
                    className="flex shrink-0"
                  />
                </div>
                <h1 className="text-h1 text-balance break-words text-foreground">
                  {cps.Title}
                </h1>
              </div>

              <DocumentMetadata document={cps} type="CPS" />

              <OpenChanges id={cps.slug} />
            </header>

            <MobileTableOfContents />

            <div className="typography min-w-0 break-words">
              <Markdown content={cleanedHtml} />
            </div>

            <div className="space-y-6">
              <ReferencedBy id={cps.slug} />
              <DocumentHistory dirName={cps.slug} />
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

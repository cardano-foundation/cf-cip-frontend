import { allCips } from 'content-collections'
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
import { RegistryTable } from '@/components/registry-table'
import { getRegistry } from '@/lib/registry'
import { findCandidate } from '@/lib/proposals'
import { canonicalDocSlug } from '@/lib/doc-slug'
import { abstractSummary, documentMetadata } from '@/lib/doc-metadata'

export async function generateStaticParams() {
  return allCips.map((cip) => ({ slug: cip.slug }))
}

// Any spelling of the ID (cip-30, CIP30, 30) redirects to /cip/CIP-0030;
// anything unparseable is a 404 rather than a crash.
function getCipFromParams(slug: string) {
  const canonical = canonicalDocSlug('CIP', slug)
  const cip = canonical && allCips.find((cip) => cip.slug === canonical)
  if (!cip) {
    // A number tentatively given to a proposal still in review
    const candidate = canonical && findCandidate(canonical)
    if (candidate) redirect(candidate.url)
    notFound()
  }
  if (slug !== cip.slug) permanentRedirect(`/cip/${cip.slug}`)
  return cip
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>
}) {
  const params = await props.params
  const cip = getCipFromParams(params.slug)

  return documentMetadata({
    title: `${cip.slug} | ${cip.Title}`,
    path: `/cip/${cip.slug}`,
    markdownPath: `/cip/${cip.slug}.md`,
    description: abstractSummary(cip.content),
  })
}

export default async function Cip(props: {
  params: Promise<{ slug: string }>
}) {
  const params = await props.params
  const cip = getCipFromParams(params.slug)

  const cleanedHtml = cip.html ?? ''
  const registry = getRegistry(cip.slug)
  const githubUrl = `https://github.com/cardano-foundation/CIPs/blob/master/${cip.slug}`
  const siteUrl = `https://cips.cardano.org/cip/${cip.slug}`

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
                    CIP-{String(cip.CIP).padStart(4, '0')}
                  </p>
                  <OpenButton
                    githubUrl={githubUrl}
                    siteUrl={siteUrl}
                    type="CIP"
                    className="flex shrink-0"
                  />
                </div>
                <h1 className="text-h1 text-balance break-words text-foreground">
                  {cip.Title}
                </h1>
              </div>

              <DocumentMetadata document={cip} type="CIP" />

              <OpenChanges id={cip.slug} />
            </header>

            <MobileTableOfContents />

            <div className="typography min-w-0 break-words">
              <Markdown content={cleanedHtml} />
            </div>

            <div className="space-y-6">
              {registry && <RegistryTable registry={registry} />}
              <ReferencedBy id={cip.slug} />
              <DocumentHistory dirName={cip.slug} />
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

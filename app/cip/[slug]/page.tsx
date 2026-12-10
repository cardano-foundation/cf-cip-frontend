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
                          CIP-{String(cip.CIP).padStart(4, '0')}
                        </span>
                      </div>

                      <OpenButton
                        githubUrl={githubUrl}
                        siteUrl={siteUrl}
                        type="CIP"
                        className="flex"
                      />
                    </div>
                    <h1 className="text-3xl leading-tight font-bold tracking-tight break-words sm:text-4xl lg:text-5xl xl:text-6xl">
                      {cip.Title}
                    </h1>
                  </div>
                </div>

                <DocumentMetadata document={cip} type="CIP" />

                <OpenChanges id={cip.slug} />
              </header>

              <MobileTableOfContents />

              <div className="typography min-w-0 overflow-x-auto break-words">
                <Markdown content={cleanedHtml} />
              </div>

              {registry && <RegistryTable registry={registry} />}

              <ReferencedBy id={cip.slug} />
              <DocumentHistory dirName={cip.slug} />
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

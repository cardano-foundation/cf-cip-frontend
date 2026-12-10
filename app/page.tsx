import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  ExternalLinkIcon,
  FileTextIcon,
  UsersIcon,
  GitBranchIcon,
  CodeIcon,
} from 'lucide-react'

// Outline pill on the brand band: on-brand border and text instead of the
// accent colour, which would vanish on Cardano Blue in Light.
const onBrandOutline =
  'border-on-brand text-on-brand focus-visible:outline-on-brand'

// Safety net for narrow columns (320px phones, or md with the sidebar open):
// let the 50px pill grow and wrap its label instead of overflowing the band.
const wrappingCta =
  'h-auto min-h-[50px] max-w-full py-3 text-center whitespace-normal'

export default function About() {
  return (
    <div className="flex w-full min-w-0 justify-center pt-[calc(var(--island-clearance,3.625rem)+var(--site-space-md))] pb-8">
      <div className="w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-12">
        <div className="flex flex-col gap-(--site-section-space-sm) lg:gap-(--site-section-space-md)">
          <section className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <p className="text-eyebrow eyebrow text-accent-text">About</p>
              <h1 className="max-w-4xl text-h1 text-balance">
                Cardano Improvement Proposals
              </h1>
              <p className="max-w-(--site-measure) text-body text-muted-foreground">
                The formal process for proposing, discussing, and implementing
                changes to the Cardano ecosystem.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button asChild size="lg" className={wrappingCta}>
                <Link
                  href="https://github.com/cardano-foundation/CIPs/blob/master/.github/CIP-TEMPLATE.md"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FileTextIcon aria-hidden="true" />
                  CIP template
                  <ExternalLinkIcon aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className={wrappingCta}
              >
                <Link
                  href="https://github.com/cardano-foundation/CIPs/blob/master/.github/CPS-TEMPLATE.md"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FileTextIcon aria-hidden="true" />
                  CPS template
                  <ExternalLinkIcon aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </section>

          <div className="flex flex-col gap-12">
            <section
              aria-labelledby="about-cips"
              className="flex flex-col gap-6 border-t pt-12"
            >
              <h2 id="about-cips" className="text-h2">
                Cardano Improvement Proposals (CIPs)
              </h2>

              <div className="max-w-(--site-measure) space-y-6 text-body">
                <p>
                  A Cardano Improvement Proposal (CIP) is a formalised design
                  document for the Cardano community and the name of the process
                  by which such documents are produced and listed. A CIP
                  provides information or describes a change to the Cardano
                  ecosystem, processes, or environment concisely and in
                  sufficient technical detail. In this CIP, we explain what a
                  CIP is; how the CIP process functions; the role of the CIP
                  Editors; and how users should go about proposing, discussing
                  and structuring a CIP.
                </p>
                <p>
                  The Cardano Foundation intends CIPs to be the primary
                  mechanisms for proposing new features, collecting community
                  input on an issue, and documenting design decisions that have
                  gone into Cardano. Plus, because CIPs are text files in a
                  versioned repository, their revision history is the historical
                  record of significant changes affecting Cardano.
                </p>
              </div>
            </section>

            <section
              aria-labelledby="about-cps"
              className="flex flex-col gap-6 border-t pt-12"
            >
              <h2 id="about-cps" className="text-h2">
                Cardano Problem Statements (CPS)
              </h2>

              <div className="max-w-(--site-measure) space-y-6 text-body">
                <p>
                  A Cardano Problem Statement (CPS) is a formalised document for
                  the Cardano ecosystem and the name of the process by which
                  such documents are produced and listed. CPSs are meant to
                  complement CIPs and live side-by-side in the CIP repository as
                  first-class citizens.
                </p>
              </div>
            </section>
          </div>

          {/* DS Banner / CTA, Brand theme */}
          <section
            aria-labelledby="contribute"
            className="flex flex-col gap-8 rounded-xl bg-brand p-6 text-on-brand sm:p-8 lg:p-12"
          >
            <div className="flex flex-col gap-4">
              <p className="text-eyebrow eyebrow text-(--site-photon)">
                Get involved
              </p>
              <h2 id="contribute" className="text-h2 text-on-brand">
                Ready to contribute?
              </h2>
              <p className="max-w-(--site-measure) text-body text-on-brand">
                Join the Cardano community in shaping the future of the
                ecosystem. Whether you have an idea for improvement or have
                identified a problem that needs solving, your contribution
                matters.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {/* The single Accent action in this view */}
              <Button
                asChild
                variant="accent"
                size="lg"
                className={cn(wrappingCta, 'focus-visible:outline-on-brand')}
              >
                <Link
                  href="https://github.com/cardano-foundation/CIPs"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <GitBranchIcon aria-hidden="true" />
                  Contribute to CIPs
                  <ExternalLinkIcon aria-hidden="true" />
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className={cn(wrappingCta, onBrandOutline)}
              >
                <Link
                  href="https://github.com/cardano-foundation/cf-cip-frontend"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <CodeIcon aria-hidden="true" />
                  Contribute to the website
                  <ExternalLinkIcon aria-hidden="true" />
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className={cn(wrappingCta, onBrandOutline)}
              >
                <Link href="/contributors">
                  <UsersIcon aria-hidden="true" />
                  Meet the contributors
                </Link>
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

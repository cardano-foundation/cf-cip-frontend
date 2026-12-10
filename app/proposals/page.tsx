import Link from 'next/link'
import { ExternalLinkIcon } from 'lucide-react'
import { formatDate } from '@/lib/history'
import { documentMetadata } from '@/lib/doc-metadata'
import { getCandidates, REVIEW_STATES, type Proposal } from '@/lib/proposals'
import { Tag } from '@/components/ui/tag'

const description =
  'New Cardano Improvement Proposals and Problem Statements currently in review as pull requests.'

export const metadata = documentMetadata({
  title: 'Proposals under review',
  path: '/proposals',
  description,
})

// DS content link: accent text, always underlined.
const contentLink =
  'text-accent-text underline decoration-1 underline-offset-[0.2em] hover:decoration-2'

const stateId = (state: string) =>
  `state-${state.toLowerCase().replace(/\s+/g, '-')}`

const proposalLabel = (proposal: Proposal) =>
  proposal.id ? `${proposal.id}?` : `${proposal.type ?? 'CIP'}-????`

function ProposalItem({ proposal }: { proposal: Proposal }) {
  return (
    <li className="flex flex-col gap-1 px-4 py-4 sm:flex-row sm:items-baseline sm:gap-6 sm:px-6">
      <span className="shrink-0 font-mono text-body-xs text-muted-foreground sm:w-24">
        {proposalLabel(proposal)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          href={proposal.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-baseline gap-1.5 text-body text-foreground transition-colors duration-(--site-duration-fast) ease-site hover:text-accent-text"
        >
          {proposal.name}
          <ExternalLinkIcon
            aria-hidden="true"
            className="size-3.5 shrink-0 self-center text-muted-foreground opacity-0 transition-opacity duration-(--site-duration-fast) ease-site group-hover:opacity-100 group-focus-visible:opacity-100"
          />
        </Link>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-muted-foreground">
          <span className="font-mono tabular-nums">#{proposal.number}</span>
          {proposal.category && <span>{proposal.category}</span>}
          {proposal.author && <span>by {proposal.author}</span>}
          <span>
            updated{' '}
            <time dateTime={proposal.updated}>
              {formatDate(proposal.updated)}
            </time>
          </span>
          {proposal.draft && (
            <Tag size="sm" variant="muted">
              Draft
            </Tag>
          )}
        </p>
      </div>
    </li>
  )
}

export default function ProposalsPage() {
  const candidates = getCandidates()
  const known = new Set(REVIEW_STATES.map(({ state }) => state))
  const groups = [
    ...REVIEW_STATES.map(({ state, description }) => ({
      title: state,
      description,
      proposals: candidates.filter((p) => p.state === state),
    })),
    {
      title: 'Not yet triaged',
      description:
        'Pull requests without a review state yet, often drafts still being prepared.',
      proposals: candidates.filter((p) => !p.state || !known.has(p.state)),
    },
  ].filter((group) => group.proposals.length > 0)

  return (
    <div className="flex w-full min-w-0 justify-center pt-[calc(var(--island-clearance,3.625rem)+var(--site-space-md))] pb-8">
      <div className="w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-12">
        <div className="flex max-w-4xl flex-col gap-(--site-section-space-sm)">
          <header className="flex flex-col gap-4">
            <p className="text-eyebrow eyebrow text-accent-text">
              Pull requests
            </p>
            <h1 className="text-h1">Proposals under review</h1>
            <p className="max-w-(--site-measure) text-body text-muted-foreground">
              {description}
            </p>
            <p className="max-w-(--site-measure) text-body-sm text-muted-foreground">
              Anyone can propose a CIP or CPS by opening a pull request; the CIP
              editors review it in public meetings and merge it once it is
              ready. The process is described in{' '}
              <Link href="/cip/CIP-0001" className={contentLink}>
                CIP-0001
              </Link>{' '}
              and{' '}
              <Link href="/cip/CIP-9999" className={contentLink}>
                CIP-9999
              </Link>
              . Numbers ending in ? are tentative.
            </p>
          </header>

          {groups.length === 0 ? (
            <p className="text-body text-muted-foreground">
              No pull request data is available in this build.{' '}
              <Link
                href="https://github.com/cardano-foundation/CIPs/pulls"
                className={contentLink}
              >
                See open pull requests on GitHub
              </Link>
              .
            </p>
          ) : (
            <div className="flex flex-col gap-12">
              {groups.map((group) => (
                <section
                  key={group.title}
                  aria-labelledby={stateId(group.title)}
                  className="flex flex-col gap-4"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                      <h2 id={stateId(group.title)} className="text-h4">
                        {group.title}
                      </h2>
                      <Tag size="sm" variant="muted" className="tabular-nums">
                        <span className="sr-only">Count: </span>
                        {group.proposals.length}
                      </Tag>
                    </div>
                    <p className="text-body-sm text-muted-foreground">
                      {group.description}
                    </p>
                  </div>
                  <ol className="divide-y rounded-lg border bg-card">
                    {group.proposals.map((proposal) => (
                      <ProposalItem key={proposal.number} proposal={proposal} />
                    ))}
                  </ol>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

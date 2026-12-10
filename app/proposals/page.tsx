import Link from 'next/link'
import { ExternalLinkIcon } from 'lucide-react'
import { formatDate } from '@/lib/history'
import { documentMetadata } from '@/lib/doc-metadata'
import { getCandidates, REVIEW_STATES, type Proposal } from '@/lib/proposals'

const description =
  'New Cardano Improvement Proposals and Problem Statements currently in review as pull requests.'

export const metadata = documentMetadata({
  title: 'Proposals under review',
  path: '/proposals',
  description,
})

const stateId = (state: string) =>
  `state-${state.toLowerCase().replace(/\s+/g, '-')}`

const proposalLabel = (proposal: Proposal) =>
  proposal.id ? `${proposal.id}?` : `${proposal.type ?? 'CIP'}-????`

function ProposalItem({ proposal }: { proposal: Proposal }) {
  return (
    <li className="flex flex-col gap-1.5 p-4 sm:flex-row sm:gap-6">
      <span className="text-muted-foreground shrink-0 font-mono text-xs leading-6 sm:w-24">
        {proposalLabel(proposal)}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <Link
          href={proposal.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-baseline gap-1.5 font-medium hover:underline"
        >
          {proposal.name}
          <ExternalLinkIcon className="text-muted-foreground h-3 w-3 shrink-0 self-center opacity-0 group-hover:opacity-100" />
        </Link>
        <p className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs">
          <span>#{proposal.number}</span>
          {proposal.category && <span>{proposal.category}</span>}
          {proposal.author && <span>by {proposal.author}</span>}
          <span>
            updated{' '}
            <time dateTime={proposal.updated}>
              {formatDate(proposal.updated)}
            </time>
          </span>
          {proposal.draft && (
            <span className="bg-muted rounded px-1.5 font-medium">Draft</span>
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
    <div className="flex justify-center pt-16 pb-8">
      <div className="w-full max-w-4xl space-y-10 px-4 sm:px-6 lg:px-12">
        <header className="space-y-3">
          <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
            Proposals under review
          </h1>
          <p className="text-muted-foreground">{description}</p>
          <p className="text-muted-foreground text-sm">
            Anyone can propose a CIP or CPS by opening a pull request; the CIP
            editors review it in public meetings and merge it once it is ready.
            The process is described in{' '}
            <Link href="/cip/CIP-0001" className="underline underline-offset-2">
              CIP-0001
            </Link>{' '}
            and{' '}
            <Link href="/cip/CIP-9999" className="underline underline-offset-2">
              CIP-9999
            </Link>
            . Numbers ending in ? are tentative.
          </p>
        </header>

        {groups.length === 0 ? (
          <p className="text-muted-foreground">
            No pull request data is available in this build.{' '}
            <Link
              href="https://github.com/cardano-foundation/CIPs/pulls"
              className="underline underline-offset-2"
            >
              See open pull requests on GitHub
            </Link>
            .
          </p>
        ) : (
          groups.map((group) => (
            <section
              key={group.title}
              aria-labelledby={stateId(group.title)}
              className="space-y-3"
            >
              <div>
                <h2
                  id={stateId(group.title)}
                  className="flex items-baseline gap-2 text-xl font-semibold"
                >
                  {group.title}
                  <span className="text-muted-foreground text-sm font-normal">
                    {group.proposals.length}
                  </span>
                </h2>
                <p className="text-muted-foreground text-sm">
                  {group.description}
                </p>
              </div>
              <ol className="divide-y rounded-xl border">
                {group.proposals.map((proposal) => (
                  <ProposalItem key={proposal.number} proposal={proposal} />
                ))}
              </ol>
            </section>
          ))
        )}
      </div>
    </div>
  )
}

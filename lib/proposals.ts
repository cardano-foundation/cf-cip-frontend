// Server-only: open pull requests on the CIPs repository, written by
// scripts/fetchProposals.mjs. Empty when building without a fetch.
import fs from 'node:fs'
import { getDocIndex } from '@/lib/doc-index'

export type Proposal = {
  number: number
  title: string
  url: string
  author: string | null
  created: string
  updated: string
  draft: boolean
  state: string | null // editors' 'State: ...' label, e.g. 'Confirmed'
  category: string | null
  kind: 'candidate' | 'update' | 'other'
  type: 'CIP' | 'CPS' | null
  id: string | null // 'CIP-0214' (tentative for candidates), null if '????'
  name: string // title without the 'CIP-XXXX |' prefix
}

// Review states in the order a proposal moves through them, with what each
// one means for a reader. 'Likely Abandoned' is listed last.
export const REVIEW_STATES: { state: string; description: string }[] = [
  {
    state: 'Last Check',
    description: 'In final review; editors expect to merge it soon.',
  },
  {
    state: 'Confirmed',
    description:
      'Accepted by the editors as a candidate. Its number is tentative until merged.',
  },
  {
    state: 'Unconfirmed',
    description:
      'Discussed by the editors but not yet accepted as a candidate.',
  },
  {
    state: 'Triage',
    description:
      'Newly submitted, waiting to be introduced at an editors meeting.',
  },
  {
    state: 'Waiting for Author',
    description:
      'The editors are waiting for changes or answers from the authors.',
  },
  {
    state: 'Likely Abandoned',
    description: 'No recent activity from the authors.',
  },
]

let cache: Proposal[] | null = null

function readProposals(): Proposal[] {
  if (cache) return cache
  let proposals: Proposal[] = []
  try {
    proposals = JSON.parse(fs.readFileSync('./data/proposals.json', 'utf8'))
  } catch {
    // no fetch in this build
  }
  // A change to a number that is not merged yet is still a new proposal
  const merged = new Set(getDocIndex().map((doc) => doc.url.split('/').pop()))
  cache = proposals.map((proposal) =>
    proposal.kind === 'update' && !merged.has(proposal.id ?? '')
      ? { ...proposal, kind: 'candidate' }
      : proposal,
  )
  return cache
}

// New CIPs and CPSs under review, most recently updated first.
export function getCandidates(): Proposal[] {
  return readProposals()
    .filter((proposal) => proposal.kind === 'candidate')
    .sort((a, b) => b.updated.localeCompare(a.updated))
}

// Open pull requests changing a merged document ('CIP-0030').
export function getOpenChanges(id: string): Proposal[] {
  return readProposals().filter(
    (proposal) => proposal.kind === 'update' && proposal.id === id,
  )
}

// The candidate holding a tentative number, if any ('CIP-0214').
export function findCandidate(id: string): Proposal | undefined {
  return getCandidates().find((proposal) => proposal.id === id)
}

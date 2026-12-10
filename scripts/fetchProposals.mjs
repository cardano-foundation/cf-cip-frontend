import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

// Open pull requests on the CIPs repository, classified by their title:
//   'CIP-???? | Title' / 'CPS-???? | Title'  new proposal, no number yet
//   'CIP-0214? | Title'                      new proposal, number tentative
//   'CIP-0030 | Change'                      change to a merged document
// Review state and category come from the 'State: ...' and 'Category: ...'
// labels the editors maintain. Written to data/proposals.json.
const repo = 'cardano-foundation/CIPs'
const outputPath = './data/proposals.json'
const token = process.env.GITHUB_TOKEN
const headers = {
  Accept: 'application/vnd.github+json',
  ...(token ? { Authorization: `token ${token}` } : {}),
}

const TITLE = /^\s*(CIP|CPS)[-\s]?(\?{1,4}|\d{1,4})(\?)?\s*[|:-]\s*(.+)$/i

const labelValue = (labels, prefix) =>
  labels
    .map((label) => label.name)
    .find((name) => name.startsWith(prefix))
    ?.slice(prefix.length)
    .trim() ?? null

function classify(pr) {
  const labels = pr.labels ?? []
  const match = pr.title.match(TITLE)
  const base = {
    number: pr.number,
    title: pr.title.trim(),
    url: pr.html_url,
    author: pr.user?.login ?? null,
    created: pr.created_at,
    updated: pr.updated_at,
    draft: Boolean(pr.draft),
    state: labelValue(labels, 'State:'),
    category: labelValue(labels, 'Category:'),
  }
  if (!match)
    return { ...base, kind: 'other', type: null, id: null, name: base.title }

  const [, type, number, tentative, name] = match
  const upperType = type.toUpperCase()
  const id = /^\d+$/.test(number)
    ? `${upperType}-${number.padStart(4, '0')}`
    : null
  const isCandidate = !id || Boolean(tentative)
  return {
    ...base,
    kind: isCandidate ? 'candidate' : 'update',
    type: upperType,
    id, // assigned or tentative number, null for '????'
    name: name.trim(),
  }
}

async function fetchOpenPulls() {
  const pulls = []
  for (let page = 1; ; page++) {
    const url = `https://api.github.com/repos/${repo}/pulls?state=open&per_page=100&page=${page}`
    const response = await fetch(url, { headers })
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText} for ${url}`)
    }
    const data = await response.json()
    if (!Array.isArray(data)) throw new Error(`Unexpected response for ${url}`)
    pulls.push(...data)
    if (data.length < 100) return pulls
    if (page >= 20) throw new Error('More than 2000 open pull requests?')
  }
}

try {
  const proposals = (await fetchOpenPulls()).map(classify)
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, JSON.stringify(proposals, null, 2))
  const count = (kind) => proposals.filter((p) => p.kind === kind).length
  console.log(
    `Open pull requests: ${count('candidate')} proposals, ${count('update')} changes, ${count('other')} other.`,
  )
} catch (error) {
  console.error(`fetchProposals failed: ${error.message}`)
  process.exit(1)
}

import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'
import fetch from 'node-fetch'

dotenv.config({ path: '.env.local' })

// Records, per CIP/CPS directory upstream, the date of its latest substantive
// commit (data/updated.json) and its recent commit history (data/history.json).
//
// Repository-wide housekeeping commits (link fixes, lint passes) touch dozens
// of directories at once; using them as "last updated" once gave 127 of 170
// documents the same date. A commit is treated as bulk when it appears in the
// history of more than BULK_THRESHOLD directories, and is skipped when picking
// the date. No hand-maintained denylist is needed.
const repo = 'cardano-foundation/CIPs'
const token = process.env.GITHUB_TOKEN
const updatedPath = './data/updated.json'
const historyPath = './data/history.json'
const concurrency = 10
const BULK_THRESHOLD = 10
const HISTORY_LIMIT = 20

const headers = token ? { Authorization: `token ${token}` } : {}

const dirNames = ['cip', 'cps'].flatMap((type) => {
  const dir = path.join('./content', type)
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((name) => /^(CIP|CPS)-\d+$/.test(name))
})

async function fetchCommits(dirName) {
  const url = `https://api.github.com/repos/${repo}/commits?path=${dirName}&per_page=100`
  const response = await fetch(url, { headers })
  if (!response.ok) {
    throw new Error(
      `Failed to fetch commits for ${dirName}. Status code: ${response.status}`,
    )
  }
  const commits = await response.json()
  if (!Array.isArray(commits)) {
    throw new Error(`Unexpected commits response for ${dirName}`)
  }
  return commits.map((c) => {
    const message = c.commit?.message?.split('\n')[0] ?? ''
    const pr = message.match(/\(#(\d+)\)\s*$/)?.[1]
    return {
      sha: c.sha,
      date: c.commit?.committer?.date ?? c.commit?.author?.date ?? null,
      message,
      pr: pr ? Number(pr) : null,
    }
  })
}

const commitsByDir = {}
for (let i = 0; i < dirNames.length; i += concurrency) {
  const batch = dirNames.slice(i, i + concurrency)
  const results = await Promise.all(batch.map(fetchCommits))
  batch.forEach((dirName, j) => {
    commitsByDir[dirName] = results[j]
  })
}

const dirsPerSha = new Map()
for (const commits of Object.values(commitsByDir)) {
  for (const { sha } of commits) {
    dirsPerSha.set(sha, (dirsPerSha.get(sha) ?? 0) + 1)
  }
}
const isBulk = (sha) => (dirsPerSha.get(sha) ?? 0) > BULK_THRESHOLD

const updated = {}
const history = {}
for (const [dirName, commits] of Object.entries(commitsByDir)) {
  const substantive = commits.filter((c) => !isBulk(c.sha) && c.date)
  const latest = substantive[0] ?? commits.find((c) => c.date)
  if (latest) updated[dirName] = latest.date
  history[dirName] = commits.slice(0, HISTORY_LIMIT).map((c) => ({
    ...c,
    bulk: isBulk(c.sha),
  }))
}

const bulkCount = [...dirsPerSha.keys()].filter(isBulk).length
fs.mkdirSync(path.dirname(updatedPath), { recursive: true })
fs.writeFileSync(updatedPath, JSON.stringify(updated, null, 2))
fs.writeFileSync(historyPath, JSON.stringify(history, null, 2))
console.log(
  `Last updated dates written for ${Object.keys(updated).length} documents (${bulkCount} bulk commits skipped).`,
)

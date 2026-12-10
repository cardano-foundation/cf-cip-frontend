import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'

dotenv.config({ path: '.env.local' })

// Downloads every file under the CIP-*/CPS-* directories of the upstream
// repository into ./content/{cip,cps}/<dir>/..., renaming README.md to page.md.
//
// The whole snapshot is taken from a single commit (one recursive tree call),
// written to a temporary directory and only swapped into ./content once every
// file has been downloaded. Any failure exits non-zero so the build stops
// instead of publishing a partial or stale site, and files deleted upstream
// disappear here too.
const repo = 'cardano-foundation/CIPs'
const branch = 'master'
const destination = './content'
const staging = './content.tmp'
const concurrency = 16
const attempts = 4

const token = process.env.GITHUB_TOKEN
const apiHeaders = {
  Accept: 'application/vnd.github+json',
  ...(token ? { Authorization: `token ${token}` } : {}),
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function fetchWithRetry(url, options = {}) {
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url, options)
      if (response.ok) return response
      // 4xx other than rate limiting will not get better by retrying.
      const retryable =
        response.status >= 500 ||
        response.status === 429 ||
        (response.status === 403 &&
          response.headers.get('x-ratelimit-remaining') === '0')
      lastError = new Error(
        `${response.status} ${response.statusText} for ${url}`,
      )
      if (!retryable) break
    } catch (error) {
      lastError = error
    }
    if (attempt < attempts) await sleep(1000 * 2 ** (attempt - 1))
  }
  throw lastError
}

function destinationFor(filePath) {
  const [topDir, ...rest] = filePath.split('/')
  if (rest.length === 0) return null
  const type = topDir.includes('CIP')
    ? 'cip'
    : topDir.includes('CPS')
      ? 'cps'
      : null
  if (!type) return null
  const fileName = rest.pop()
  return path.join(
    type,
    topDir,
    ...rest,
    fileName === 'README.md' ? 'page.md' : fileName,
  )
}

async function main() {
  const branchResponse = await fetchWithRetry(
    `https://api.github.com/repos/${repo}/branches/${branch}`,
    { headers: apiHeaders },
  )
  const commitSha = (await branchResponse.json()).commit?.sha
  if (!commitSha) throw new Error(`Could not resolve ${branch} to a commit`)

  const treeResponse = await fetchWithRetry(
    `https://api.github.com/repos/${repo}/git/trees/${commitSha}?recursive=1`,
    { headers: apiHeaders },
  )
  const tree = await treeResponse.json()
  if (!Array.isArray(tree.tree)) throw new Error('Unexpected tree response')
  if (tree.truncated) {
    throw new Error('Repository tree was truncated by the GitHub API')
  }

  const files = tree.tree
    .filter((entry) => entry.type === 'blob')
    .map((entry) => ({
      source: entry.path,
      target: destinationFor(entry.path),
    }))
    .filter((file) => file.target)

  if (files.length === 0) throw new Error('No CIP/CPS files found upstream')

  console.log(
    `Downloading ${files.length} files from ${repo}@${commitSha.slice(0, 7)}...`,
  )

  fs.rmSync(staging, { recursive: true, force: true })

  const failures = []
  let next = 0
  async function worker() {
    while (next < files.length) {
      const file = files[next++]
      const encoded = file.source.split('/').map(encodeURIComponent).join('/')
      const url = `https://raw.githubusercontent.com/${repo}/${commitSha}/${encoded}`
      try {
        const response = await fetchWithRetry(url)
        const buffer = Buffer.from(await response.arrayBuffer())
        const target = path.join(staging, file.target)
        fs.mkdirSync(path.dirname(target), { recursive: true })
        fs.writeFileSync(target, buffer)
      } catch (error) {
        failures.push(`${file.source}: ${error.message}`)
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker))

  if (failures.length > 0) {
    fs.rmSync(staging, { recursive: true, force: true })
    throw new Error(
      `${failures.length} file(s) failed to download:\n  ${failures.join('\n  ')}`,
    )
  }

  // Swap the complete snapshot into place (keeping the tracked placeholder).
  fs.writeFileSync(path.join(staging, '.gitkeep'), '')
  const previous = `${destination}.old`
  fs.rmSync(previous, { recursive: true, force: true })
  if (fs.existsSync(destination)) fs.renameSync(destination, previous)
  fs.renameSync(staging, destination)
  fs.rmSync(previous, { recursive: true, force: true })

  // Which upstream commit this build shows, for the line in the sidebar
  fs.mkdirSync('./data', { recursive: true })
  fs.writeFileSync(
    './data/build.json',
    JSON.stringify({ sha: commitSha, builtAt: new Date().toISOString() }),
  )

  console.log(`Downloaded ${files.length} files into ${destination}.`)
}

main().catch((error) => {
  console.error(`fetchMainBranch failed: ${error.message}`)
  process.exit(1)
})

// Server-only: the CIPs commit this build was made from, written by
// scripts/fetchMainBranch.mjs. Null when building without a fetch.
import fs from 'node:fs'

export type BuildInfo = { sha: string; url: string; label: string }

export function getBuildInfo(): BuildInfo | null {
  try {
    const { sha, builtAt } = JSON.parse(
      fs.readFileSync('./data/build.json', 'utf8'),
    ) as { sha: string; builtAt: string }
    if (!sha || !builtAt) return null
    // Formatted here, on the server, so the client renders the same text
    const date = new Date(builtAt).toLocaleString('en-GB', {
      // No year, so the line fits the sidebar on one line
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
    })
    return {
      sha: sha.slice(0, 7),
      url: `https://github.com/cardano-foundation/CIPs/commit/${sha}`,
      label: `${date} UTC`,
    }
  } catch {
    return null
  }
}

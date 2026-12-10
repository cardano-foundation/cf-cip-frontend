import Link from 'next/link'
import { ExternalLinkIcon } from 'lucide-react'
import {
  commitTitle,
  commitUrl,
  formatDate,
  getHistory,
  REPO_URL,
  type HistoryEntry,
} from '@/lib/history'

function HistoryItem({ entry }: { entry: HistoryEntry }) {
  return (
    <li className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:gap-4">
      <time
        dateTime={entry.date}
        className="text-body-xs text-muted-foreground shrink-0 font-mono tabular-nums sm:w-28"
      >
        {formatDate(entry.date)}
      </time>
      <Link
        href={commitUrl(entry)}
        target="_blank"
        rel="noopener noreferrer"
        className="text-body-sm text-foreground hover:text-accent-text min-w-0 transition-colors duration-(--site-duration-fast) ease-site"
      >
        {commitTitle(entry)}
        {entry.pr && (
          <span className="text-muted-foreground"> #{entry.pr}</span>
        )}
      </Link>
    </li>
  )
}

// Upstream changes to the document's directory, newest first. Repository-wide
// housekeeping commits are folded away so the substantive edits stand out.
export function DocumentHistory({ dirName }: { dirName: string }) {
  const entries = getHistory(dirName)
  if (entries.length === 0) return null

  const substantive = entries.filter((entry) => !entry.bulk)
  const housekeeping = entries.length - substantive.length

  return (
    <section
      aria-labelledby="document-history"
      className="bg-card space-y-4 rounded-lg border p-6"
    >
      <h2 id="document-history" className="text-h5 text-foreground">
        History
      </h2>
      {substantive.length > 0 && (
        <ol className="divide-y">
          {substantive.map((entry) => (
            <HistoryItem key={entry.sha} entry={entry} />
          ))}
        </ol>
      )}
      <p className="text-body-sm text-muted-foreground flex flex-wrap items-center gap-x-1 border-t pt-4">
        {housekeeping > 0 &&
          `${housekeeping} repository-wide ${housekeeping === 1 ? 'edit' : 'edits'} not shown. `}
        <Link
          href={`${REPO_URL}/commits/master/${dirName}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground hover:text-accent-text inline-flex items-center gap-1 transition-colors duration-(--site-duration-fast) ease-site"
        >
          Full history on GitHub
          <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
        </Link>
      </p>
    </section>
  )
}

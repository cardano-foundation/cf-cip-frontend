import Link from 'next/link'
import { ExternalLinkIcon, HistoryIcon } from 'lucide-react'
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
    <li className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <time
        dateTime={entry.date}
        className="text-muted-foreground shrink-0 font-mono text-xs leading-6 tabular-nums sm:w-24"
      >
        {formatDate(entry.date)}
      </time>
      <Link
        href={commitUrl(entry)}
        target="_blank"
        rel="noopener noreferrer"
        className="text-foreground min-w-0 text-sm leading-6 hover:underline"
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
      className="bg-card/50 space-y-4 rounded-xl border p-6"
    >
      <h2
        id="document-history"
        className="flex items-center gap-2 text-lg font-semibold"
      >
        <HistoryIcon className="text-primary/70 h-4 w-4" />
        History
      </h2>
      <ol className="space-y-2">
        {substantive.map((entry) => (
          <HistoryItem key={entry.sha} entry={entry} />
        ))}
      </ol>
      <p className="text-muted-foreground flex flex-wrap items-center gap-x-1 text-xs">
        {housekeeping > 0 &&
          `${housekeeping} repository-wide ${housekeeping === 1 ? 'edit' : 'edits'} not shown. `}
        <Link
          href={`${REPO_URL}/commits/master/${dirName}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
        >
          Full history on GitHub
          <ExternalLinkIcon className="h-3 w-3" />
        </Link>
      </p>
    </section>
  )
}

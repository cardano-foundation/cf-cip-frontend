import Link from 'next/link'
import { GitPullRequestIcon } from 'lucide-react'
import { formatDate } from '@/lib/history'
import { getOpenChanges } from '@/lib/proposals'

// Open pull requests that would change this document.
export function OpenChanges({ id }: { id: string }) {
  const changes = getOpenChanges(id)
  if (changes.length === 0) return null

  return (
    <section
      aria-labelledby="open-changes"
      className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-6"
    >
      <h2
        id="open-changes"
        className="flex items-center gap-2 text-lg font-semibold"
      >
        <GitPullRequestIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        Proposed changes under review
      </h2>
      <ul className="space-y-2">
        {changes.map((change) => (
          <li key={change.number} className="text-sm">
            <Link
              href={change.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium hover:underline"
            >
              {change.name}
            </Link>
            <span className="text-muted-foreground">
              {' '}
              #{change.number}
              {change.state && ` · ${change.state}`} · updated{' '}
              {formatDate(change.updated)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

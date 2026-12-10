import Link from 'next/link'
import { GitPullRequestIcon } from 'lucide-react'
import { formatDate } from '@/lib/history'
import { getOpenChanges } from '@/lib/proposals'

// Open pull requests that would change this document. A warning-tone DS
// callout: raised surface, 3px warning rule, primary title, warning icon.
export function OpenChanges({ id }: { id: string }) {
  const changes = getOpenChanges(id)
  if (changes.length === 0) return null

  return (
    <section
      aria-labelledby="open-changes"
      className="bg-raised border-l-status-warning space-y-3 rounded-lg border-l-[3px] p-6"
    >
      <h2
        id="open-changes"
        className="text-body-sm text-foreground flex items-center gap-2 font-semibold"
      >
        <GitPullRequestIcon
          aria-hidden="true"
          className="text-status-warning size-4 shrink-0"
        />
        Proposed changes under review
      </h2>
      <ul className="space-y-2">
        {changes.map((change) => (
          <li key={change.number} className="text-body-sm">
            <Link
              href={change.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground hover:text-accent-text font-semibold transition-colors duration-(--site-duration-fast) ease-site"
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

import Link from 'next/link'
import { ExternalLinkIcon, RssIcon } from 'lucide-react'
import {
  commitTitle,
  commitUrl,
  formatDate,
  getRecentChanges,
} from '@/lib/history'
import { documentMetadata } from '@/lib/doc-metadata'

const description =
  'Latest merged changes to Cardano Improvement Proposals and Cardano Problem Statements.'

export const metadata = {
  ...documentMetadata({
    title: 'Recent changes',
    path: '/changes',
    description,
  }),
  alternates: {
    canonical: '/changes',
    types: { 'application/atom+xml': '/feed.xml' },
  },
}

export default function ChangesPage() {
  const changes = getRecentChanges(100)

  return (
    <div className="flex justify-center pt-16 pb-8">
      <div className="w-full max-w-4xl space-y-8 px-4 sm:px-6 lg:px-12">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
              Recent changes
            </h1>
            <p className="text-muted-foreground">{description}</p>
          </div>
          <Link
            href="/feed.xml"
            className="text-muted-foreground hover:text-foreground inline-flex shrink-0 items-center gap-1.5 text-sm"
          >
            <RssIcon className="h-4 w-4" />
            Atom feed
          </Link>
        </header>

        {changes.length === 0 ? (
          <p className="text-muted-foreground">
            No change history is available in this build.
          </p>
        ) : (
          <ol className="divide-y rounded-xl border">
            {changes.map((change) => (
              <li
                key={change.sha}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:gap-6"
              >
                <time
                  dateTime={change.date}
                  className="text-muted-foreground shrink-0 font-mono text-xs leading-6 tabular-nums sm:w-24"
                >
                  {formatDate(change.date)}
                </time>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    {change.docs.map((doc) => (
                      <Link
                        key={doc.url}
                        href={doc.url}
                        title={doc.title}
                        className="bg-muted hover:bg-muted/70 rounded-md px-2 py-0.5 font-mono text-xs font-medium"
                      >
                        {doc.url.split('/').pop()}
                      </Link>
                    ))}
                    {change.docs.length === 1 && (
                      <span className="text-muted-foreground truncate text-xs leading-5">
                        {change.docs[0].title}
                      </span>
                    )}
                  </div>
                  <Link
                    href={commitUrl(change)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-baseline gap-1 text-sm hover:underline"
                  >
                    {commitTitle(change)}
                    {change.pr && (
                      <span className="text-muted-foreground">
                        #{change.pr}
                      </span>
                    )}
                    <ExternalLinkIcon className="text-muted-foreground h-3 w-3 shrink-0 self-center opacity-0 group-hover:opacity-100" />
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

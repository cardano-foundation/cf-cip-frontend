import Link from 'next/link'
import { ExternalLinkIcon, RssIcon } from 'lucide-react'
import {
  commitTitle,
  commitUrl,
  formatDate,
  getRecentChanges,
} from '@/lib/history'
import { documentMetadata } from '@/lib/doc-metadata'
import { Button } from '@/components/ui/button'
import { Tag } from '@/components/ui/tag'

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
    <div className="flex w-full min-w-0 justify-center pt-[calc(var(--island-clearance,3.625rem)+var(--site-space-md))] pb-8">
      <div className="w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-12">
        <div className="flex max-w-4xl flex-col gap-(--site-section-space-sm)">
          <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4">
              <p className="text-eyebrow eyebrow text-accent-text">History</p>
              <h1 className="text-h1">Recent changes</h1>
              <p className="max-w-(--site-measure) text-body text-muted-foreground">
                {description}
              </p>
            </div>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="self-start sm:self-auto"
            >
              <Link href="/feed.xml">
                <RssIcon aria-hidden="true" className="size-3.5" />
                Atom feed
              </Link>
            </Button>
          </header>

          {changes.length === 0 ? (
            <p className="text-body text-muted-foreground">
              No change history is available in this build.
            </p>
          ) : (
            <ol className="divide-y rounded-lg border bg-card">
              {changes.map((change) => (
                <li
                  key={change.sha}
                  className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-baseline sm:gap-6 sm:px-6"
                >
                  <time
                    dateTime={change.date}
                    className="shrink-0 font-mono text-body-xs text-muted-foreground tabular-nums sm:w-24"
                  >
                    {formatDate(change.date)}
                  </time>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      {change.docs.map((doc) => (
                        <Tag
                          key={doc.url}
                          asChild
                          size="sm"
                          variant="outline"
                          className="font-mono"
                        >
                          <Link href={doc.url} title={doc.title}>
                            {doc.url.split('/').pop()}
                          </Link>
                        </Tag>
                      ))}
                      {change.docs.length === 1 && (
                        <span className="min-w-0 flex-[1_1_10rem] truncate text-body-sm text-muted-foreground">
                          {change.docs[0].title}
                        </span>
                      )}
                    </div>
                    <Link
                      href={commitUrl(change)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-baseline gap-1.5 text-body-sm text-foreground transition-colors duration-(--site-duration-fast) ease-site hover:text-accent-text"
                    >
                      <span>
                        {commitTitle(change)}
                        {change.pr && (
                          <span className="font-mono text-muted-foreground tabular-nums">
                            {' '}
                            #{change.pr}
                          </span>
                        )}
                      </span>
                      <ExternalLinkIcon
                        aria-hidden="true"
                        className="size-3.5 shrink-0 self-center text-muted-foreground opacity-0 transition-opacity duration-(--site-duration-fast) ease-site group-hover:opacity-100 group-focus-visible:opacity-100"
                      />
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  )
}

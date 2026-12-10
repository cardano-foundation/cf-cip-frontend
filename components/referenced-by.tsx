import Link from 'next/link'
import { getBacklinks } from '@/lib/backlinks'
import { Tag } from '@/components/ui/tag'

// Other CIPs and CPSs that link to this document.
export function ReferencedBy({ id }: { id: string }) {
  const docs = getBacklinks(id)
  if (docs.length === 0) return null

  return (
    <section
      aria-labelledby="referenced-by"
      className="space-y-4 rounded-lg border bg-card p-6"
    >
      <div className="flex items-center gap-3">
        <h2 id="referenced-by" className="text-h5 text-foreground">
          Referenced by
        </h2>
        {/* Outside the heading so the table of contents reads "Referenced by" */}
        <Tag size="sm" variant="muted" className="tabular-nums">
          <span className="sr-only">Count: </span>
          {docs.length}
        </Tag>
      </div>
      <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {docs.map((doc) => (
          <li key={doc.url} className="min-w-0">
            <Link
              href={doc.url}
              className="group flex min-w-0 items-baseline gap-3 py-1"
            >
              <span className="shrink-0 font-mono text-body-xs text-muted-foreground">
                {doc.url.split('/').pop()}
              </span>
              <span className="truncate text-body-sm text-foreground transition-colors duration-(--site-duration-fast) ease-site group-hover:text-accent-text">
                {doc.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

import Link from 'next/link'
import { LinkIcon } from 'lucide-react'
import { getBacklinks } from '@/lib/backlinks'

// Other CIPs and CPSs that link to this document.
export function ReferencedBy({ id }: { id: string }) {
  const docs = getBacklinks(id)
  if (docs.length === 0) return null

  return (
    <section
      aria-labelledby="referenced-by"
      className="bg-card/50 space-y-4 rounded-xl border p-6"
    >
      <div className="flex items-baseline gap-2">
        <h2
          id="referenced-by"
          className="flex items-center gap-2 text-lg font-semibold"
        >
          <LinkIcon className="text-primary/70 h-4 w-4" />
          Referenced by
        </h2>
        {/* Outside the heading so the table of contents reads "Referenced by" */}
        <span className="text-muted-foreground text-sm">{docs.length}</span>
      </div>
      <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {docs.map((doc) => (
          <li key={doc.url} className="min-w-0">
            <Link
              href={doc.url}
              className="group flex min-w-0 items-baseline gap-2 text-sm"
            >
              <span className="text-muted-foreground shrink-0 font-mono text-xs">
                {doc.url.split('/').pop()}
              </span>
              <span className="truncate group-hover:underline">
                {doc.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

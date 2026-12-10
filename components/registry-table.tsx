'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { DownloadIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import type { Registry } from '@/lib/registry'

const URL_PATTERN = /^https?:\/\/\S+$/
const DOC_PATTERN = /\b(CIP|CPS)-(\d{4})\b/

// Content link style (DS): accent text, always underlined.
const contentLink =
  'text-accent-text underline decoration-1 underline-offset-[0.2em] hover:decoration-2'

function Cell({ value }: { value: string }) {
  if (URL_PATTERN.test(value)) {
    return (
      <Link
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        className={`break-all ${contentLink}`}
      >
        {value.replace(/^https?:\/\//, '')}
      </Link>
    )
  }
  const doc = value.match(DOC_PATTERN)
  if (doc && doc.index !== undefined) {
    return (
      <>
        {value.slice(0, doc.index)}
        <Link
          href={`/${doc[1].toLowerCase()}/${doc[0]}`}
          className={contentLink}
        >
          {doc[0]}
        </Link>
        {value.slice(doc.index + doc[0].length)}
      </>
    )
  }
  return <>{value}</>
}

// A CIP's registry.json as a table, filterable when it is long.
export function RegistryTable({ registry }: { registry: Registry }) {
  const [query, setQuery] = useState('')
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return registry.rows
    return registry.rows.filter((row) =>
      Object.values(row).some((value) => value.toLowerCase().includes(q)),
    )
  }, [registry.rows, query])

  return (
    <section
      aria-labelledby="registry"
      className="bg-card overflow-hidden rounded-lg border"
    >
      <div className="space-y-4 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h2 id="registry" className="text-h5 text-foreground">
              Registry
            </h2>
            {/* Outside the heading so the table of contents reads "Registry" */}
            <span className="text-body-sm text-muted-foreground tabular-nums">
              {registry.rows.length}
            </span>
          </div>
          <Link
            href={registry.url}
            className="text-body-sm text-foreground hover:text-accent-text inline-flex items-center gap-1.5 transition-colors duration-(--site-duration-fast) ease-site"
          >
            <DownloadIcon aria-hidden="true" className="size-4" />
            registry.json
          </Link>
        </div>
        {registry.rows.length > 10 && (
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter entries"
            aria-label="Filter registry entries"
            className="max-w-sm"
          />
        )}
      </div>
      {/* The scroll container is the table's own box, so the header row
          sticks while the rows scroll. Same look as content tables: raised
          header (tint-strong over the card in Dark), Body Small cells,
          hairline rows, no zebra. */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Registry entries"
        className="max-h-[70vh] overflow-auto border-t focus-visible:outline-offset-0"
      >
        <table className="text-body-sm w-full text-left">
          <thead>
            <tr>
              {registry.columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className="bg-raised text-foreground sticky top-0 z-10 px-4 py-2 align-bottom font-semibold shadow-[inset_0_-1px_0_var(--site-border)] dark:bg-card dark:bg-[image:linear-gradient(var(--site-tint-strong),var(--site-tint-strong))]"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row, index) => (
              <tr key={index}>
                {registry.columns.map((column, columnIndex) => (
                  <td
                    key={column.key}
                    className={
                      columnIndex === 0
                        ? 'px-4 py-2 align-top font-mono font-normal whitespace-nowrap'
                        : 'px-4 py-2 align-top'
                    }
                  >
                    <Cell value={row[column.key]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="text-body-sm text-muted-foreground px-4 py-4">
            No entries match.
          </p>
        )}
      </div>
    </section>
  )
}

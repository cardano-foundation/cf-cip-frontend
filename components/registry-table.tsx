'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { DatabaseIcon, DownloadIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import type { Registry } from '@/lib/registry'

const URL_PATTERN = /^https?:\/\/\S+$/
const DOC_PATTERN = /\b(CIP|CPS)-(\d{4})\b/

function Cell({ value }: { value: string }) {
  if (URL_PATTERN.test(value)) {
    return (
      <Link
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all underline underline-offset-2"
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
          className="underline underline-offset-2"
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
      className="bg-card/50 space-y-4 rounded-xl border p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h2
            id="registry"
            className="flex items-center gap-2 text-lg font-semibold"
          >
            <DatabaseIcon className="text-primary/70 h-4 w-4" />
            Registry
          </h2>
          {/* Outside the heading so the table of contents reads "Registry" */}
          <span className="text-muted-foreground text-sm">
            {registry.rows.length}
          </span>
        </div>
        <Link
          href={registry.url}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm"
        >
          <DownloadIcon className="h-4 w-4" />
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
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              {registry.columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className="text-muted-foreground px-3 py-2 text-xs font-medium whitespace-nowrap"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index} className="border-b last:border-0">
                {registry.columns.map((column, columnIndex) => (
                  <td
                    key={column.key}
                    className={
                      columnIndex === 0
                        ? 'px-3 py-2 align-top font-mono text-xs whitespace-nowrap'
                        : 'px-3 py-2 align-top'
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
          <p className="text-muted-foreground px-3 py-4 text-sm">
            No entries match.
          </p>
        )}
      </div>
    </section>
  )
}

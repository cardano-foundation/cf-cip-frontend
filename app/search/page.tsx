'use client'

import { Suspense, useState, useCallback, useId } from 'react'
import Link from 'next/link'
import {
  Search,
  X,
  SearchX,
  SlidersHorizontal,
  ArrowUpDown,
  Check,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import { highlightSearchTerm, getContentSnippet } from '@/lib/search'
import type { SortOption } from '@/lib/search'
import { useSearchState } from '@/hooks/use-search-params'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tag } from '@/components/ui/tag'
import { StatusPill } from '@/components/status-pill'
import { MultiCombobox } from '@/components/ui/multi-combobox'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  moveBetweenRadios,
  popoverFieldTriggerClassName,
} from '@/components/ui/popover'

function SortSelect({
  value,
  options,
  onChange,
}: {
  value: SortOption
  options: { label: string; value: SortOption }[]
  onChange: (value: SortOption) => void
}) {
  const [open, setOpen] = useState(false)
  const labelId = useId()
  const currentLabel = options.find((o) => o.value === value)?.label || 'Sort'

  return (
    <Popover open={open} onOpenChange={setOpen} className="w-auto">
      <PopoverTrigger>
        {/* Same field-styled trigger as the sidebar sort, 40px to line up
            with the filter fields in this panel */}
        <button
          type="button"
          aria-haspopup="dialog"
          className={cn(popoverFieldTriggerClassName, 'h-10')}
        >
          <ArrowUpDown
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <span className="sr-only">Sort by </span>
          {currentLabel}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-44"
        onKeyDown={moveBetweenRadios}
      >
        <div
          role="radiogroup"
          aria-labelledby={labelId}
          className="flex flex-col"
        >
          <p
            id={labelId}
            className="px-3 pt-2 pb-1 text-body-xs eyebrow text-muted-foreground"
          >
            Sort by
          </p>
          {options.map((opt) => {
            const selected = value === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-body-sm transition-colors duration-(--site-duration-fast) ease-site hover:bg-tint-weak focus-visible:outline-offset-0',
                  selected && 'bg-tint-strong font-semibold',
                )}
              >
                <Check
                  aria-hidden="true"
                  className={cn(
                    'size-3.5 shrink-0',
                    selected ? 'opacity-100' : 'opacity-0',
                  )}
                />
                {opt.label}
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function SearchPageContent() {
  const {
    query,
    categories,
    statuses,
    types,
    authors,
    implementors,
    sort,
    sortOptions,
    results,
    filterOptions,
    setQuery,
    setCategories,
    setStatuses,
    setTypes,
    setAuthors,
    setImplementors,
    setSort,
    clearAll,
  } = useSearchState()

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setQuery(e.target.value)
    },
    [setQuery],
  )

  const hasActiveFilters =
    query.length > 0 ||
    categories.length > 0 ||
    statuses.length > 0 ||
    types.length > 0 ||
    authors.length > 0 ||
    implementors.length > 0

  const handleClearAll = useCallback(() => {
    clearAll()
  }, [clearAll])

  const allPills = [
    ...categories.map((v) => ({
      key: `cat-${v}`,
      label: v,
      remove: () => setCategories(categories.filter((c) => c !== v)),
    })),
    ...statuses.map((v) => ({
      key: `stat-${v}`,
      label: v.charAt(0).toUpperCase() + v.slice(1),
      remove: () => setStatuses(statuses.filter((s) => s !== v)),
    })),
    ...types.map((v) => ({
      key: `type-${v}`,
      label: v,
      remove: () => setTypes(types.filter((t) => t !== v)),
    })),
    ...authors.map((v) => ({
      key: `auth-${v}`,
      label: v,
      remove: () => setAuthors(authors.filter((a) => a !== v)),
    })),
    ...implementors.map((v) => ({
      key: `impl-${v}`,
      label: v,
      remove: () => setImplementors(implementors.filter((i) => i !== v)),
    })),
  ]

  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full min-w-0 justify-center pt-[calc(var(--island-clearance,3.625rem)+var(--site-space-md))] pb-8">
      <div className="w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-12">
        <div className="flex flex-col gap-8">
          <header className="flex flex-col gap-4">
            <p className="text-eyebrow eyebrow text-accent-text">Search</p>
            <h1 className="text-h1">Advanced search</h1>
            <p className="max-w-(--site-measure) text-body text-muted-foreground">
              Find CIPs and CPSs by title, ID or full text, then narrow the list
              by type, status, category, author or implementor.
            </p>
          </header>

          <div className="flex flex-col gap-4">
            {/* DS content search field: 60px, radius 12, page surface */}
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-5 size-6 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.5}
              />
              <Input
                value={query}
                onChange={handleInputChange}
                aria-label="Search CIPs and CPSs"
                placeholder="Search CIPs and CPSs by title, ID, or content..."
                className="h-15 w-full rounded-lg pr-5 pl-14 text-base"
                autoFocus
              />
            </div>

            {/* Filter panel */}
            <div className="flex flex-col gap-4 rounded-lg border bg-raised p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <SlidersHorizontal
                    aria-hidden="true"
                    className="size-3.5 text-muted-foreground"
                  />
                  <span className="text-body-xs eyebrow text-muted-foreground">
                    Filters
                  </span>
                  {hasActiveFilters && (
                    <Button variant="ghost" size="sm" onClick={handleClearAll}>
                      <X aria-hidden="true" className="size-3.5" />
                      Clear all
                    </Button>
                  )}
                </div>
                <SortSelect
                  value={sort}
                  options={sortOptions}
                  onChange={setSort}
                />
              </div>
              {/* Columns follow the panel width, not the viewport, so labels
                  stay readable beside the 300px sidebar (md to xl). */}
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-2">
                <MultiCombobox
                  options={filterOptions.types}
                  value={types}
                  onChange={setTypes}
                  placeholder="Type"
                />
                <MultiCombobox
                  options={filterOptions.statuses}
                  value={statuses}
                  onChange={setStatuses}
                  placeholder="Status"
                />
                <MultiCombobox
                  options={filterOptions.categories}
                  value={categories}
                  onChange={setCategories}
                  placeholder="Category"
                />
                <MultiCombobox
                  options={filterOptions.authors}
                  value={authors}
                  onChange={setAuthors}
                  placeholder="Author"
                />
                <MultiCombobox
                  options={filterOptions.implementors}
                  value={implementors}
                  onChange={setImplementors}
                  placeholder="Implementor"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {/* Results summary + active filter pills */}
            <div className="flex flex-wrap items-center gap-2">
              <p
                className="mr-2 text-body-sm text-muted-foreground"
                aria-live="polite"
              >
                {results.length} {results.length === 1 ? 'result' : 'results'}
                {query && (
                  <>
                    {' '}
                    for &ldquo;
                    <span className="text-foreground">{query}</span>
                    &rdquo;
                  </>
                )}
              </p>
              {allPills.map((pill) => (
                <Tag key={pill.key} asChild variant="filled" size="sm">
                  <button
                    type="button"
                    onClick={pill.remove}
                    aria-label={`Remove filter ${pill.label}`}
                  >
                    {pill.label}
                    <X aria-hidden="true" className="size-3" />
                  </button>
                </Tag>
              ))}
            </div>

            {/* Results list */}
            {results.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg border bg-card px-6 py-16 text-center">
                <SearchX
                  aria-hidden="true"
                  className="mb-2 size-10 text-muted-foreground"
                  strokeWidth={1.5}
                />
                <p className="text-h4">No results found</p>
                <p className="text-body-sm text-muted-foreground">
                  Try different search terms or remove some filters.
                </p>
              </div>
            ) : (
              <ol className="divide-y rounded-lg border bg-card">
                {results.map((item) => {
                  const snippet =
                    query.length >= 3
                      ? getContentSnippet(item.content, query, 160)
                      : ''

                  return (
                    <li
                      key={item.id}
                      className="first:rounded-t-lg last:rounded-b-lg"
                    >
                      <Link
                        href={item.url}
                        className="flex flex-col gap-2 rounded-[inherit] px-4 py-4 transition-colors duration-(--site-duration-fast) ease-site hover:bg-tint-weak focus-visible:outline-offset-0 sm:px-6"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="mr-1 font-mono text-body-xs text-muted-foreground">
                            {item.id}
                          </span>
                          <Tag
                            size="sm"
                            variant={item.type === 'CIP' ? 'outline' : 'ghost'}
                          >
                            {item.type}
                          </Tag>
                          <StatusPill status={item.status} size="sm" />
                          {item.category && (
                            <Tag size="sm" variant="muted">
                              {item.category}
                            </Tag>
                          )}
                        </div>
                        <div className="text-body text-foreground">
                          {query
                            ? highlightSearchTerm(item.title, query)
                            : item.title}
                        </div>
                        {snippet && (
                          <div className="line-clamp-2 text-body-sm text-muted-foreground">
                            {highlightSearchTerm(snippet, query)}
                          </div>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchPageContent />
    </Suspense>
  )
}

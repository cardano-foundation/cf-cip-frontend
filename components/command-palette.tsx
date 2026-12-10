'use client'

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  createContext,
  useContext,
  useRef,
} from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  Command as CommandIcon,
  Clock,
  X,
  Filter,
  Globe,
  GitBranch,
  ArrowUp,
  ArrowDown,
  CornerDownLeft,
  ArrowBigUp,
  Settings,
} from 'lucide-react'
import type { VariantProps } from 'class-variance-authority'
import { useDocIndex, useSearchIndex } from '@/components/doc-index-provider'

import { cn } from '@/lib/utils'
import {
  highlightSearchTerm,
  getContentSnippet,
  scoreItem,
  getFilterOptions,
  getAllSearchableItems,
} from '@/lib/search'
import {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tag, type tagVariants } from '@/components/ui/tag'
import { StatusPill } from '@/components/status-pill'
import { MultiCombobox } from '@/components/ui/multi-combobox'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { useSidebarState } from '@/components/sidebar-provider'
import { useTheme } from 'next-themes'
import { ScrollArea } from '@/components/ui/scroll-area'

type Item = {
  id: string
  title: string
  url: string
  type: 'CIP' | 'CPS' | 'Page' | 'Contribute' | 'Other'
  content?: string
  authors?: string[]
  status?: string
}

// Type badges as DS Tags: CIP outline, CPS ghost (tint), other kinds muted
const typeTagVariant: Record<
  Item['type'],
  VariantProps<typeof tagVariants>['variant']
> = {
  CIP: 'outline',
  CPS: 'ghost',
  Page: 'muted',
  Contribute: 'muted',
  Other: 'muted',
}

// kbd hint (06-contract recipe)
function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="pointer-events-none inline-flex h-5 items-center gap-0.5 rounded-sm border bg-card px-1.5 text-body-xs text-muted-foreground shadow-xs select-none [&_svg]:size-3">
      {children}
    </kbd>
  )
}

// Section header: Body XS uppercase label in secondary text
function SectionLabel({
  icon: Icon,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  children: React.ReactNode
}) {
  return (
    <p className="flex items-center gap-2 px-3 pb-1 text-body-xs eyebrow text-muted-foreground">
      <Icon className="size-3.5" />
      {children}
    </p>
  )
}

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const [search, setSearch] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [recentItems, setRecentItems] = useState<string[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false)
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false)
  const dropdownStateRef = useRef({ category: false, status: false })
  const { setQuery, setType } = useSidebarState()
  const router = useRouter()
  // resolvedTheme, not theme: with defaultTheme="system" theme is 'system'
  const { setTheme, resolvedTheme } = useTheme()

  const categoryComboboxRef = useRef<HTMLButtonElement>(null)
  const statusComboboxRef = useRef<HTMLButtonElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  // The element that opened the palette (sidebar search, island search, or
  // whatever had focus on Cmd+K). The palette is opened through context, not
  // a Radix Trigger, so Radix cannot return focus by itself.
  const returnFocusRef = useRef<HTMLElement | null>(null)
  // Set when closing because a result navigates to another route
  const navigatingRef = useRef(false)

  // After a filter dropdown closes, go back to the search field. Only when
  // focus is not already somewhere deliberate: Escape leaves it on the
  // dropdown's trigger (or <body>), Tab-out moves it on to the next control,
  // which must not be stolen back.
  const returnFocusToSearch = useCallback(() => {
    setTimeout(() => {
      const active = document.activeElement
      const settled =
        active &&
        active !== document.body &&
        active !== categoryComboboxRef.current &&
        active !== statusComboboxRef.current
      if (settled) return
      if (searchInputRef.current) {
        searchInputRef.current.focus()
      } else {
        const input = document.querySelector(
          '[data-command-input]',
        ) as HTMLInputElement
        if (input) {
          input.focus()
        }
      }
    }, 100)
  }, [])

  const handleCategoryDropdownChange = useCallback((open: boolean) => {
    dropdownStateRef.current.category = open
    setIsCategoryDropdownOpen(open)
  }, [])

  const handleStatusDropdownChange = useCallback((open: boolean) => {
    dropdownStateRef.current.status = open
    setIsStatusDropdownOpen(open)
  }, [])

  useEffect(() => {
    const stored = localStorage.getItem('command-palette-recent')
    if (stored) {
      try {
        const parsedItems = JSON.parse(stored)
        const filteredItems = parsedItems.filter((id: string) => {
          return !id.startsWith('page-') && !id.startsWith('contribute-')
        })
        setRecentItems(filteredItems)
        if (filteredItems.length !== parsedItems.length) {
          localStorage.setItem(
            'command-palette-recent',
            JSON.stringify(filteredItems),
          )
        }
      } catch (e) {
        setRecentItems([])
      }
    }
  }, [])

  const memoizedRecentItems = useMemo(() => recentItems, [recentItems])

  const docs = useDocIndex()
  // Full text arrives the first time the palette opens
  const searchIndex = useSearchIndex(open)

  const { categories, statuses } = useMemo(
    () => getFilterOptions(getAllSearchableItems(docs)),
    [docs],
  )

  const docsById = useMemo(
    () => new Map(docs.map((doc) => [doc.id, doc])),
    [docs],
  )

  const allItems: Item[] = useMemo(
    () => [
      {
        id: 'page-about',
        title: 'About',
        url: '/',
        type: 'Page' as const,
      },
      {
        id: 'page-proposals',
        title: 'Proposals under review',
        url: '/proposals',
        type: 'Page' as const,
      },
      {
        id: 'page-changes',
        title: 'Recent changes',
        url: '/changes',
        type: 'Page' as const,
      },
      {
        id: 'page-contributors',
        title: 'Contributors',
        url: '/contributors',
        type: 'Page' as const,
      },
      {
        id: 'contribute-website',
        title: 'Contribute to the website',
        url: 'https://github.com/cardano-foundation/cf-cip-frontend',
        type: 'Contribute' as const,
      },
      {
        id: 'contribute-cips',
        title: 'Contribute to CIPs',
        url: 'https://github.com/cardano-foundation/CIPs',
        type: 'Contribute' as const,
      },
      {
        id: 'theme-toggle',
        title:
          resolvedTheme === 'dark'
            ? 'Switch to Light Mode'
            : 'Switch to Dark Mode',
        url: '#',
        type: 'Other' as const,
      },
      ...docs.map((doc) => ({
        id: doc.id,
        title: doc.title,
        url: doc.url,
        type: doc.type,
        content: searchIndex?.[doc.url]?.content ?? '',
        authors: searchIndex?.[doc.url]?.authors ?? [],
        status: doc.status,
      })),
    ],
    [docs, searchIndex, resolvedTheme],
  )

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()

    const filteredByFilters = allItems.filter((item) => {
      if (
        item.type === 'Page' ||
        item.type === 'Contribute' ||
        item.type === 'Other'
      ) {
        return selectedCategories.length === 0 && selectedStatuses.length === 0
      }

      const doc = docsById.get(item.id)

      if (!doc) return false

      if (selectedCategories.length > 0) {
        if (!doc.category || !selectedCategories.includes(doc.category)) {
          return false
        }
      }

      if (selectedStatuses.length > 0) {
        // doc.status is already the base status used by the filter options
        // ('Inactive (reason)' -> 'inactive')
        if (!doc.status || !selectedStatuses.includes(doc.status)) {
          return false
        }
      }

      return true
    })

    if (!q) {
      if (selectedCategories.length > 0 || selectedStatuses.length > 0) {
        return filteredByFilters
      }

      const recentItemsData = memoizedRecentItems
        .map((id) => filteredByFilters.find((item) => item.id === id))
        .filter((item): item is Item => Boolean(item))
        .filter(
          (item) =>
            item.type !== 'Page' &&
            item.type !== 'Contribute' &&
            item.type !== 'Other',
        )

      const staticItems = filteredByFilters.filter(
        (item) =>
          item.type === 'Page' ||
          item.type === 'Contribute' ||
          item.type === 'Other',
      )

      return [...recentItemsData, ...staticItems]
    }

    // Enhanced search algorithm with scoring and full-text search
    const searchResults = filteredByFilters
      .map((item) => {
        const searchableItem = {
          id: item.id,
          title: item.title,
          url: item.url,
          type: item.type as 'CIP' | 'CPS',
          content: item.content || '',
          status: '',
          category: '',
          authors: item.authors ?? [],
          implementors: [] as string[],
          created: '',
        }
        return { ...item, score: scoreItem(searchableItem, q) }
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)

    return searchResults
  }, [
    allItems,
    docsById,
    search,
    memoizedRecentItems,
    selectedCategories,
    selectedStatuses,
  ])

  useEffect(() => {
    setSelectedIndex(0)
  }, [search])

  useEffect(() => {
    setSelectedIndex(0)
  }, [selectedCategories, selectedStatuses])

  useEffect(() => {
    if (selectedIndex >= 0 && open) {
      const selectedElement = document.querySelector(
        `[data-item-index="${selectedIndex}"]`,
      )
      // No `behavior`: the ScrollArea viewport is smooth unless the user
      // prefers reduced motion
      if (selectedElement) {
        selectedElement.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [selectedIndex, open])

  const handleSelect = useCallback(
    (item: Item) => {
      if (
        item.type !== 'Page' &&
        item.type !== 'Contribute' &&
        item.type !== 'Other'
      ) {
        const newRecentItems = [
          item.id,
          ...recentItems.filter((id) => id !== item.id),
        ].slice(0, 5)
        setRecentItems(newRecentItems)
        localStorage.setItem(
          'command-palette-recent',
          JSON.stringify(newRecentItems),
        )
      }

      setTimeout(() => {
        if (
          item.type !== 'Page' &&
          item.type !== 'Contribute' &&
          item.type !== 'Other'
        ) {
          setType(item.type)
          setQuery('')
        }

        if (item.type === 'Other' && item.id === 'theme-toggle') {
          setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
        } else if (item.type === 'Contribute') {
          window.open(item.url, '_blank', 'noopener,noreferrer')
        } else if (item.type !== 'Other') {
          navigatingRef.current = true
          router.push(item.url)
        }

        onOpenChange(false)
        setSearch('')
      }, 0)
    },
    [
      setType,
      setQuery,
      router,
      onOpenChange,
      recentItems,
      setTheme,
      resolvedTheme,
    ],
  )

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!open) return

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setSelectedIndex((prev) => {
            const newIndex = Math.min(prev + 1, filtered.length - 1)
            return newIndex
          })
          break
        case 'ArrowUp':
          e.preventDefault()
          setSelectedIndex((prev) => {
            const newIndex = Math.max(prev - 1, 0)
            return newIndex
          })
          break
        case 'Enter':
          e.preventDefault()
          setSelectedIndex((currentIndex) => {
            if (filtered[currentIndex]) {
              handleSelect(filtered[currentIndex])
            }
            return currentIndex
          })
          break
        case 'Escape':
          return
        case 'c':
        case 'C':
          // Cmd+Shift+C for categories
          if (e.metaKey && e.shiftKey) {
            e.preventDefault()
            e.stopPropagation()
            categoryComboboxRef.current?.click()
          }
          break
        case 's':
        case 'S':
          // Cmd+Shift+S for status
          if (e.metaKey && e.shiftKey) {
            e.preventDefault()
            e.stopPropagation()
            statusComboboxRef.current?.click()
          }
          break
        case 'r':
        case 'R':
          // Cmd+R to reset all filters and search
          if (e.metaKey && !e.shiftKey) {
            e.preventDefault()
            e.stopPropagation()
            setSearch('')
            setSelectedCategories([])
            setSelectedStatuses([])
            setSelectedIndex(0)
          }
          break
      }
    },
    [open, filtered, onOpenChange, handleSelect],
  )

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      const anyDropdownOpen =
        dropdownStateRef.current.category || dropdownStateRef.current.status

      if (!newOpen && anyDropdownOpen) {
        return
      }

      onOpenChange(newOpen)
      if (!newOpen) {
        setSearch('')
        setSelectedIndex(0)
        setSelectedCategories([])
        setSelectedStatuses([])
        dropdownStateRef.current.category = false
        dropdownStateRef.current.status = false
        setIsCategoryDropdownOpen(false)
        setIsStatusDropdownOpen(false)
      }
    },
    [onOpenChange],
  )

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        const input = document.querySelector(
          '[data-command-input]',
        ) as HTMLInputElement
        if (input) {
          input.focus()
          const commandEl = input.closest('[cmdk-root]') as HTMLElement
          if (commandEl) {
            commandEl.focus()
          }
        }
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [open])

  useEffect(() => {
    if (!open) return

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey && e.shiftKey) {
        if (e.key === 'C' || e.key === 'c') {
          e.preventDefault()
          e.stopPropagation()
          categoryComboboxRef.current?.click()
        } else if (e.key === 'S' || e.key === 's') {
          e.preventDefault()
          e.stopPropagation()
          statusComboboxRef.current?.click()
        }
      } else if (e.metaKey && !e.shiftKey && (e.key === 'R' || e.key === 'r')) {
        e.preventDefault()
        e.stopPropagation()
        setSearch('')
        setSelectedCategories([])
        setSelectedStatuses([])
        setSelectedIndex(0)
      } else if (e.key === 'Escape') {
        const stateDropdownOpen =
          dropdownStateRef.current.category || dropdownStateRef.current.status

        const openPopovers = document.querySelectorAll('[data-state="open"]')
        const domDropdownOpen = openPopovers.length > 1

        const anyDropdownOpen = stateDropdownOpen || domDropdownOpen

        if (anyDropdownOpen) {
          return
        }

        e.preventDefault()
        e.stopPropagation()
        onOpenChange(false)
      }
    }

    document.addEventListener('keydown', handleGlobalKeyDown, true)
    return () =>
      document.removeEventListener('keydown', handleGlobalKeyDown, true)
  }, [open])

  useEffect(() => {
    if (!open) return

    const syncDropdownState = () => {
      const openPopovers = document.querySelectorAll('[data-state="open"]')
      const actualDropdownOpen = openPopovers.length > 1

      const currentStateOpen =
        dropdownStateRef.current.category || dropdownStateRef.current.status

      if (currentStateOpen && !actualDropdownOpen) {
        dropdownStateRef.current.category = false
        dropdownStateRef.current.status = false
        setIsCategoryDropdownOpen(false)
        setIsStatusDropdownOpen(false)
      }
    }

    const interval = setInterval(syncDropdownState, 100)
    return () => clearInterval(interval)
  }, [open])

  const noFilters =
    selectedCategories.length === 0 && selectedStatuses.length === 0
  // Recent / Pages / Contribute / Other sections only on the start screen
  const grouped = !search && noFilters
  const listboxId = 'command-palette-results'
  const optionId = (index: number) => `command-palette-option-${index}`

  // Result count for screen readers, settled after typing pauses so it does
  // not speak on every keystroke. Empty on the start screen.
  const statusText = grouped
    ? ''
    : filtered.length === 0
      ? 'No results found'
      : `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'}`
  const [announced, setAnnounced] = useState('')
  useEffect(() => {
    if (!open) {
      setAnnounced('')
      return
    }
    const timer = setTimeout(() => setAnnounced(statusText), 400)
    return () => clearTimeout(timer)
  }, [statusText, open])

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={() => {
            // Runs before focus moves in, so activeElement is the opener.
            // No preventDefault: the search field still gets focus.
            const el = document.activeElement
            returnFocusRef.current =
              el instanceof HTMLElement && el !== document.body ? el : null
            navigatingRef.current = false
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const el = returnFocusRef.current
            returnFocusRef.current = null
            if (navigatingRef.current) {
              // A result opened another page: start from the content area,
              // as after a skip link, rather than back on the opener
              navigatingRef.current = false
              document.getElementById('main')?.focus({ preventScroll: true })
              return
            }
            if (el?.isConnected) el.focus({ preventScroll: true })
          }}
          className={cn(
            // DS modal panel: page surface, radius xl (16), hairline, shadow lg
            'fixed top-4 right-4 left-4 z-50 flex max-h-[min(600px,calc(100dvh-2rem))] w-auto max-w-xl flex-col overflow-hidden rounded-xl border bg-page p-0 text-foreground shadow-lg duration-(--site-duration-base) ease-site data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:top-[50%] sm:right-auto sm:left-[50%] sm:w-full sm:translate-x-[-50%] sm:translate-y-[-50%]',
          )}
        >
          <DialogTitle className="sr-only">Command Palette</DialogTitle>
          <div className="shrink-0 border-b p-3">
            <div className="relative flex items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-4 size-5 text-muted-foreground"
              />
              <Input
                ref={searchInputRef}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search titles, IDs, and content..."
                aria-label="Search CIPs, CPSs and pages"
                role="combobox"
                aria-expanded={true}
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-activedescendant={
                  filtered[selectedIndex] ? optionId(selectedIndex) : undefined
                }
                className="h-12 rounded-lg pr-4 pl-12 sm:pr-16"
                data-command-input
              />
              <span className="pointer-events-none absolute right-3 hidden sm:block">
                <Kbd>Esc</Kbd>
              </span>
            </div>
          </div>

          {/* Always mounted, so changes are announced (a region inserted
              together with its text often is not) */}
          <p
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
          >
            {announced}
          </p>

          {/* Filters */}
          <div className="shrink-0 border-b px-3 py-3">
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <MultiCombobox
                  ref={categoryComboboxRef}
                  options={categories}
                  value={selectedCategories}
                  onChange={setSelectedCategories}
                  placeholder="Categories"
                  className={cn(selectedCategories.length > 0 && 'pr-14')}
                  onClose={returnFocusToSearch}
                  onOpenChange={handleCategoryDropdownChange}
                />
                {selectedCategories.length > 0 && (
                  <button
                    type="button"
                    aria-label="Clear categories"
                    onClick={() => {
                      setSelectedCategories([])
                      returnFocusToSearch()
                    }}
                    className="absolute top-1/2 right-8 grid size-5 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors duration-(--site-duration-fast) ease-site hover:bg-tint-weak hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
              <div className="relative min-w-0 flex-1">
                <MultiCombobox
                  ref={statusComboboxRef}
                  options={statuses}
                  value={selectedStatuses}
                  onChange={setSelectedStatuses}
                  placeholder="Statuses"
                  className={cn(selectedStatuses.length > 0 && 'pr-14')}
                  onClose={returnFocusToSearch}
                  onOpenChange={handleStatusDropdownChange}
                />
                {selectedStatuses.length > 0 && (
                  <button
                    type="button"
                    aria-label="Clear statuses"
                    onClick={() => {
                      setSelectedStatuses([])
                      returnFocusToSearch()
                    }}
                    className="absolute top-1/2 right-8 grid size-5 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors duration-(--site-duration-fast) ease-site hover:bg-tint-weak hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                aria-label="Advanced search"
                className="h-10"
                onClick={() => {
                  const params = new URLSearchParams()
                  if (search) params.set('q', search)
                  if (selectedCategories.length > 0)
                    params.set('category', selectedCategories.join(','))
                  if (selectedStatuses.length > 0)
                    params.set('status', selectedStatuses.join(','))
                  const qs = params.toString()
                  navigatingRef.current = true
                  router.push(qs ? `/search?${qs}` : '/search')
                  onOpenChange(false)
                  setSearch('')
                  setSelectedCategories([])
                  setSelectedStatuses([])
                }}
              >
                <Search />
                <span className="hidden sm:inline">Advanced</span>
              </Button>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-auto">
            {/* Radix wraps the viewport content in a display:table div that
                grows to its widest child (a long URL or hash in a snippet):
                keep it block so rows fit the panel */}
            <ScrollArea
              className="h-96 w-full"
              viewportClassName="[&>div]:block!"
              maskHeight={0}
            >
              <div className="w-full max-w-full p-2">
                {filtered.length === 0 && (search || !noFilters) && (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Search
                      aria-hidden="true"
                      className="mb-3 size-8 text-muted-foreground"
                    />
                    <p className="mb-1 text-body-sm text-foreground">
                      No results found
                    </p>
                    <p className="text-body-xs text-muted-foreground">
                      Try different search terms or filters
                    </p>
                  </div>
                )}
                {/* Kept mounted (empty) so the field's aria-controls always
                    resolves */}
                <div role="listbox" id={listboxId} aria-label="Results">
                  {grouped && memoizedRecentItems.length > 0 && (
                    <div aria-hidden="true" className="pt-1">
                      <SectionLabel icon={Clock}>Recent</SectionLabel>
                    </div>
                  )}
                  {filtered.map((item, index) => {
                    const isFirstOfType =
                      grouped &&
                      (index === 0 || filtered[index - 1].type !== item.type)
                    const section =
                      item.type === 'Page'
                        ? { icon: Globe, label: 'Pages' }
                        : item.type === 'Contribute'
                          ? { icon: GitBranch, label: 'Contribute' }
                          : item.type === 'Other'
                            ? { icon: Settings, label: 'Other' }
                            : null
                    const isDoc = item.type === 'CIP' || item.type === 'CPS'
                    const snippet =
                      search.length >= 3 && item.content && isDoc
                        ? getContentSnippet(item.content, search)
                        : ''

                    return (
                      <div key={item.id} role="none">
                        {isFirstOfType && section && (
                          <div aria-hidden="true" className="pt-4">
                            <SectionLabel icon={section.icon}>
                              {section.label}
                            </SectionLabel>
                          </div>
                        )}
                        <div
                          role="option"
                          id={optionId(index)}
                          aria-selected={index === selectedIndex}
                          data-item-index={index}
                          onClick={() => handleSelect(item)}
                          className={cn(
                            // DS result row, like the sidebar rows
                            'mb-0.5 flex w-full max-w-full cursor-pointer flex-col gap-1 rounded-md px-3 py-2 transition-colors duration-(--site-duration-fast) ease-site hover:bg-tint-weak',
                            index === selectedIndex &&
                              'bg-tint-strong hover:bg-tint-strong',
                          )}
                        >
                          <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                            {isDoc ? (
                              // Primary text on the selected row: secondary
                              // text on tint-strong is under 4.5:1 in Light
                              <span
                                className={cn(
                                  'font-mono text-body-xs text-muted-foreground',
                                  index === selectedIndex && 'text-foreground',
                                )}
                              >
                                {item.id}
                              </span>
                            ) : (
                              section && (
                                <section.icon
                                  aria-hidden="true"
                                  className="size-4 text-muted-foreground"
                                />
                              )
                            )}
                            <span className="min-w-0 truncate text-body-sm">
                              {item.title}
                            </span>
                            <span className="flex items-center gap-2">
                              {item.status && (
                                <StatusPill
                                  status={item.status}
                                  size="sm"
                                  className="hidden sm:inline-flex"
                                />
                              )}
                              <Tag
                                size="sm"
                                variant={typeTagVariant[item.type]}
                              >
                                {item.type}
                              </Tag>
                            </span>
                          </div>
                          {snippet && (
                            <div
                              className={cn(
                                'line-clamp-2 text-body-xs wrap-anywhere text-muted-foreground',
                                // The mark's tint-strong is lost on the
                                // tint-strong row: carry it with weight
                                index === selectedIndex &&
                                  'text-foreground [&_mark]:font-semibold',
                              )}
                            >
                              {highlightSearchTerm(snippet, search)}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </ScrollArea>
          </div>

          <div className="hidden shrink-0 flex-wrap items-center justify-center gap-x-5 gap-y-1 border-t px-4 py-2 text-body-xs text-muted-foreground sm:flex">
            <span className="flex items-center gap-1.5">
              <Kbd>
                <ArrowUp />
                <ArrowDown />
              </Kbd>
              Navigate
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>
                <CornerDownLeft />
              </Kbd>
              Open
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>
                <CommandIcon />
                <ArrowBigUp />C
              </Kbd>
              Category
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>
                <CommandIcon />
                <ArrowBigUp />S
              </Kbd>
              Status
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>
                <CommandIcon />R
              </Kbd>
              Reset
            </span>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}

type CommandPaletteContextType = {
  open: boolean
  setOpen: (open: boolean) => void
}

const CommandPaletteContext = createContext<CommandPaletteContextType | null>(
  null,
)

export function CommandPaletteProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <CommandPaletteContext.Provider value={{ open, setOpen }}>
      {children}
    </CommandPaletteContext.Provider>
  )
}

export function useCommandPalette() {
  const context = useContext(CommandPaletteContext)
  if (!context) {
    throw new Error(
      'useCommandPalette must be used within CommandPaletteProvider',
    )
  }
  return context
}

'use client'

import {
  Search as SearchIcon,
  Command,
  Info,
  GitPullRequest,
  History,
  Users,
  ArrowUpDown,
  ArrowDown,
  ArrowUp,
  Check,
} from 'lucide-react'
import { useEffect, useId, useMemo, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useDocIndex } from '@/components/doc-index-provider'
import socialsData from '@/data/socials.json'

import Logo from '@/components/logo'
import type { BuildInfo } from '@/lib/build-info'
import { cn } from '@/lib/utils'
import { StatusPill } from '@/components/status-pill'
import { statusLabel } from '@/lib/status'
import { CommandItem } from '@/components/ui/command'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarIconButton,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ModeToggle } from '@/components/ui/mode-toggle'
import { ToggleTabs } from '@/components/ui/toggle-tabs'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  moveBetweenRadios,
  popoverFieldTriggerClassName,
} from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FloatingIsland } from '@/components/floating-island'
import {
  useSidebarState,
  type SortDirection,
  type SortOrder,
} from '@/components/sidebar-provider'
import { CommandPalette, useCommandPalette } from '@/components/command-palette'
import { sortDirections, sortKey, sortOrders } from '@/lib/sidebar-sort'

type Item = {
  id: string
  title: string
  url: string
  number: number
  status: string
  created: string
  updated: string
}

const navLinks = [
  { href: '/', label: 'About', icon: Info },
  { href: '/proposals', label: 'Proposals under review', icon: GitPullRequest },
  { href: '/changes', label: 'Recent changes', icon: History },
  { href: '/contributors', label: 'Contributors', icon: Users },
]

const sortOptions: { value: SortOrder; label: string }[] = [
  { value: 'number', label: 'Number' },
  { value: 'created', label: 'Created' },
  { value: 'updated', label: 'Updated' },
]

const directionOptions: {
  value: SortDirection
  icon: typeof ArrowUp
}[] = [
  { value: 'asc', icon: ArrowUp },
  { value: 'desc', icon: ArrowDown },
]

// Direction in the words of the current sort: numbers run lowest / highest
// first, dates oldest / newest first
const directionLabel = (sort: SortOrder, direction: SortDirection) =>
  sort === 'number'
    ? direction === 'asc'
      ? 'Lowest first'
      : 'Highest first'
    : direction === 'asc'
      ? 'Oldest first'
      : 'Newest first'

// Status key shown in the sort menu, so the dot of each status can be learned
// without hovering a row. The dots come from StatusPill, so the key always
// matches the list.
const statusKeys: Record<'CIP' | 'CPS', string[]> = {
  CIP: ['Proposed', 'Active', 'Inactive'],
  CPS: ['Open', 'Solved', 'Inactive'],
}

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

// Date ties fall back to the number so the order stays stable
const compareItems =
  (sort: SortOrder, direction: SortDirection) => (a: Item, b: Item) => {
    const sign = direction === 'asc' ? 1 : -1
    if (sort === 'number') return sign * (a.number - b.number)
    return (
      sign * (new Date(a[sort]).getTime() - new Date(b[sort]).getTime()) ||
      sign * (a.number - b.number)
    )
  }

// Each item's position under every sort, exposed as --sort-<order>-<direction>
// so globals.css can order the list before hydration (see lib/sidebar-sort.ts)
const sortPositions = (items: Item[]) => {
  const positions: Record<string, Record<string, number>> = {}
  for (const sort of sortOrders) {
    for (const direction of sortDirections) {
      ;[...items].sort(compareItems(sort, direction)).forEach((item, i) => {
        positions[item.id] ??= {}
        positions[item.id][`--sort-${sortKey(sort, direction)}`] = i
      })
    }
  }
  return positions as Record<string, CSSProperties>
}

export function AppSidebar({ build }: { build: BuildInfo | null }) {
  const { query, type, setType, sort, setSort, direction, setDirection } =
    useSidebarState()
  const { open, setOpen } = useCommandPalette()
  const [sortOpen, setSortOpen] = useState(false)
  const { openMobile, isMobile } = useSidebar()
  const sortById = useId()
  const orderById = useId()
  const statusKeyId = useId()

  // The sort menu lives in the mobile sheet too: reset it when the sheet
  // closes, so it is not found open over the list the next time
  useEffect(() => {
    if (isMobile && !openMobile) setSortOpen(false)
  }, [isMobile, openMobile])

  // The document being viewed ('/cip/CIP-0030', also on its annex pages)
  const pathname = usePathname()
  const current = pathname.match(/^\/(cip|cps)\/((?:CIP|CPS)-\d{4})(?:\/|$)/)
  const activeUrl = current ? `/${current[1]}/${current[2]}` : null
  const activeType = current
    ? (current[1].toUpperCase() as 'CIP' | 'CPS')
    : null

  // Show the list the current document belongs to when navigating to it
  useEffect(() => {
    if (activeType) setType(activeType)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeType])

  // Keep the current document's entry visible in the list
  useEffect(() => {
    if (!activeUrl) return
    document
      .querySelector('[data-sidebar="content"] [data-active="true"]')
      // instant: the list's smooth scrolling is for user-driven moves only
      ?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [activeUrl, type])

  const docs = useDocIndex()
  const lists = useMemo(() => {
    const toItems = (docType: 'CIP' | 'CPS'): Item[] =>
      docs
        .filter((doc) => doc.type === docType)
        .map(({ id, title, url, number, status, created, updated }) => ({
          id,
          title,
          url,
          number,
          status,
          created,
          updated,
        }))
    const cip = toItems('CIP')
    const cps = toItems('CPS')
    return {
      CIP: { items: cip, positions: sortPositions(cip) },
      CPS: { items: cps, positions: sortPositions(cps) },
    }
  }, [docs])

  const { items, positions } = lists[type]
  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim()
    const matches = q
      ? items.filter((i) => i.title.toLowerCase().includes(q))
      : items
    return [...matches].sort(compareItems(sort, direction))
  }, [items, query, sort, direction])

  const sortLabel =
    sortOptions.find((option) => option.value === sort)?.label ?? 'Number'
  const DirectionIcon = direction === 'asc' ? ArrowUp : ArrowDown

  return (
    <>
      <FloatingIsland />
      <CommandPalette open={open} onOpenChange={setOpen} />
      <Sidebar>
        <SidebarHeader className="gap-4 p-3 pt-5">
          {/* Sub-brand lockup: the cardano.org Mono logo, a hairline, and the
              site name on two lines set to the logo's height */}
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              aria-label="Cardano Improvement Proposals, home"
              className="flex min-w-0 items-center gap-2.5 rounded-sm"
            >
              <Logo className="h-6" />
              <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border" />
              <span className="text-body-xs leading-[1.15] text-foreground">
                Improvement
                <br />
                Proposals
              </span>
            </Link>
            <SidebarTrigger placement="header" className="-mr-1" />
          </div>

          {/* DS search field look; opens the command palette */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-keyshortcuts="Meta+K Control+K"
            className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-lg border border-border bg-page pr-2 pl-3 text-left text-muted-foreground transition-colors duration-(--site-duration-fast) ease-site hover:border-accent-text focus-visible:outline-offset-0"
          >
            <SearchIcon className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate text-body-sm">
              Search CIPs and CPSs
            </span>
            <kbd className="pointer-events-none inline-flex h-6 items-center gap-0.5 rounded-sm border bg-card px-1.5 text-body-xs text-muted-foreground shadow-xs select-none">
              <Command className="size-3" aria-hidden="true" />
              <span>K</span>
            </kbd>
          </button>

          <div className="flex items-center justify-between gap-2">
            <ToggleTabs
              aria-label="Document list"
              options={[
                { value: 'CIP', label: 'CIPs' },
                { value: 'CPS', label: 'CPSs' },
              ]}
              value={type}
              onChange={(v) => setType(v as 'CIP' | 'CPS')}
            />
            {/* Devportal sort button + menu */}
            <Popover
              open={sortOpen}
              onOpenChange={setSortOpen}
              className="w-auto shrink-0"
            >
              <PopoverTrigger>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={`Sort by ${sortLabel.toLowerCase()}, ${directionLabel(sort, direction).toLowerCase()}`}
                  className={cn(popoverFieldTriggerClassName, 'h-[35px]')}
                >
                  <ArrowUpDown
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                  {sortLabel}
                  <DirectionIcon className="size-3.5 shrink-0 text-muted-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-52"
                onKeyDown={moveBetweenRadios}
              >
                <div role="radiogroup" aria-labelledby={sortById}>
                  <p
                    id={sortById}
                    className="px-3 pt-2 pb-1 text-body-xs eyebrow text-muted-foreground"
                  >
                    Sort by
                  </p>
                  {sortOptions.map((option) => (
                    <CommandItem
                      key={option.value}
                      role="radio"
                      aria-checked={sort === option.value}
                      tabIndex={sort === option.value ? 0 : -1}
                      active={sort === option.value}
                      className={cn(
                        'justify-between gap-2',
                        sort === option.value && 'font-semibold',
                      )}
                      onSelect={() => {
                        setSort(option.value)
                        // Dates read most naturally newest first
                        setDirection(option.value === 'number' ? 'asc' : 'desc')
                      }}
                    >
                      {option.label}
                      {sort === option.value && (
                        <Check aria-hidden="true" className="size-4" />
                      )}
                    </CommandItem>
                  ))}
                </div>
                <div role="separator" className="-mx-1 my-1 h-px bg-border" />
                <div role="radiogroup" aria-labelledby={orderById}>
                  <p
                    id={orderById}
                    className="px-3 pt-2 pb-1 text-body-xs eyebrow text-muted-foreground"
                  >
                    Order
                  </p>
                  {directionOptions.map((option) => (
                    <CommandItem
                      key={option.value}
                      role="radio"
                      aria-checked={direction === option.value}
                      tabIndex={direction === option.value ? 0 : -1}
                      active={direction === option.value}
                      className={cn(
                        'justify-between gap-2',
                        direction === option.value && 'font-semibold',
                      )}
                      onSelect={() => setDirection(option.value)}
                    >
                      <span className="flex items-center gap-2">
                        <option.icon
                          aria-hidden="true"
                          className="size-3.5 text-muted-foreground"
                        />
                        {directionLabel(sort, option.value)}
                      </span>
                      {direction === option.value && (
                        <Check aria-hidden="true" className="size-4" />
                      )}
                    </CommandItem>
                  ))}
                </div>
                <div role="separator" className="-mx-1 my-1 h-px bg-border" />
                <p
                  id={statusKeyId}
                  className="px-3 pt-2 pb-1 text-body-xs eyebrow text-muted-foreground"
                >
                  Status key
                </p>
                <ul
                  aria-labelledby={statusKeyId}
                  className="flex flex-col gap-1 px-3 pb-2 text-body-sm"
                >
                  {statusKeys[type].map((status) => (
                    <li key={status} className="flex items-center gap-2">
                      <span aria-hidden="true" className="inline-flex">
                        <StatusPill status={status} showLabel={false} />
                      </span>
                      {status}
                    </li>
                  ))}
                </ul>
              </PopoverContent>
            </Popover>
          </div>
        </SidebarHeader>
        <SidebarSeparator className="mx-0 w-full" />
        <SidebarContent>
          <ScrollArea className="flex-1" maskHeight={0}>
            <SidebarGroup>
              <SidebarGroupContent>
                <nav aria-label={type === 'CIP' ? 'CIP list' : 'CPS list'}>
                  <SidebarMenu>
                    {filtered.map((item) => (
                      <SidebarMenuItem
                        key={item.id}
                        data-sort-item
                        style={positions[item.id]}
                      >
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <SidebarMenuButton
                              asChild
                              isActive={item.url === activeUrl}
                            >
                              <Link
                                href={item.url}
                                aria-current={
                                  item.url === activeUrl ? 'page' : undefined
                                }
                                className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-2"
                              >
                                {/* Primary text on the active row: secondary
                                  text on tint-strong is under 4.5:1 in Light */}
                                <span className="font-mono text-body-xs text-muted-foreground in-data-[active=true]:text-foreground">
                                  {item.id}
                                </span>
                                <span className="min-w-0 truncate">
                                  {item.title}
                                </span>
                                <StatusPill
                                  status={item.status}
                                  showLabel={false}
                                />
                              </Link>
                            </SidebarMenuButton>
                          </TooltipTrigger>
                          <TooltipContent side="right" className="max-w-sm">
                            <div className="font-semibold">
                              {item.id} · {statusLabel(item.status)}
                            </div>
                            <div>{item.title}</div>
                            <div className="mt-1 text-on-inverse-secondary">
                              Created {formatDate(item.created)} · Updated{' '}
                              {formatDate(item.updated)}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </nav>
              </SidebarGroupContent>
            </SidebarGroup>
          </ScrollArea>
        </SidebarContent>

        <SidebarSeparator className="mx-0 w-full" />

        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Site">
              <SidebarMenu>
                {navLinks.map((link) => {
                  const active = pathname === link.href
                  return (
                    <SidebarMenuItem key={link.href}>
                      <SidebarMenuButton asChild isActive={active}>
                        <Link
                          href={link.href}
                          aria-current={active ? 'page' : undefined}
                          className="min-w-0"
                        >
                          <link.icon className="text-muted-foreground" />
                          <span>{link.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="mx-0 w-full" />
        <SidebarFooter className="gap-2 px-2 pt-2 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-0.5">
              {socialsData.map((social) => (
                <SidebarIconButton asChild key={social.name}>
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.name}
                  >
                    <svg
                      aria-hidden="true"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d={social.svg} />
                    </svg>
                  </a>
                </SidebarIconButton>
              ))}
            </div>
            <ModeToggle />
          </div>
          <div className="px-1 text-body-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} Cardano Foundation</p>
            {/* Which CIPs commit the site was built from, so anyone can
                tell whether a merge is live yet */}
            {build && (
              <p className="mt-0.5">
                Built from CIPs{' '}
                <a
                  href={build.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono underline-offset-2 hover:text-foreground hover:underline"
                >
                  {build.sha}
                </a>{' '}
                · {build.label}
              </p>
            )}
          </div>
        </SidebarFooter>
      </Sidebar>
    </>
  )
}

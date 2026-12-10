'use client'

import {
  useCallback,
  useEffect,
  useState,
  useRef,
  type CSSProperties,
} from 'react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ChevronDownIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface HeadingData {
  id: string
  text: string
  level: number
}

interface TableOfContentsProps {
  className?: string
}

// Indent per heading depth: --site-space-xs, plus one --site-space-sm step
// per level below the shallowest heading listed.
function indent(level: number, minLevel: number): CSSProperties {
  const depth = Math.max(0, level - minLevel)
  return {
    paddingLeft: `calc(var(--site-space-xs) + var(--site-space-sm) * ${depth})`,
  }
}

// Move focus to a heading after in-page navigation, for screen readers that do
// not follow the focus-navigation starting point a fragment link sets.
// Headings are not focusable, so give it tabindex -1 first. preventScroll
// leaves the (smooth) fragment scroll alone.
function focusHeading(id: string) {
  const element = document.getElementById(id)
  if (!element) return
  if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '-1')
  element.focus({ preventScroll: true })
}

// Desktop "On this page" list, shown in the sticky aside (xl and up). Flat
// per the DS: no card. Links sit on a 1px border track; the active link gets
// primary 600 text and a 2px accent rule over the track.
export function TableOfContents({ className }: TableOfContentsProps) {
  const [headings, setHeadings] = useState<HeadingData[]>([])
  const [activeId, setActiveId] = useState<string>('')
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [readingProgress, setReadingProgress] = useState(0)
  const activeElementRef = useRef<HTMLAnchorElement>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  // While a TOC click scrolls to its target, the observer must not override
  // the clicked heading. Holds the function that ends that window, if open.
  const suppressRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const headingElements = document.querySelectorAll('h1, h2, h3, h4, h5, h6')
    const headingData: HeadingData[] = []

    headingElements.forEach((heading) => {
      if (heading.id) {
        headingData.push({
          id: heading.id,
          text: heading.textContent || '',
          level: parseInt(heading.tagName.substring(1)),
        })
      }
    })

    setHeadings(headingData)
  }, [])

  const activate = useCallback(
    (id: string) => {
      const index = headings.findIndex((h) => h.id === id)
      if (index === -1) return
      setActiveId(id)
      setReadingProgress(Math.round(((index + 1) / headings.length) * 100))
    },
    [headings],
  )

  useEffect(() => {
    if (headings.length === 0) return

    const elements = headings
      .map(({ id }) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null)
    if (elements.length === 0) return

    // Top edge of the band: just above where a heading lands after a TOC
    // click or #hash load, i.e. its scroll-margin-top (content.css). Read it
    // from a content heading; ones outside .typography have no margin.
    const reference =
      elements.find((element) => element.closest('.typography')) ?? elements[0]
    const scrollMarginTop =
      parseFloat(getComputedStyle(reference).scrollMarginTop) || 0
    const bandTop = Math.max(0, scrollMarginTop - 8)

    // Headings currently inside the band. Several can enter in one batch
    // (the first callback reports every heading), so the active one is the
    // topmost in document order, not the last one reported.
    const visible = new Set<string>()

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visible.add(entry.target.id)
          else visible.delete(entry.target.id)
        })

        if (suppressRef.current) return

        const topmost = headings.find(({ id }) => visible.has(id))
        if (topmost) {
          activate(topmost.id)
          return
        }

        // Nothing in the band: inside a long section. The active heading is
        // the last one above the band, which also covers scrolling back up
        // into the previous section. None above it (top of the page): keep
        // the current state.
        let above: HTMLElement | undefined
        for (const element of elements) {
          if (element.getBoundingClientRect().top < bandTop) above = element
          else break
        }
        if (above) activate(above.id)
      },
      {
        rootMargin: `-${bandTop}px 0px -70% 0px`,
      },
    )

    elements.forEach((element) => observer.observe(element))

    return () => {
      observer.disconnect()
      suppressRef.current?.()
    }
  }, [headings, activate])

  useEffect(() => {
    if (
      activeId &&
      activeElementRef.current &&
      scrollAreaRef.current &&
      !isCollapsed
    ) {
      const activeElement = activeElementRef.current
      // Radix viewport, or the native one on touch-primary devices
      const scrollContainer = scrollAreaRef.current.querySelector(
        '[data-slot="scroll-area-viewport"]',
      )

      if (scrollContainer) {
        const containerRect = scrollContainer.getBoundingClientRect()
        const elementRect = activeElement.getBoundingClientRect()

        const isAbove = elementRect.top < containerRect.top
        const isBelow = elementRect.bottom > containerRect.bottom

        if (isAbove || isBelow) {
          const elementTop =
            elementRect.top - containerRect.top + scrollContainer.scrollTop
          const containerHeight = scrollContainer.clientHeight
          const elementHeight = activeElement.offsetHeight
          const scrollTop = elementTop - containerHeight / 2 + elementHeight / 2

          scrollContainer.scrollTo({
            top: Math.max(0, scrollTop),
          })
        }
      }
    }
  }, [activeId, isCollapsed])

  if (headings.length === 0) {
    return null
  }

  const minLevel = Math.min(...headings.map((heading) => heading.level))

  // The link's default action does the navigation: it lands on the heading's
  // scroll-margin-top, smooth via html's scroll-behavior (instant under
  // reduced motion), sets the hash and moves the focus-navigation starting
  // point into the section. This only highlights the target straight away and
  // holds the observer off until the scroll settles, so a heading above a
  // target near the page bottom (which cannot reach the top) does not win.
  const handleNavigate = (id: string) => {
    suppressRef.current?.()
    activate(id)

    let timeout: ReturnType<typeof setTimeout> | undefined
    const release = () => {
      window.removeEventListener('scrollend', release)
      clearTimeout(timeout)
      if (suppressRef.current === release) suppressRef.current = null
    }
    suppressRef.current = release
    // scrollend fires once the smooth scroll ends. The timeout covers
    // browsers without it and clicks that do not scroll at all.
    window.addEventListener('scrollend', release, { once: true })
    timeout = setTimeout(release, 1000)

    // Focus once the fragment navigation has run (after this handler).
    setTimeout(() => focusHeading(id), 0)
  }

  return (
    <div className={cn('min-w-0 space-y-3', className)}>
      <div className="flex items-center justify-between gap-2">
        <p
          id="toc-title"
          className="text-body-sm font-normal eyebrow text-muted-foreground"
        >
          On this page
        </p>
        <div className="flex items-center gap-1">
          <span
            aria-hidden="true"
            className="font-mono text-body-xs text-muted-foreground tabular-nums"
          >
            {readingProgress}%
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={
              isCollapsed
                ? 'Expand table of contents'
                : 'Collapse table of contents'
            }
            aria-expanded={!isCollapsed}
            // The chevron already shows the state; keep the ghost button's
            // rest / hover / press fills instead of its expanded fill.
            className="text-muted-foreground"
          >
            <ChevronDownIcon
              aria-hidden="true"
              className={cn(
                'transition-transform duration-(--site-duration-base) ease-site',
                isCollapsed && '-rotate-90',
              )}
            />
          </Button>
        </div>
      </div>

      {/* DS Progress / Segment: 6px pill, primary fill on a weak tint */}
      <div
        role="progressbar"
        aria-label="Reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={readingProgress}
        className="h-1.5 w-full overflow-hidden rounded-full bg-tint-weak"
      >
        <div
          className="h-full rounded-full bg-ring transition-[width] duration-(--site-duration-slow) ease-site"
          style={{ width: `${readingProgress}%` }}
        />
      </div>

      {!isCollapsed && (
        <ScrollArea
          ref={scrollAreaRef}
          maskHeight={0}
          viewportClassName="max-h-[calc(100dvh-10rem)]"
        >
          <nav aria-labelledby="toc-title" className="pt-1 pr-3">
            <ul className="border-l">
              {headings.map((heading) => {
                const isActive = activeId === heading.id
                return (
                  <li key={heading.id}>
                    <a
                      href={`#${heading.id}`}
                      ref={isActive ? activeElementRef : null}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={() => handleNavigate(heading.id)}
                      style={indent(heading.level, minLevel)}
                      className={cn(
                        '-ml-px block border-l-2 py-1.5 pr-2 text-body-sm wrap-anywhere transition-colors duration-(--site-duration-fast) ease-site focus-visible:outline-offset-0',
                        isActive
                          ? 'border-accent-text font-semibold text-foreground'
                          : 'border-transparent text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {heading.text}
                    </a>
                  </li>
                )
              })}
            </ul>
          </nav>
        </ScrollArea>
      )}
    </div>
  )
}

// Collapsed "On this page" list for screens where the sticky sidebar table of
// contents (xl and up) is hidden. Lists the article's h2 and h3 headings.
// DS Accordion row: hairlines above and below, chevron on the right.
export function MobileTableOfContents({ className }: TableOfContentsProps) {
  const [headings, setHeadings] = useState<HeadingData[]>([])
  const detailsRef = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const elements = document.querySelectorAll('article h2[id], article h3[id]')
    setHeadings(
      Array.from(elements).map((heading) => ({
        id: heading.id,
        text: heading.textContent || '',
        level: parseInt(heading.tagName.substring(1)),
      })),
    )
  }, [])

  if (headings.length < 2) return null

  return (
    <details
      ref={detailsRef}
      className={cn(
        'group border-y xl:hidden [&_summary::-webkit-details-marker]:hidden',
        className,
      )}
    >
      <summary className="flex cursor-pointer list-none items-center gap-4 py-4 text-h4 text-foreground focus-visible:outline-offset-0">
        On this page
        <ChevronDownIcon
          aria-hidden="true"
          className="ml-auto size-5 shrink-0 text-muted-foreground transition-transform duration-(--site-duration-base) ease-site group-open:rotate-180"
        />
      </summary>
      <nav
        aria-label="On this page"
        className="max-h-[50vh] overflow-y-auto pb-4"
      >
        <ul className="border-l">
          {headings.map((heading) => (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                onClick={() => detailsRef.current?.removeAttribute('open')}
                style={indent(heading.level, 2)}
                className="-ml-px block border-l-2 border-transparent py-1.5 pr-2 text-body-sm wrap-anywhere text-muted-foreground transition-colors duration-(--site-duration-fast) ease-site hover:border-border hover:text-foreground focus-visible:outline-offset-0"
              >
                {heading.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  )
}

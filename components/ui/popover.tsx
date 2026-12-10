'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

// A small non-modal disclosure popover. The trigger exposes aria-expanded and
// aria-controls; the panel follows it in the DOM so Tab moves straight in.
// It closes on outside click, on Escape and when focus leaves the wrapper,
// and hands focus back to the trigger when it closes with focus inside.

type PopoverContextValue = {
  open: boolean
  setOpen: (v: boolean) => void
  triggerId: string
  contentId: string
  /** Set by a keyboard activation of the trigger: focus moves into the panel */
  focusOnOpenRef: React.RefObject<boolean>
}

const PopoverContext = React.createContext<PopoverContextValue | null>(null)

// Field-styled menu trigger (sidebar sort, /search sort), as the DS Search
// Field sort button: r12, neutral hairline, page fill, Regular text. Add the
// height per context (35px in the sidebar, 40px next to the search filters).
export const popoverFieldTriggerClassName =
  'flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-page px-3 text-body-sm font-normal text-foreground state-layer'

// onKeyDown for a menu panel of role=radio options: ArrowUp / ArrowDown move
// between all radios in the panel (across groups), Home / End jump to the
// first / last. Give each group a roving tabindex (0 on the checked radio,
// -1 on the rest) so Tab leaves the group, as in the ARIA radio pattern.
export function moveBetweenRadios(event: React.KeyboardEvent<HTMLElement>) {
  const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End']
  if (!keys.includes(event.key)) return
  const radios = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]'),
  )
  if (radios.length === 0) return
  event.preventDefault()
  const current = radios.indexOf(document.activeElement as HTMLElement)
  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? radios.length - 1
        : current === -1
          ? 0
          : (current + (event.key === 'ArrowDown' ? 1 : -1) + radios.length) %
            radios.length
  radios[next]?.focus()
}

// Tab stops only: a radio group with a roving tabindex lands on its checked
// option, not its first
const FOCUSABLE = [
  'input:not([disabled])',
  'button:not([disabled])',
  'a[href]',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]',
]
  .map((selector) => `${selector}:not([tabindex="-1"])`)
  .join(', ')

export function Popover({
  open: openProp,
  defaultOpen,
  onOpenChange,
  className,
  children,
}: React.PropsWithChildren<{
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (v: boolean) => void
  className?: string
}>) {
  const [openState, setOpenState] = React.useState<boolean>(
    defaultOpen ?? false,
  )
  const controlled = typeof openProp === 'boolean'
  const open = controlled ? (openProp as boolean) : openState
  const setOpen = React.useCallback(
    (v: boolean) => {
      if (!controlled) setOpenState(v)
      onOpenChange?.(v)
    },
    [controlled, onOpenChange],
  )
  const id = React.useId()
  const focusOnOpenRef = React.useRef(false)
  const value = React.useMemo(
    () => ({
      open,
      setOpen,
      triggerId: `${id}-trigger`,
      contentId: `${id}-content`,
      focusOnOpenRef,
    }),
    [open, setOpen, id],
  )

  return (
    <PopoverContext.Provider value={value}>
      <div
        data-slot="popover"
        className={cn('relative inline-block w-full', className)}
        onBlur={(e) => {
          // Focus moved to another element outside the popover (Tab, Shift+Tab).
          // A null relatedTarget (click on non-focusable space, or the focused
          // element being removed) is left to the outside-click handler.
          const next = e.relatedTarget as Node | null
          if (open && next && !e.currentTarget.contains(next)) setOpen(false)
        }}
      >
        {children}
      </div>
    </PopoverContext.Provider>
  )
}

export function PopoverTrigger({ children }: React.PropsWithChildren<{}>) {
  const ctx = React.useContext(PopoverContext)
  if (!ctx) throw new Error('PopoverTrigger must be used within Popover')
  const child = React.Children.only(children) as React.ReactElement<any>
  return React.cloneElement(child, {
    id: ctx.triggerId,
    onClick: (e: React.MouseEvent) => {
      child.props?.onClick?.(e)
      // detail 0: activated with Enter / Space rather than a pointer
      ctx.focusOnOpenRef.current = !ctx.open && e.detail === 0
      ctx.setOpen(!ctx.open)
    },
    'aria-expanded': ctx.open,
    // for the shared open styles (state-layer, ghost Button)
    'data-state': ctx.open ? 'open' : 'closed',
    'aria-controls': ctx.open ? ctx.contentId : undefined,
  } as any)
}

export function PopoverContent({
  className,
  align = 'start',
  matchTriggerWidth = false,
  role = 'dialog',
  'aria-label': ariaLabel,
  onKeyDown,
  children,
}: React.PropsWithChildren<{
  className?: string
  align?: 'start' | 'end'
  /** Size the panel to the trigger's width (combobox fields). Menus size
      themselves with a width class instead. */
  matchTriggerWidth?: boolean
  /** Defaults to a non-modal dialog labelled by the trigger */
  role?: string
  'aria-label'?: string
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>
}>) {
  const ctx = React.useContext(PopoverContext)
  const contentRef = React.useRef<HTMLDivElement>(null)
  // Whether focus is (or last was) inside the panel. Needed on close: React
  // detaches the panel before the layout cleanup below runs, so by then the
  // focused element is gone and activeElement is already <body>.
  const focusInsideRef = React.useRef(false)

  if (!ctx) throw new Error('PopoverContent must be used within Popover')

  const { open, setOpen, triggerId, focusOnOpenRef } = ctx
  const getTrigger = React.useCallback(
    () => document.getElementById(triggerId),
    [triggerId],
  )

  // Handle click outside to close popover
  React.useEffect(() => {
    if (!open) return

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (contentRef.current?.contains(target)) return
      // The trigger toggles the popover itself
      if (getTrigger()?.contains(target)) return
      setOpen(false)
    }

    // Add slight delay to prevent immediate closure when opening
    const timeoutId = setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside)
    }, 0)

    return () => {
      clearTimeout(timeoutId)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [open, setOpen, getTrigger])

  // Escape closes the popover and returns focus to its trigger. Handlers
  // inside the content (e.g. a combobox search field) can claim the key
  // first with preventDefault.
  React.useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const trigger = getTrigger()
      setOpen(false)
      trigger?.focus()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, setOpen, getTrigger])

  // Keyboard open: move focus to the first control in the panel (after the
  // panel's own autofocus logic, if any, had its chance)
  React.useEffect(() => {
    if (!open || !focusOnOpenRef.current) return
    focusOnOpenRef.current = false
    const frame = requestAnimationFrame(() => {
      const panel = contentRef.current
      if (!panel || panel.contains(document.activeElement)) return
      panel.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [open, focusOnOpenRef])

  // Closing while focus is inside the panel (Escape in a field, an item that
  // closes the menu): hand focus back to the trigger instead of <body>. Focus
  // that already moved elsewhere (Tab out, a click on another control) is
  // left alone.
  React.useLayoutEffect(() => {
    if (!open) return
    const panel = contentRef.current
    return () => {
      const active = document.activeElement
      const lost =
        panel?.contains(active) ||
        (focusInsideRef.current && (!active || active === document.body))
      focusInsideRef.current = false
      if (lost) getTrigger()?.focus()
    }
  }, [open, getTrigger])

  // Optionally match the trigger's width
  React.useEffect(() => {
    if (matchTriggerWidth && open && contentRef.current) {
      const trigger = getTrigger()
      if (trigger) {
        const triggerWidth = trigger.getBoundingClientRect().width
        contentRef.current.style.width = `${triggerWidth}px`
      }
    }
  }, [open, matchTriggerWidth, getTrigger])

  if (!open) return null

  return (
    <div
      ref={contentRef}
      id={ctx.contentId}
      data-slot="popover-content"
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={
        role === 'dialog' && !ariaLabel ? ctx.triggerId : undefined
      }
      onKeyDown={onKeyDown}
      onFocus={() => {
        focusInsideRef.current = true
      }}
      onBlur={(e) => {
        // A null relatedTarget is also what removing the focused element
        // reports, so only a move to a known element outside clears the flag
        const next = e.relatedTarget as Node | null
        if (next && !e.currentTarget.contains(next)) {
          focusInsideRef.current = false
        }
      }}
      className={cn(
        // DS menu panel: card surface, hairline, radius lg (12), shadow md
        'absolute z-50 mt-2 animate-in rounded-lg border bg-popover p-1 text-popover-foreground shadow-md duration-(--site-duration-fast) ease-site fade-in-0 zoom-in-95',
        align === 'end' ? 'origin-top-right' : 'origin-top-left',
        align === 'end' ? 'right-0' : 'left-0',
        className,
      )}
    >
      {children}
    </div>
  )
}

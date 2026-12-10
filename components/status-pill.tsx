import * as React from 'react'

import { statusLabel, statusTone, type StatusTone } from '@/lib/status'
import { cn } from '@/lib/utils'

// Dot colour per tone. Colour lives on the dot only; the label is always
// primary text (status colours fail 4.5:1 as text in Light).
const DOT: Record<StatusTone | 'danger', string> = {
  info: 'size-2 rounded-full bg-status-info',
  success: 'size-2 rounded-full bg-status-success',
  warning: 'size-2 rounded-full bg-status-warning',
  danger: 'size-2 rounded-full bg-status-danger',
  neutral: 'size-2 rounded-full bg-status-neutral',
}

// A dot without its label (sidebar rows, the status key) must not rely on
// colour alone, so each tone gets its own shape in the same 8px box, in the
// darker status-dot tokens (3:1 on the tint-strong active row in Light).
const BARE_DOT: Record<StatusTone | 'danger', string> = {
  info: 'size-2 rounded-full bg-status-dot-info',
  success: 'size-2 rounded-[2px] bg-status-dot-success',
  warning: 'm-[0.5px] size-[7px] rotate-45 rounded-[1px] bg-status-dot-warning',
  danger: 'size-2 rounded-full bg-status-danger',
  neutral:
    'size-2 rounded-full border-[1.5px] border-status-dot-neutral bg-transparent',
}

type StatusPillProps = Omit<React.ComponentProps<'span'>, 'children'> & {
  // Raw status, e.g. 'Proposed' or 'Inactive (superseded by CIP-0121)'.
  // Only the status word is shown; render a reason next to the pill.
  status: string
  // default: DS Tag/Status, 35px. sm: 24px compact pill for dense lists.
  size?: 'default' | 'sm'
  // false: the 8px dot alone, shaped per tone, with the label kept for
  // screen readers.
  showLabel?: boolean
  // Override the derived tone (e.g. 'danger' for a non-document status).
  tone?: StatusTone | 'danger'
  // Override the derived label text.
  label?: string
}

// cardano.org DS Tag / Status: page-surface pill, 1px border, 8px dot in
// the status tone, Body Small Regular label in primary text.
function StatusPill({
  status,
  size = 'default',
  showLabel = true,
  tone,
  label,
  className,
  ...props
}: StatusPillProps) {
  const resolvedTone = tone ?? statusTone(status)
  const text = label ?? statusLabel(status)

  return (
    <span
      data-slot="status-pill"
      data-tone={resolvedTone}
      className={cn(
        'inline-flex shrink-0 items-center whitespace-nowrap',
        showLabel &&
          'rounded-full border border-border bg-page font-normal text-foreground',
        showLabel &&
          size === 'default' &&
          'gap-2 py-2 pr-3.5 pl-3 text-body-sm',
        showLabel && size === 'sm' && 'h-6 gap-1.5 px-2.5 text-body-xs',
        // after the text-* role, or tailwind-merge drops it
        showLabel && 'leading-[normal]',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          'shrink-0',
          showLabel ? DOT[resolvedTone] : BARE_DOT[resolvedTone],
        )}
      />
      {showLabel ? text : <span className="sr-only">{text}</span>}
    </span>
  )
}

export { StatusPill }
export type { StatusPillProps }

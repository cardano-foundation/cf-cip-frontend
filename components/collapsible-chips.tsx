'use client'

import { Children, useState, type ReactNode } from 'react'
import { Tag } from '@/components/ui/tag'

// A wrapping row of chips that shows the first `limit` and a "+N more"
// chip for the rest, so a long list does not dominate the metadata card.
export function CollapsibleChips({
  children,
  limit = 5,
}: {
  children: ReactNode
  limit?: number
}) {
  const items = Children.toArray(children)
  const [expanded, setExpanded] = useState(false)
  // Hiding a single chip saves no space: show everything then
  const collapsible = items.length > limit + 1
  const visible = collapsible && !expanded ? items.slice(0, limit) : items
  const hidden = items.length - limit

  return (
    <div className="flex min-w-0 flex-wrap gap-2">
      {visible}
      {collapsible && (
        <Tag asChild variant="muted">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? 'Show less' : `+${hidden} more`}
          </button>
        </Tag>
      )}
    </div>
  )
}

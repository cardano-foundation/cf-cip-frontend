'use client'

import * as React from 'react'

import { cn } from '@/lib/utils'
import { Tag } from '@/components/ui/tag'

interface ToggleTabsProps {
  options: { value: string; label: string }[]
  value?: string
  onChange?: (value: string) => void
  className?: string
  // Names the group for assistive technology, e.g. 'Document type'
  'aria-label'?: string
}

// A set of mutually exclusive toggles drawn as DS Tags: the selected option
// is `filled` (brand blue), the others `outline`.
export function ToggleTabs({
  options,
  value,
  onChange,
  className,
  'aria-label': ariaLabel,
}: ToggleTabsProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn('flex items-center gap-2', className)}
    >
      {options.map((option) => {
        const selected = value === option.value
        return (
          <Tag key={option.value} asChild variant={selected ? 'filled' : 'outline'}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => onChange?.(option.value)}
            >
              {option.label}
            </button>
          </Tag>
        )
      })}
    </div>
  )
}

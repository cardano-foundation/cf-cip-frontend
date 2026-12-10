'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'

export function Command({
  className,
  children,
}: React.PropsWithChildren<{ className?: string }>) {
  return <div className={cn('w-full', className)}>{children}</div>
}

export function CommandInput({
  value,
  onValueChange,
  placeholder,
  className,
}: {
  value: string
  onValueChange: (v: string) => void
  placeholder?: string
  className?: string
}) {
  return (
    <Input
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      placeholder={placeholder}
      className={cn('h-9 text-body-sm', className)}
    />
  )
}

// Passes id, role and aria-* through, so a caller can make it a listbox
export const CommandList = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn('max-h-60 overflow-auto', className)}
      {...props}
    >
      {children}
    </div>
  )
})
CommandList.displayName = 'CommandList'

export function CommandEmpty({ children }: React.PropsWithChildren<{}>) {
  return (
    <div className="px-3 py-2 text-body-sm text-muted-foreground">
      {children}
    </div>
  )
}

export function CommandItem({
  children,
  onSelect,
  active,
  className,
  ...props
}: React.PropsWithChildren<{
  onSelect: () => void
  active?: boolean
  className?: string
}> &
  React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        // DS menu row: Body Small, radius md, weak tint on hover, strong
        // tint for the active row
        'flex w-full cursor-pointer items-center justify-start rounded-md px-3 py-2 text-left text-body-sm text-foreground transition-colors duration-(--site-duration-fast) ease-site hover:bg-tint-weak focus-visible:outline-offset-0',
        active && 'bg-tint-strong',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

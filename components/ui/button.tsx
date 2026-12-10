import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

// cardano.org DS buttons: pill, Chivo Light, colours from semantic tokens.
// Hover / press use the shared 10% / 20% state layer (globals.css), focus uses
// the global :focus-visible outline. Use at most one `accent` per view.
const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-transparent font-light whitespace-nowrap select-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // DS Primary: brand blue in both themes
        default: 'state-layer border-brand bg-brand text-on-brand',
        // DS Secondary: text colour as fill (Obsidian in Light, Clarity in Dark)
        secondary:
          'state-layer border-secondary bg-secondary text-secondary-foreground',
        // DS Accent: Photon with Obsidian text in both themes
        accent:
          'state-layer border-(--site-photon) bg-(--site-photon) text-(--site-obsidian)',
        // DS Outline: accent border and text (blue in Light, Photon in Dark)
        outline:
          'state-layer border-accent-text bg-transparent text-accent-text',
        // DS Ghost: weak tint fill with accent border and text
        tint: 'state-layer border-accent-text bg-tint-weak text-accent-text',
        // shadcn ghost, borderless: icon buttons and quiet actions. The open
        // fill keys on data-state, not aria-expanded, so a disclosure toggle
        // (e.g. the TOC collapse button) does not look pressed at rest.
        ghost:
          'bg-transparent transition-colors duration-(--site-duration-fast) ease-site hover:bg-tint-weak hover:text-foreground active:bg-tint-strong data-[state=open]:bg-tint-strong',
        link: 'rounded-sm text-accent-text underline decoration-1 underline-offset-[0.2em] hover:decoration-2',
        destructive:
          'state-layer border-destructive bg-destructive text-destructive-foreground',
      },
      size: {
        // DS button: 50px, Body Base
        lg: 'h-[50px] px-6 text-body has-[>svg]:px-5',
        default: 'h-10 px-5 text-base has-[>svg]:px-4',
        // dense UI: toolbars, filters, popovers
        sm: 'h-8 gap-1.5 px-3.5 text-body-sm has-[>svg]:px-3',
        icon: 'size-9',
        'icon-sm': "size-7 [&_svg:not([class*='size-'])]:size-3.5",
      },
    },
    compoundVariants: [
      { variant: 'link', size: 'lg', className: 'h-auto px-0 has-[>svg]:px-0' },
      {
        variant: 'link',
        size: 'default',
        className: 'h-auto px-0 has-[>svg]:px-0',
      },
      { variant: 'link', size: 'sm', className: 'h-auto px-0 has-[>svg]:px-0' },
    ],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }

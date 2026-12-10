import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

// cardano.org DS Tag: a pill label in Body Small. Variants:
//   filled  - brand blue, on-brand text (selected filter, active toggle)
//   outline - accent border and text (CIP type badge, link chips)
//   ghost   - strong tint fill, primary-text border and text (CPS type badge,
//             author / implementor chips)
//   muted   - weak tint fill, 1px border, secondary text (other kinds, "N/A",
//             category, counts). The tint is translucent, so the pill stays
//             visible on page, card and raised surfaces in both themes.
// Set `interactive` (or use asChild with a link / button) for the 10% / 20%
// hover / press state layer.
const tagVariants = cva(
  "inline-flex max-w-full items-center justify-center gap-1.5 rounded-full border whitespace-nowrap no-underline [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        filled: 'border-brand bg-brand text-on-brand',
        outline: 'border-accent-text bg-transparent text-accent-text',
        ghost: 'border-foreground bg-tint-strong text-foreground',
        muted: 'border-border bg-tint-weak text-muted-foreground',
      },
      size: {
        // DS Tag: 35px tall, Body Small Light
        default: 'min-h-[35px] px-3.5 text-body-sm',
        // dense lists, metadata rows, search results: 24px, Body XS
        sm: 'min-h-6 gap-1 px-2.5 text-body-xs',
      },
      interactive: {
        true: 'state-layer cursor-pointer',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'outline',
      size: 'default',
      interactive: false,
    },
  },
)

type TagProps = React.ComponentProps<'span'> &
  VariantProps<typeof tagVariants> & {
    asChild?: boolean
  }

function Tag({
  className,
  variant,
  size,
  interactive,
  asChild = false,
  ...props
}: TagProps) {
  const Comp = asChild ? Slot : 'span'

  return (
    <Comp
      data-slot="tag"
      data-variant={variant ?? 'outline'}
      className={cn(
        tagVariants({
          variant,
          size,
          // a link or button rendered through asChild is interactive
          interactive: interactive ?? asChild,
          className,
        }),
      )}
      {...props}
    />
  )
}

export { Tag, tagVariants }
export type { TagProps }

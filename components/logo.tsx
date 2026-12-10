import Image from 'next/image'

import { cn } from '@/lib/utils'

// cardano.org Mono lockup (Figma "Mono lockup", 142 x 28.7): Obsidian on the
// Light page, Clarity on the Dark page. The pair is swapped with CSS (keyed
// on <html data-theme>), never JS, so there is no hydration flash. Only the
// visible image is announced.
export default function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex h-7 shrink-0', className)}>
      <Image
        src="/brand/logo-light.svg"
        alt="Cardano"
        width={142}
        height={29}
        loading="eager"
        className="h-full w-auto dark:hidden"
      />
      <Image
        src="/brand/logo-dark.svg"
        alt="Cardano"
        width={142}
        height={29}
        loading="eager"
        className="hidden h-full w-auto dark:block"
      />
    </span>
  )
}

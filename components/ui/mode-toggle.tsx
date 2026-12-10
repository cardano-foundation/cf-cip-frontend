'use client'

import * as React from 'react'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'

import { SidebarIconButton } from '@/components/ui/sidebar'

// Two-state theme toggle in the cardano.org navbar icon-button style: moon in
// Light, sun in Dark. The glyph is swapped with CSS (data-theme), so it is
// right on first paint without waiting for mount.
//
// A toggle button: the name describes the setting ("Dark mode") and
// aria-pressed carries its state. The state is only known after mount
// (resolvedTheme), so aria-pressed is omitted until then to keep the server
// and client markup identical.
export function ModeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  const isDark = mounted ? resolvedTheme === 'dark' : undefined

  const toggle = () => {
    // resolvedTheme is undefined until mount; the attribute is already set
    const current =
      resolvedTheme ?? document.documentElement.getAttribute('data-theme')
    setTheme(current === 'dark' ? 'light' : 'dark')
  }

  return (
    <SidebarIconButton
      type="button"
      aria-label="Dark mode"
      aria-pressed={isDark}
      title={
        isDark === undefined
          ? undefined
          : isDark
            ? 'Switch to light mode'
            : 'Switch to dark mode'
      }
      className={className}
      onClick={toggle}
    >
      <Moon aria-hidden="true" className="dark:hidden" />
      <Sun aria-hidden="true" className="hidden dark:block" />
    </SidebarIconButton>
  )
}

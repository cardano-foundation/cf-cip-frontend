'use client'

import { Search as SearchIcon } from 'lucide-react'
import {
  SidebarIconButton,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { useCommandPalette } from '@/components/command-palette'
import { useIsMobile } from '@/hooks/use-mobile'

// Search and sidebar toggle, shown while the sidebar is hidden (collapsed on
// desktop, always on mobile). A page-surface pill floating above the content.
export function FloatingIsland() {
  const { state } = useSidebar()
  const { setOpen } = useCommandPalette()
  const isMobile = useIsMobile()

  if (!isMobile && state !== 'collapsed') return null

  return (
    <div className="fixed top-4 left-4 z-50 flex items-center gap-0.5 rounded-full border bg-page p-0.5 shadow-md">
      <SidebarIconButton
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search"
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
      >
        <SearchIcon />
      </SidebarIconButton>
      <SidebarTrigger placement="island" />
    </div>
  )
}

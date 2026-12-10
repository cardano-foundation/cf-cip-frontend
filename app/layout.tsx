import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Chivo, Chivo_Mono } from 'next/font/google'
import { SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/app-sidebar'
import { ThemeProvider } from '@/components/theme-provider'
import { SidebarStateProvider } from '@/components/sidebar-provider'
import { CommandPaletteProvider } from '@/components/command-palette'
import { sortInitScript } from '@/lib/sidebar-sort'
import { DocIndexProvider } from '@/components/doc-index-provider'
import { getDocIndex } from '@/lib/doc-index'
import { getBuildInfo } from '@/lib/build-info'

// cardano.org typeface: Chivo (variable, with italic) for all text, Chivo Mono
// for code. The stacks with per-glyph fallbacks are --site-font-sans and
// --site-font-mono in app/styles/tokens.css.
const chivo = Chivo({
  subsets: ['latin', 'latin-ext'],
  style: ['normal', 'italic'],
  variable: '--font-chivo',
  display: 'swap',
})

const chivoMono = Chivo_Mono({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-chivo-mono',
  display: 'swap',
})

// Browser UI colour: Clarity (Light) / Obsidian (Dark) page surfaces. Hex
// is required here: <meta name="theme-color"> cannot read CSS variables.
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFAF3' },
    { media: '(prefers-color-scheme: dark)', color: '#000629' },
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL('https://cips.cardano.org'),
  title: 'Cardano Improvement Proposals',
  description:
    'Home of Cardano Improvement Proposals (CIPs) and Cardano Problem Statements (CPSs).',
  openGraph: {
    title: 'Cardano Improvement Proposals',
    description:
      'Home of Cardano Improvement Proposals (CIPs) and Cardano Problem Statements (CPSs).',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cardano Improvement Proposals',
    description:
      'Home of Cardano Improvement Proposals (CIPs) and Cardano Problem Statements (CPSs).',
    creator: '@Cardano_CF',
  },
  // cardano.org favicons: the dark mark on light browser chrome, the light
  // mark on dark chrome. public/favicon.ico is the unlinked root fallback.
  icons: {
    icon: [
      {
        url: '/brand/favicon.ico',
        sizes: '16x16 32x32',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/brand/favicon-light.ico',
        sizes: '16x16 32x32',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/brand/favicon-32x32.png',
        sizes: '32x32',
        type: 'image/png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/brand/favicon-16x16.png',
        sizes: '16x16',
        type: 'image/png',
        media: '(prefers-color-scheme: light)',
      },
    ],
    apple: [
      {
        url: '/brand/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${chivo.variable} ${chivoMono.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: sortInitScript }} />
      </head>
      <body>
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <DocIndexProvider docs={getDocIndex()}>
            <CommandPaletteProvider>
              <SidebarStateProvider>
                <SidebarProvider>
                  <a
                    href="#main"
                    className="sr-only z-[100] rounded-full border bg-page px-4 py-2 text-body-sm text-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
                  >
                    Skip to content
                  </a>
                  <AppSidebar build={getBuildInfo()} />
                  <main
                    id="main"
                    tabIndex={-1}
                    className="flex w-full min-w-0 justify-center outline-none"
                  >
                    {children}
                  </main>
                </SidebarProvider>
              </SidebarStateProvider>
            </CommandPaletteProvider>
          </DocIndexProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}

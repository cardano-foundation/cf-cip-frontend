import './globals.css'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/app-sidebar'
import { ThemeProvider } from '@/components/theme-provider'
import { SidebarStateProvider } from '@/components/sidebar-provider'
import { CommandPaletteProvider } from '@/components/command-palette'
import { sortInitScript } from '@/lib/sidebar-sort'
import { DocIndexProvider } from '@/components/doc-index-provider'
import { getDocIndex } from '@/lib/doc-index'

export const metadata = {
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
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: sortInitScript }} />
      </head>
      <body>
        <ThemeProvider
          attribute="class"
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
                    className="bg-background focus:ring-ring sr-only z-[100] rounded-md px-4 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:ring-2"
                  >
                    Skip to content
                  </a>
                  <AppSidebar />
                  <main
                    id="main"
                    tabIndex={-1}
                    className="flex w-full justify-center transition-[padding] duration-200 ease-linear outline-none md:pl-[300px] md:peer-data-[state=collapsed]:pl-0"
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

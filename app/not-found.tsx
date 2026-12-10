import Link from 'next/link'
import { SearchIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const metadata = {
  title: 'Page not found | Cardano Improvement Proposals',
}

export default function NotFound() {
  return (
    <div className="flex w-full min-w-0 justify-center pt-[calc(var(--island-clearance,3.625rem)+var(--site-space-md))] pb-8">
      <div className="w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-12">
        <div className="flex max-w-4xl flex-col gap-8">
          <div className="flex flex-col gap-4">
            <p className="text-eyebrow eyebrow text-accent-text">Error 404</p>
            <h1 className="text-h1">This page doesn&rsquo;t exist</h1>
            <p className="max-w-(--site-measure) text-body text-muted-foreground">
              If you followed a link to a CIP or CPS number, it may still be a
              proposal under review: candidates live in open pull requests on
              GitHub until they are merged.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap">
            <Button asChild size="lg">
              <Link href="/search">
                <SearchIcon aria-hidden="true" />
                Search CIPs and CPSs
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/proposals">Proposals under review</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

import Link from 'next/link'
import { SearchIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const metadata = {
  title: 'Page not found | Cardano Improvement Proposals',
}

export default function NotFound() {
  return (
    <div className="flex justify-center pt-16 pb-8">
      <div className="w-full max-w-3xl space-y-6 px-4 sm:px-6 lg:px-12">
        <p className="text-muted-foreground font-mono text-sm">404</p>
        <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
          This page doesn&rsquo;t exist
        </h1>
        <p className="text-muted-foreground text-lg">
          If you followed a link to a CIP or CPS number, it may still be a
          proposal under review: candidates live in open pull requests on GitHub
          until they are merged.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <Link href="/search">
              <SearchIcon className="mr-2 h-4 w-4" />
              Search CIPs and CPSs
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/proposals">Proposals under review</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}

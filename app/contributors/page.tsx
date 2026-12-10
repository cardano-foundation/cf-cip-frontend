import Contributors from '@/data/contributors.json'
import Authors from '@/data/authors.json'
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import {
  UserIcon,
  UsersIcon,
  GitBranchIcon,
  ExternalLinkIcon,
} from 'lucide-react'
import { contactHref } from '@/lib/contact'
import { documentMetadata } from '@/lib/doc-metadata'
import { Button } from '@/components/ui/button'
import { Tag } from '@/components/ui/tag'
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip'

export const metadata = documentMetadata({
  title: 'Contributors',
  path: '/contributors',
  description:
    'Editors, authors and reviewers of Cardano Improvement Proposals (CIPs) and Cardano Problem Statements (CPSs).',
})

const Editors = [
  {
    name: 'Robert Phair',
    github_link: 'https://github.com/rphair',
  },
  {
    name: 'Ryan Williams',
    github_link: 'https://github.com/Ryun1',
  },
  {
    name: 'Thomas Vellekoop',
    github_link: 'https://github.com/perturbing',
  },
  {
    name: 'Sebastian Nagel',
    github_link: 'https://github.com/ch1bo',
  },
  {
    name: 'Adam Dean',
    github_link: 'https://github.com/Crypto2099',
  },
]

type Person = {
  name: string
  href: string
  external: boolean
  tooltip: string
  detail: string
}

// Nav-link style: primary text, accent on hover, tint row fill.
const personLink =
  'text-body-sm text-foreground hover:text-accent-text hover:bg-tint-weak -mx-2 inline-flex max-w-full rounded-md px-2 py-1 transition-colors duration-(--site-duration-fast) ease-site'

function ContributorSection({
  id,
  title,
  description,
  icon: Icon,
  people,
}: {
  id: string
  title: string
  description: string
  icon: LucideIcon
  people: Person[]
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-8 border-t pt-12"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          {/* DS Feature Icon tile */}
          <div className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-(--ifm-color-emphasis-200) text-foreground">
            <Icon aria-hidden="true" className="size-6" strokeWidth={1.5} />
          </div>
          <h2 id={id} className="text-h2">
            {title}
          </h2>
          <Tag size="sm" variant="muted" className="tabular-nums">
            {people.length}
          </Tag>
        </div>

        <p className="max-w-(--site-measure) text-body text-muted-foreground">
          {description}
        </p>
      </div>

      {/* Columns follow the container, not the viewport: the 300px sidebar
          leaves only ~420-630px between md and xl. */}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-x-8 gap-y-2">
        {people.map((person, index) => (
          <li key={index} className="min-w-0">
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  href={person.href}
                  {...(person.external
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                  className={personLink}
                >
                  <span className="min-w-0 break-words">{person.name}</span>
                </Link>
              </TooltipTrigger>
              <TooltipContent>
                <p>{person.tooltip}</p>
                {person.detail && (
                  <p className="text-on-inverse-secondary">{person.detail}</p>
                )}
              </TooltipContent>
            </Tooltip>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function ContributorsPage() {
  const editors: Person[] = Editors.map((person) => ({
    name: person.name,
    href: person.github_link,
    external: true,
    tooltip: `View ${person.name} on GitHub`,
    detail: person.github_link,
  }))

  const authors: Person[] = Authors.map((person) => ({
    name: person.name,
    href: contactHref(person.email) ?? '#',
    external: false,
    tooltip: `Contact ${person.name}`,
    detail: person.email,
  }))

  const reviewers: Person[] = Contributors.map((person) => ({
    name: person.name,
    href: person.html_url,
    external: true,
    tooltip: `View ${person.name} on GitHub`,
    detail: person.html_url,
  }))

  return (
    <div className="flex w-full min-w-0 justify-center pt-[calc(var(--island-clearance,3.625rem)+var(--site-space-md))] pb-8">
      <div className="w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-12">
        <div className="flex flex-col gap-(--site-section-space-sm) lg:gap-(--site-section-space-md)">
          <header className="flex flex-col gap-4">
            <p className="text-eyebrow eyebrow text-accent-text">Community</p>
            <h1 className="text-h1">Contributors</h1>
            <p className="max-w-(--site-measure) text-body text-muted-foreground">
              Thank you for being part of the change! Meet the people who make
              the Cardano ecosystem better through their contributions to CIPs.
            </p>
          </header>

          <div className="flex flex-col gap-16">
            <ContributorSection
              id="editors"
              title="Editors"
              icon={UserIcon}
              description="Editors are the guardians of the CIP process and ensure that the process is properly followed. They cover everything from managing proposals, questions and mediating discussions between reviewers or authors."
              people={editors}
            />
            <ContributorSection
              id="authors"
              title="Authors"
              icon={UsersIcon}
              description="Authors are people writing CIPs and proposing them as potential solutions. Authors can be individuals, working groups or companies interested in seeing something standardised or explained to a wider group."
              people={authors}
            />
            <ContributorSection
              id="reviewers"
              title="Reviewers"
              icon={GitBranchIcon}
              description="Reviewers, whose vast majority are ecosystem builders from various backgrounds, read and assess proposals from authors."
              people={reviewers}
            />
          </div>

          {/* DS Banner / CTA, Dark theme: Primary button on the inverse
              surface. The hairline keeps the panel visible in Dark, where
              inverse equals the page. */}
          <section
            aria-labelledby="join"
            className="flex flex-col gap-8 rounded-xl border border-border-inverse bg-inverse p-6 text-on-inverse sm:p-8 lg:p-12"
          >
            <div className="flex flex-col gap-4">
              <p className="text-eyebrow eyebrow text-(--site-photon)">
                Get involved
              </p>
              <h2 id="join" className="text-h2 text-on-inverse">
                Want to join them?
              </h2>
              <p className="max-w-(--site-measure) text-body text-on-inverse-secondary">
                The Cardano ecosystem thrives because of contributors like
                these. Whether you&apos;re interested in writing proposals,
                reviewing submissions, or helping with the process, there&apos;s
                a place for you.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button
                asChild
                size="lg"
                className="focus-visible:outline-on-inverse"
              >
                <Link
                  href="https://github.com/cardano-foundation/CIPs"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <GitBranchIcon aria-hidden="true" />
                  Start contributing
                  <ExternalLinkIcon aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-on-inverse text-on-inverse focus-visible:outline-on-inverse"
              >
                <Link href="/">Learn about CIPs</Link>
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'
import { ExternalLinkIcon, InfoIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tag } from '@/components/ui/tag'
import { StatusPill } from '@/components/status-pill'
import { CollapsibleChips } from '@/components/collapsible-chips'
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip'
import type { LinkEntry } from '@/lib/link-entries'
import { statusInfo, statusKey, statusParts } from '@/lib/status'
import { contactHref, isEmailHref } from '@/lib/contact'

// Content link style (DS): accent text, always underlined.
const contentLink =
  'text-accent-text underline decoration-1 underline-offset-[0.2em] hover:decoration-2'

// Fallback chip text for link entries without an authored label
function deriveLinkLabel(url: string): string {
  if (url.startsWith('/')) {
    // Internal document links, e.g. /cip/CIP-0161
    return url.split('/').filter(Boolean).pop()?.split('#')[0] || url
  }

  try {
    const parsed = new URL(url)
    const host = parsed.hostname.replace(/^www\./, '')
    const parts = parsed.pathname.split('/').filter(Boolean)

    if (host === 'github.com') {
      const [owner, repo, kind, num] = parts
      if (kind === 'pull' && num) return `${repo} PR #${num}`
      if (kind === 'issues' && num) return `${repo} issue #${num}`
      if (kind === 'discussions' && num) return `${repo} discussion #${num}`
      const docRef = parts.find((part) => /^(CIP|CPS)-\d+/i.test(part))
      if (docRef) return docRef
      return repo ? `${owner}/${repo}` : 'GitHub'
    }
    if (host === 'forum.cardano.org') return 'Cardano Forum'
    if (host === 'twitter.com' || host === 'x.com') {
      return parts[0] ? `@${parts[0]}` : 'X (Twitter)'
    }
    if (host === 'youtube.com' || host === 'youtu.be') return 'YouTube'
    return host
  } catch {
    return url
  }
}

// 'CIP-0030 | Events API' on CIP-0030's own page -> 'Events API': the
// prefix repeats the page's ID on most chips and hides what differs.
function stripOwnPrefix(label: string, docRef?: string): string {
  if (!docRef) return label
  const match = docRef.match(/^(CIP|CPS)-0*(\d+)$/)
  if (!match) return label
  const own = new RegExp(`^${match[1]}-?0*${match[2]}\\s*[|:–—-]\\s*`, 'i')
  const stripped = label.replace(own, '').trim()
  return stripped || label
}

// The trailing number of a GitHub pull request, issue or discussion URL
function threadNumber(url: string): string | null {
  return (
    url.match(/github\.com\/[^/]+\/[^/]+\/(?:pull|issues|discussions)\/(\d+)/)?.[1] ??
    null
  )
}

// Fill in missing labels from the URL and disambiguate repeats so two
// chips never share the same accessible name: by thread number where the
// URL has one ('GitHub Issue #169'), otherwise by position.
function resolveLinkLabels(links: LinkEntry[], docRef?: string) {
  const resolved = links.map((link) => ({
    url: link.url,
    label: stripOwnPrefix(link.label || deriveLinkLabel(link.url), docRef),
  }))

  const counts = new Map<string, number>()
  for (const link of resolved) {
    counts.set(link.label, (counts.get(link.label) ?? 0) + 1)
  }

  const seen = new Map<string, number>()
  return resolved.map((link) => {
    if ((counts.get(link.label) ?? 0) < 2) return link
    const number = threadNumber(link.url)
    if (number) return { ...link, label: `${link.label} #${number}` }
    const ordinal = (seen.get(link.label) ?? 0) + 1
    seen.set(link.label, ordinal)
    return { ...link, label: `${link.label} (${ordinal})` }
  })
}

// One DS "facts" row: label in Body Small secondary, value in Body Small
// primary. Rows are separated by hairlines (divide-y on the list). Every
// row's first line is one 35px control tall, text or chips, so the labels
// fall at an even rhythm down the card and each sits level with its value.
function Fact({
  label,
  controls = false,
  children,
}: {
  label: string
  controls?: boolean
  children: ReactNode
}) {
  return (
    <div className="grid min-w-0 gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6">
      <dt className="text-body-sm text-muted-foreground sm:py-1.5">{label}</dt>
      <dd
        className={
          controls
            ? 'text-body-sm text-foreground min-w-0 font-semibold break-words'
            : 'text-body-sm text-foreground min-w-0 font-semibold break-words sm:py-1.5'
        }
      >
        {children}
      </dd>
    </div>
  )
}

// Text with CIP-NNNN / CPS-NNNN references linked to their pages.
function LinkedRefs({ text }: { text: string }) {
  return (
    <>
      {statusParts(text).map((part, index) =>
        part.href ? (
          <Link key={index} href={part.href} className={contentLink}>
            {part.text}
          </Link>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </>
  )
}

// 'Inactive (superseded by CIP-0121)' -> 'Superseded by CIP-0121'. The
// status word itself is shown by the pill.
function statusReason(status: string): string {
  const trimmed = status.trim()
  const rest = trimmed
    .slice(statusKey(trimmed).length)
    .trim()
    .replace(/^[:\-–—]\s*/, '')
    .replace(/^\(([\s\S]*)\)$/, '$1')
    .trim()
  return rest.charAt(0).toUpperCase() + rest.slice(1)
}

// UTC, so the build machine's timezone cannot shift the day
function formatLongDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

// External link chips (Discussions, Comments, Solution To, ...): DS Tag
// outline with an external-link icon. Internal document links get no icon.
function LinkChip({
  href,
  label,
  tooltip,
}: {
  href: string
  label: string
  tooltip: string
}) {
  const isExternal = !href.startsWith('/')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Tag asChild variant="outline">
          <Link
            href={href}
            {...(isExternal
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {})}
          >
            {/* Long thread titles truncate inside the pill; the tooltip
                carries the full text. */}
            <span className="min-w-0 truncate">{label}</span>
            {isExternal && <ExternalLinkIcon aria-hidden="true" />}
          </Link>
        </Tag>
      </TooltipTrigger>
      <TooltipContent className="max-w-sm">
        <p>{tooltip}</p>
        <p className="font-semibold">{label}</p>
        <p className="text-on-inverse-secondary break-all">{href}</p>
      </TooltipContent>
    </Tooltip>
  )
}

function linkChips(links: LinkEntry[], tooltip: string, docRef?: string) {
  return resolveLinkLabels(links, docRef).map((link, index) => (
    <LinkChip key={index} href={link.url} label={link.label} tooltip={tooltip} />
  ))
}

function LinkChips({
  links,
  tooltip,
  docRef,
}: {
  links: LinkEntry[]
  tooltip: string
  docRef?: string
}) {
  return (
    <>
      {resolveLinkLabels(links, docRef).map((link, index) => (
        <LinkChip
          key={index}
          href={link.url}
          label={link.label}
          tooltip={tooltip}
        />
      ))}
    </>
  )
}

function ChipList({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-wrap gap-2">{children}</div>
}

function parseAuthors(authors: string[]) {
  return authors.map((author) => {
    const [name, contact] = author.split('<')
    const value = contact ? contact.replace('>', '').trim() : null
    return {
      name: name.trim(),
      contact: value,
      href: contactHref(value),
    }
  })
}

function parseImplementors(implementors: (string | Record<string, string>)[]) {
  if (!implementors || implementors.length === 0) {
    return []
  }

  const validImplementors = implementors.filter((impl) => {
    if (typeof impl === 'string') {
      return impl && impl.trim() && impl.trim().toLowerCase() !== 'n/a'
    } else if (typeof impl === 'object' && impl !== null) {
      return true // Objects are considered valid
    }
    return false
  })

  if (validImplementors.length === 0) {
    return []
  }

  return validImplementors.map((implementor) => {
    // Handle object format (e.g., {"Cardano Signer": "https://github.com/..."})
    if (typeof implementor === 'object' && implementor !== null) {
      const entries = Object.entries(implementor)
      if (entries.length > 0) {
        const [name, url] = entries[0]
        return {
          name: name.trim(),
          url: url && url.trim() ? url.trim() : null,
          isEmail: false,
        }
      }
      return {
        name: 'Unknown',
        url: null,
        isEmail: false,
      }
    }

    // Handle string format
    const trimmed = implementor.trim().replace(/[,;.]+$/, '')

    const match = trimmed.match(/^(.+?)\s*<(.+?)>$/)
    if (match) {
      const name = match[1].trim()
      const contact = match[2].trim()

      const url = contactHref(contact)

      return {
        name,
        url,
        isEmail: isEmailHref(url),
      }
    }

    const urlPattern = /^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/.*)?$|^https?:\/\/.+$/
    if (urlPattern.test(trimmed)) {
      const url = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`
      return {
        name: trimmed,
        url,
        isEmail: false,
      }
    }

    return {
      name: trimmed,
      url: null,
      isEmail: false,
    }
  })
}

interface DocumentMetadataProps {
  document: {
    Status: string
    CIP?: number | string
    CPS?: number | string
    Category?: string
    Type?: string
    Created: string
    Updated?: string
    License?: string
    Authors?: string[]
    Implementors?: (string | Record<string, string>)[] | null
    Requires?: string | (string | number)[]
    'Comments-Summary'?: string
    'Post-History'?: string
    'Comments-URI'?: string | string[]
    'Discussions-To'?: string
    Discussions?: LinkEntry[] | null
    'Solution To'?: LinkEntry[] | null
    'Proposed Solutions'?: LinkEntry[] | null
  }
  type?: 'CIP' | 'CPS'
}

// The document's header facts: a card of label / value rows (cardano.org DS
// "facts" pattern) with the status pill, people and link chips.
export function DocumentMetadata({
  document,
  type = 'CIP',
}: DocumentMetadataProps) {
  const status = statusInfo(document.Status, type)
  const reason = statusReason(document.Status)
  const authors = parseAuthors(document.Authors ?? [])
  const implementors = parseImplementors(document.Implementors || [])
  const requires =
    document.Requires &&
    (!Array.isArray(document.Requires) || document.Requires.length > 0)
      ? Array.isArray(document.Requires)
        ? document.Requires.join(', ')
        : String(document.Requires)
      : null
  const commentsUris = document['Comments-URI']
    ? Array.isArray(document['Comments-URI'])
      ? document['Comments-URI']
      : [document['Comments-URI']]
    : []
  const hasDiscussions =
    !!document['Discussions-To'] ||
    (!!document.Discussions && document.Discussions.length > 0)

  const number = type === 'CIP' ? document.CIP : document.CPS
  const docRef =
    number !== undefined && /^\d+$/.test(String(number))
      ? `${type}-${String(number).padStart(4, '0')}`
      : undefined
  const discussionChips = [
    ...(document['Discussions-To']
      ? [
          <LinkChip
            key="discussions-to"
            href={document['Discussions-To']}
            label="Discussion thread"
            tooltip="Join the discussion"
          />,
        ]
      : []),
    ...linkChips(document.Discussions ?? [], 'Join the discussion', docRef),
  ]
  const updated =
    document.Updated && document.Updated !== document.Created
      ? document.Updated
      : null

  return (
    <div className="bg-card rounded-lg border p-6">
      <dl className="divide-y">
        <Fact label="Status" controls>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex items-center gap-1">
              <StatusPill status={document.Status} />
              {status && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      asChild
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground"
                    >
                      <Link
                        href={status.href}
                        aria-label={`${status.description} About statuses`}
                      >
                        <InfoIcon aria-hidden="true" />
                      </Link>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-64">
                    <p>{status.description}</p>
                    {/* The pointer can move onto the tooltip, so this line
                        is a real link. Keyboard users reach the same page
                        through the icon, so it stays out of the tab order. */}
                    <Link
                      href={status.href}
                      tabIndex={-1}
                      className="text-on-inverse-secondary hover:text-on-inverse underline decoration-1 underline-offset-[0.2em]"
                    >
                      More about statuses
                    </Link>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
            {reason && (
              <span className="text-muted-foreground font-light">
                <LinkedRefs text={reason} />
              </span>
            )}
          </div>
        </Fact>

        {document.Category && (
          <Fact label="Category">{document.Category}</Fact>
        )}

        {document.Type && <Fact label="Type">{document.Type}</Fact>}

        <Fact label="Created">
          <time dateTime={document.Created}>
            {formatLongDate(document.Created)}
          </time>
        </Fact>

        {updated && (
          <Fact label="Updated">
            <time dateTime={updated}>{formatLongDate(updated)}</time>
          </Fact>
        )}

        {document.License && <Fact label="License">{document.License}</Fact>}

        {authors.length > 0 && (
          <Fact label={authors.length === 1 ? 'Author' : 'Authors'} controls>
            <ChipList>
              {authors.map((author, index) => (
                <Tooltip key={index}>
                  <TooltipTrigger asChild>
                    {author.href ? (
                      <Tag asChild variant="ghost">
                        <Link href={author.href}>{author.name}</Link>
                      </Tag>
                    ) : (
                      <Tag variant="ghost">{author.name}</Tag>
                    )}
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Contact {author.name}</p>
                    {author.contact && (
                      <p className="text-on-inverse-secondary break-all">
                        {author.contact}
                      </p>
                    )}
                  </TooltipContent>
                </Tooltip>
              ))}
            </ChipList>
          </Fact>
        )}

        <Fact label="Implementors" controls>
          <ChipList>
            {implementors.length === 0 ? (
              <Tag variant="muted">N/A</Tag>
            ) : (
              implementors.map((implementor, index) =>
                implementor.url ? (
                  <Tooltip key={index}>
                    <TooltipTrigger asChild>
                      <Tag asChild variant="ghost">
                        <Link
                          href={implementor.url}
                          {...(implementor.isEmail
                            ? {}
                            : { target: '_blank', rel: 'noopener noreferrer' })}
                        >
                          {implementor.name}
                        </Link>
                      </Tag>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>
                        {implementor.isEmail
                          ? `Contact ${implementor.name}`
                          : `Visit ${implementor.name}`}
                      </p>
                      <p className="text-on-inverse-secondary break-all">
                        {implementor.isEmail
                          ? implementor.url.replace('mailto:', '')
                          : implementor.url}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <Tag key={index} variant="muted">
                    {implementor.name}
                  </Tag>
                ),
              )
            )}
          </ChipList>
        </Fact>

        {requires && (
          <Fact label="Requires">
            <span className="font-mono font-normal">
              <LinkedRefs text={requires} />
            </span>
          </Fact>
        )}

        {document['Comments-Summary'] && (
          <Fact label="Comments summary">
            <span className="font-light">{document['Comments-Summary']}</span>
          </Fact>
        )}

        {document['Post-History'] && (
          <Fact label="Post history">
            <span className="font-light">{document['Post-History']}</span>
          </Fact>
        )}

        {commentsUris.length > 0 && (
          <Fact label="Comments" controls>
            <ChipList>
              {commentsUris.map((uri, index) => (
                <LinkChip
                  key={index}
                  href={uri}
                  label={
                    commentsUris.length > 1
                      ? `Comment thread ${index + 1}`
                      : 'Comment thread'
                  }
                  tooltip="View comments"
                />
              ))}
            </ChipList>
          </Fact>
        )}

        {hasDiscussions && (
          <Fact label="Discussions" controls>
            <CollapsibleChips>{discussionChips}</CollapsibleChips>
          </Fact>
        )}

        {document['Solution To'] && document['Solution To'].length > 0 && (
          <Fact label="Solution to" controls>
            <ChipList>
              <LinkChips
                links={document['Solution To']}
                tooltip="View problem statement"
                docRef={docRef}
              />
            </ChipList>
          </Fact>
        )}

        {document['Proposed Solutions'] &&
          document['Proposed Solutions'].length > 0 && (
            <Fact label="Proposed solutions" controls>
              <CollapsibleChips>
                {linkChips(
                  document['Proposed Solutions'],
                  'View proposed solution',
                  docRef,
                )}
              </CollapsibleChips>
            </Fact>
          )}
      </dl>
    </div>
  )
}

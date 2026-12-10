import Link from 'next/link'
import { Fragment } from 'react'
import { Separator } from '@/components/ui/separator'
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip'
import {
  CalendarIcon,
  UserIcon,
  GitBranchIcon,
  ExternalLinkIcon,
  FileTextIcon,
  TagIcon,
  ClockIcon,
  FlagIcon,
  FolderIcon,
  InfoIcon,
  LightbulbIcon,
  TargetIcon,
} from 'lucide-react'
import type { LinkEntry } from '@/lib/link-entries'
import { statusInfo, statusParts } from '@/lib/status'
import { contactHref, isEmailHref } from '@/lib/contact'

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

// Fill in missing labels from the URL and disambiguate repeats so two
// chips never share the same accessible name.
function resolveLinkLabels(links: LinkEntry[]) {
  const resolved = links.map((link) => ({
    url: link.url,
    label: link.label || deriveLinkLabel(link.url),
  }))

  const counts = new Map<string, number>()
  for (const link of resolved) {
    counts.set(link.label, (counts.get(link.label) ?? 0) + 1)
  }

  const seen = new Map<string, number>()
  return resolved.map((link) => {
    if ((counts.get(link.label) ?? 0) < 2) return link
    const ordinal = (seen.get(link.label) ?? 0) + 1
    seen.set(link.label, ordinal)
    return { ...link, label: `${link.label} (${ordinal})` }
  })
}

function LinkChips({
  links,
  tooltip,
  chipClassName,
}: {
  links: LinkEntry[]
  tooltip: string
  chipClassName: string
}) {
  return (
    <>
      {resolveLinkLabels(links).map((link, index) => {
        const isExternal = !link.url.startsWith('/')
        return (
          <Tooltip key={index}>
            <TooltipTrigger asChild>
              <Link
                href={link.url}
                {...(isExternal
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {})}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${chipClassName}`}
              >
                {link.label}
                {isExternal && <ExternalLinkIcon className="h-3 w-3" />}
              </Link>
            </TooltipTrigger>
            <TooltipContent>
              <p>{tooltip}</p>
              <p className="text-xs opacity-80">{link.url}</p>
            </TooltipContent>
          </Tooltip>
        )
      })}
    </>
  )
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

export function DocumentMetadata({
  document,
  type = 'CIP',
}: DocumentMetadataProps) {
  const status = statusInfo(document.Status, type)

  return (
    <div className="bg-card/50 space-y-6 rounded-xl border p-6">
      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3">
          <FlagIcon className="text-primary/70 mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              Status
            </div>
            <div className="text-foreground flex items-center gap-1.5 text-sm font-medium">
              <span>
                {statusParts(document.Status).map((part, index) =>
                  part.href ? (
                    <Link
                      key={index}
                      href={part.href}
                      className="underline underline-offset-2"
                    >
                      {part.text}
                    </Link>
                  ) : (
                    <Fragment key={index}>{part.text}</Fragment>
                  ),
                )}
              </span>
              {status && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href={status.href}
                      aria-label={`${status.description} About statuses`}
                      className="text-muted-foreground hover:text-foreground shrink-0 transition-colors"
                    >
                      <InfoIcon className="h-3.5 w-3.5" />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-64">
                    <p>{status.description}</p>
                    <p className="text-xs opacity-80">
                      Click for more about statuses
                    </p>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>
        </div>

        {document.Category && (
          <div className="flex items-start gap-3">
            <FolderIcon className="text-primary/70 mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Category
              </div>
              <div className="text-foreground text-sm font-medium">
                {document.Category}
              </div>
            </div>
          </div>
        )}

        {document.Type && (
          <div className="flex items-start gap-3">
            <FileTextIcon className="text-primary/70 mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Type
              </div>
              <div className="text-foreground text-sm font-medium">
                {document.Type}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-start gap-3">
          <CalendarIcon className="text-primary/70 mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              Created
            </div>
            <time
              dateTime={document.Created}
              className="text-foreground text-sm font-medium"
            >
              {new Date(document.Created).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </time>
          </div>
        </div>

        {document.Updated && document.Updated !== document.Created && (
          <div className="flex items-start gap-3">
            <ClockIcon className="text-primary/70 mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Updated
              </div>
              <time
                dateTime={document.Updated}
                className="text-foreground text-sm font-medium"
              >
                {new Date(document.Updated).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </time>
            </div>
          </div>
        )}

        {document.License && (
          <div className="flex items-start gap-3">
            <TagIcon className="text-primary/70 mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                License
              </div>
              <div className="text-foreground text-sm font-medium">
                {document.License}
              </div>
            </div>
          </div>
        )}
      </div>

      {document.Authors && document.Authors.length > 0 && (
        <>
          <div className="-mx-6">
            <Separator />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <UserIcon className="text-primary/70 h-4 w-4" />
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                {document.Authors.length === 1 ? 'Author' : 'Authors'}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {parseAuthors(document.Authors).map((author, index) => (
                <Tooltip key={index}>
                  <TooltipTrigger asChild>
                    {author.href ? (
                      <Link
                        href={author.href}
                        className="bg-secondary/60 hover:bg-secondary/80 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
                      >
                        {author.name}
                      </Link>
                    ) : (
                      <span className="bg-secondary/60 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium">
                        {author.name}
                      </span>
                    )}
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Contact {author.name}</p>
                    {author.contact && (
                      <p className="text-xs opacity-80">{author.contact}</p>
                    )}
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>
        </>
      )}

      <>
        <div className="-mx-6">
          <Separator />
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <GitBranchIcon className="text-primary/70 h-4 w-4" />
            <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              Implementors
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(() => {
              const parsedImplementors = parseImplementors(
                document.Implementors || [],
              )

              if (parsedImplementors.length === 0) {
                return (
                  <span className="bg-muted/60 text-muted-foreground inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium">
                    N/A
                  </span>
                )
              }

              return parsedImplementors.map((implementor, index) => (
                <Tooltip key={index}>
                  <TooltipTrigger asChild>
                    {implementor.url ? (
                      <Link
                        href={implementor.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-accent/60 hover:bg-accent/80 text-accent-foreground inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors"
                      >
                        {implementor.name}
                      </Link>
                    ) : (
                      <span className="bg-accent/60 text-accent-foreground inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium">
                        {implementor.name}
                      </span>
                    )}
                  </TooltipTrigger>
                  <TooltipContent>
                    {implementor.url ? (
                      <>
                        <p>
                          {implementor.isEmail
                            ? `Contact ${implementor.name}`
                            : `Visit ${implementor.name}`}
                        </p>
                        <p className="text-xs opacity-80">
                          {implementor.isEmail
                            ? implementor.url.replace('mailto:', '')
                            : implementor.url}
                        </p>
                      </>
                    ) : (
                      <p>{implementor.name}</p>
                    )}
                  </TooltipContent>
                </Tooltip>
              ))
            })()}
          </div>
        </div>
      </>

      {document.Requires &&
        (!Array.isArray(document.Requires) || document.Requires.length > 0) && (
          <>
            <div className="-mx-6">
              <Separator />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <FileTextIcon className="text-primary/70 h-4 w-4" />
                <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  Requirements
                </div>
              </div>
              <div className="bg-muted/50 rounded-lg p-3">
                <div className="text-foreground font-mono text-sm">
                  {Array.isArray(document.Requires)
                    ? document.Requires.join(', ')
                    : document.Requires}
                </div>
              </div>
            </div>
          </>
        )}

      {document['Comments-Summary'] && (
        <>
          <div className="-mx-6">
            <Separator />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <FileTextIcon className="text-primary/70 h-4 w-4" />
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Comments Summary
              </div>
            </div>
            <div className="text-foreground text-sm">
              {document['Comments-Summary']}
            </div>
          </div>
        </>
      )}

      {document['Post-History'] && (
        <>
          <div className="-mx-6">
            <Separator />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <ClockIcon className="text-primary/70 h-4 w-4" />
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Post History
              </div>
            </div>
            <div className="text-foreground text-sm">
              {document['Post-History']}
            </div>
          </div>
        </>
      )}

      {document['Comments-URI'] && (
        <>
          <div className="-mx-6">
            <Separator />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <ExternalLinkIcon className="text-primary/70 h-4 w-4" />
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Comments
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {Array.isArray(document['Comments-URI']) ? (
                document['Comments-URI'].map((uri, index) => (
                  <Tooltip key={index}>
                    <TooltipTrigger asChild>
                      <Link
                        href={uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-green-500/10 px-3 py-1.5 text-sm font-medium text-green-600 transition-colors hover:bg-green-500/20 dark:text-green-400"
                      >
                        Comment Thread {index + 1}
                        <ExternalLinkIcon className="h-3 w-3" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>View comments</p>
                      <p className="text-xs opacity-80">{uri}</p>
                    </TooltipContent>
                  </Tooltip>
                ))
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href={document['Comments-URI']}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-green-500/10 px-3 py-1.5 text-sm font-medium text-green-600 transition-colors hover:bg-green-500/20 dark:text-green-400"
                    >
                      Comment Thread
                      <ExternalLinkIcon className="h-3 w-3" />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>View comments</p>
                    <p className="text-xs opacity-80">
                      {document['Comments-URI']}
                    </p>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>
        </>
      )}

      {(document['Discussions-To'] ||
        (document.Discussions && document.Discussions.length > 0)) && (
        <>
          <div className="-mx-6">
            <Separator />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <ExternalLinkIcon className="text-primary/70 h-4 w-4" />
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Discussions
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {document['Discussions-To'] && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href={document['Discussions-To']}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500/10 px-3 py-1.5 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-500/20 dark:text-blue-400"
                    >
                      Discussion Thread
                      <ExternalLinkIcon className="h-3 w-3" />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Join the discussion</p>
                    <p className="text-xs opacity-80">
                      {document['Discussions-To']}
                    </p>
                  </TooltipContent>
                </Tooltip>
              )}
              {document.Discussions && (
                <LinkChips
                  links={document.Discussions}
                  tooltip="Join the discussion"
                  chipClassName="bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 dark:text-blue-400"
                />
              )}
            </div>
          </div>
        </>
      )}

      {document['Solution To'] && document['Solution To'].length > 0 && (
        <>
          <div className="-mx-6">
            <Separator />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <TargetIcon className="text-primary/70 h-4 w-4" />
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Solution To
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <LinkChips
                links={document['Solution To']}
                tooltip="View problem statement"
                chipClassName="bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 dark:text-purple-400"
              />
            </div>
          </div>
        </>
      )}

      {document['Proposed Solutions'] &&
        document['Proposed Solutions'].length > 0 && (
          <>
            <div className="-mx-6">
              <Separator />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <LightbulbIcon className="text-primary/70 h-4 w-4" />
                <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                  Proposed Solutions
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <LinkChips
                  links={document['Proposed Solutions']}
                  tooltip="View proposed solution"
                  chipClassName="bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 dark:text-purple-400"
                />
              </div>
            </div>
          </>
        )}
    </div>
  )
}

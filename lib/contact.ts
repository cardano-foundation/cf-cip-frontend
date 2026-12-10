// Author and implementor contacts in frontmatter ('Name <contact>') are
// usually emails, but some are profile URLs (e.g. '<https://x.com/handle>').
export function contactHref(contact: string | null | undefined): string | null {
  const value = contact?.trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value)) return value
  if (/^mailto:/i.test(value)) return value
  if (/^[^\s@]+@[^\s@]+$/.test(value)) return `mailto:${value}`
  // Bare domains such as 'github.com/org/repo'
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(value))
    return `https://${value}`
  return null
}

export function isEmailHref(href: string | null): boolean {
  return href?.startsWith('mailto:') ?? false
}

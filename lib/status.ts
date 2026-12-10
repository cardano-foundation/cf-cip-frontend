// Status handling for CIPs and CPSs. Statuses may carry a reason, e.g.
// 'Inactive (superseded by CIP-0121)': the first word is the status.

// Semantic tone of a status. Rendered by components/status-pill.tsx as the
// colour of the dot (never of the label text: status colours fail 4.5:1 as
// text in Light). The tone keys map to the --site-* status tokens:
// info -> --site-info, success -> --site-success, warning -> --site-warning,
// neutral -> --ifm-color-emphasis-500.
export type StatusTone = 'info' | 'success' | 'warning' | 'neutral'

// 'Inactive (superseded by CIP-0121)' -> 'inactive'
export function statusKey(status: string): string {
  return status
    .trim()
    .split(/[\s(:]/)[0]
    .toLowerCase()
}

export function statusTone(status: string): StatusTone {
  switch (statusKey(status)) {
    case 'proposed':
    case 'draft':
      return 'info'
    case 'active':
    case 'solved':
      return 'success'
    case 'open':
      return 'warning'
    default:
      return 'neutral'
  }
}

// The status word alone, capitalised: 'inactive (...)' -> 'Inactive'.
export function statusLabel(status: string): string {
  const key = statusKey(status)
  if (!key) return 'Unknown'
  return key.charAt(0).toUpperCase() + key.slice(1)
}

// What a status means, from CIP-0001 (CIPs) and CIP-9999 (CPSs), and where
// it is defined.
const STATUS_INFO: Record<
  'CIP' | 'CPS',
  Record<string, { description: string; href: string }>
> = {
  CIP: {
    proposed: {
      description:
        'Merged and reviewed, but not yet in effect: it has not met its Path to Active.',
      href: '/cip/CIP-0001#status-proposed',
    },
    active: {
      description:
        'In effect: implemented, live on mainnet or adopted, as its Path to Active requires.',
      href: '/cip/CIP-0001#status-active',
    },
    inactive: {
      description: 'No longer in effect or pursued, for the reason given.',
      href: '/cip/CIP-0001#status-inactive',
    },
  },
  CPS: {
    open: {
      description:
        'No proposed solution fully meets the goals of this problem yet.',
      href: '/cip/CIP-9999#statuses',
    },
    solved: {
      description: 'A complete solution has been found and implemented.',
      href: '/cip/CIP-9999#statuses',
    },
    inactive: {
      description: 'Obsolete or withdrawn, for the reason given.',
      href: '/cip/CIP-9999#statuses',
    },
  },
}

export function statusInfo(status: string, type: 'CIP' | 'CPS') {
  return STATUS_INFO[type][statusKey(status)] ?? null
}

// 'Inactive (superseded by CIP-0121 and CIP-0122)' -> text and document
// links, so the reason can link to the documents it names.
export function statusParts(status: string): { text: string; href?: string }[] {
  const parts: { text: string; href?: string }[] = []
  let last = 0
  for (const match of status.matchAll(/\b(CIP|CPS)-?(\d{1,4})\b/g)) {
    if (match.index > last)
      parts.push({ text: status.slice(last, match.index) })
    const id = `${match[1]}-${match[2].padStart(4, '0')}`
    parts.push({ text: match[0], href: `/${match[1].toLowerCase()}/${id}` })
    last = match.index + match[0].length
  }
  if (last < status.length) parts.push({ text: status.slice(last) })
  return parts
}

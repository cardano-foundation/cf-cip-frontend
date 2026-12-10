// Badge classes per document status. Shared by the content collections and
// the client, so the class strings need not be shipped once per document.
export function statusBadgeColor(status: string): string {
  // Statuses may carry a reason, e.g. 'Inactive (superseded by CIP-0121)'
  switch (status.split(' ')[0].toLowerCase()) {
    case 'proposed':
    case 'draft':
      return 'bg-cf-blue-600/30 ring-cf-blue-600/30 text-blue-600'
    case 'solved':
    case 'active':
      return 'bg-cf-green-600/30 ring-cf-green-600/30 text-green-600'
    case 'inactive':
      return 'bg-cf-red-600/20 ring-cf-red-600/20 text-red-600'
    case 'open':
      return 'bg-cf-yellow-600/20 ring-cf-yellow-600/20 text-yellow-600'
    default:
      return 'bg-white/10 ring-gray-100/10 text-slate-300'
  }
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
  return STATUS_INFO[type][status.split(/[\s(:]/)[0].toLowerCase()] ?? null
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

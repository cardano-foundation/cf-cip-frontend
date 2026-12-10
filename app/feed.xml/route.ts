import { commitTitle, commitUrl, getRecentChanges } from '@/lib/history'
import { SITE_NAME, SITE_URL } from '@/lib/doc-metadata'

// Atom feed of merged changes, prerendered at build time.
export const dynamic = 'force-static'

const escape = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export function GET() {
  const changes = getRecentChanges(50)
  const updated = changes[0]?.date ?? new Date(0).toISOString()

  const entries = changes.map((change) => {
    const ids = change.docs.map((doc) => doc.url.split('/').pop()).join(', ')
    const subject = commitTitle(change)
    // Most subjects already start with the document ID ('CIP-0030 | ...')
    const title = /^(CIP|CPS)[-\s]?\d+/i.test(subject)
      ? subject
      : `${ids}: ${subject}`
    const docs = change.docs
      .map(
        (doc) =>
          `<li><a href="${SITE_URL}${doc.url}">${escape(doc.url.split('/').pop()!)}</a> ${escape(doc.title)}</li>`,
      )
      .join('')
    const summary = `<ul>${docs}</ul><p><a href="${commitUrl(change)}">${change.pr ? `Pull request #${change.pr}` : 'Commit'}</a></p>`
    return `  <entry>
    <id>${escape(commitUrl(change))}</id>
    <title>${escape(title)}</title>
    <updated>${change.date}</updated>
    <link rel="alternate" href="${SITE_URL}${change.docs[0].url}"/>
    <link rel="related" href="${escape(commitUrl(change))}"/>
${change.docs.map((doc) => `    <category term="${doc.type}"/>`).join('\n')}
    <content type="html">${escape(summary)}</content>
  </entry>`
  })

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${SITE_URL}/changes</id>
  <title>${escape(SITE_NAME)}: recent changes</title>
  <updated>${updated}</updated>
  <link rel="self" href="${SITE_URL}/feed.xml"/>
  <link rel="alternate" href="${SITE_URL}/changes"/>
  <author><name>Cardano Foundation</name></author>
${entries.join('\n')}
</feed>
`
  return new Response(xml, {
    headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' },
  })
}

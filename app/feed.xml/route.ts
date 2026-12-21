import { getPublishedEntries } from '@/lib/stories'
import { absoluteUrl, site } from '@/lib/site'

export const revalidate = 3600

function escape(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export async function GET() {
  const entries = await getPublishedEntries()
  const items = entries.map((entry) => {
    const url = absoluteUrl(`/stories/${entry.slug}`)
    return `    <item>
      <title>${escape(entry.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escape(entry.data.description)}</description>
      <category>${escape(entry.data.category)}</category>
      <pubDate>${new Date(`${entry.data.date}T12:00:00Z`).toUTCString()}</pubDate>${entry.data.image ? `
      <enclosure url="${escape(entry.data.image)}" type="image/jpeg" length="0" />` : ''}
    </item>`
  }).join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(`${site.name} — ${site.tagline}`)}</title>
    <link>${site.url}</link>
    <description>${escape(site.description)}</description>
    <language>en</language>
    <atom:link href="${absoluteUrl('/feed.xml')}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}

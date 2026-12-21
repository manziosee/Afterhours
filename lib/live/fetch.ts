import { XMLParser } from 'fast-xml-parser'

const UA = 'Mozilla/5.0 (compatible; AfterhoursBot/1.0; +https://github.com/manziosee/Afterhours)'

/** Fetch JSON with ISR caching. Never throws: a failed source returns null so pages still render. */
export async function fetchJson<T>(url: string, revalidate = 300): Promise<T | null> {
  try {
    const response = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, next: { revalidate }, signal: AbortSignal.timeout(8000) })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  }
}

export async function fetchText(url: string, revalidate = 600): Promise<string | null> {
  try {
    const response = await fetch(url, { headers: { 'User-Agent': UA }, next: { revalidate }, signal: AbortSignal.timeout(8000) })
    if (!response.ok) return null
    return await response.text()
  } catch {
    return null
  }
}

export type NewsItem = {
  title: string
  link: string
  date: string
  image?: string
  summary?: string
  source: string
}

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', processEntities: true, htmlEntities: true })

const entities: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#039;': "'", '&#39;': "'", '&nbsp;': ' ', '&#8216;': '‘', '&#8217;': '’', '&#8220;': '“', '&#8221;': '”', '&#8211;': '–', '&#8212;': '—', '&#8230;': '…', '&#160;': ' ' }

export function cleanText(value: unknown, max = 220) {
  if (typeof value !== 'string') {
    if (value && typeof value === 'object' && '#text' in value) return cleanText((value as { '#text': unknown })['#text'], max)
    return ''
  }
  const text = value
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#?\w+;/g, (entity) => entities[entity] ?? (entity.startsWith('&#') ? String.fromCharCode(Number(entity.replace(/\D/g, ''))) : entity))
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : text
}

function pickImage(item: Record<string, unknown>): string | undefined {
  const candidates = [item['media:content'], item['media:thumbnail'], item.enclosure].flat().filter(Boolean) as Array<Record<string, string>>
  for (const candidate of candidates) {
    const url = candidate['@_url']
    if (url && !/\.(mp3|mp4|m4a)(\?|$)/i.test(url)) return url
  }
  const html = String(item['content:encoded'] ?? item.description ?? '')
  return html.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1]
}

export async function getRss(url: string, source: string, limit = 12, revalidate = 900): Promise<NewsItem[]> {
  const xml = await fetchText(url, revalidate)
  if (!xml) return []
  try {
    const doc = parser.parse(xml)
    const rawItems = doc?.rss?.channel?.item ?? doc?.feed?.entry ?? []
    const items = (Array.isArray(rawItems) ? rawItems : [rawItems]) as Array<Record<string, unknown>>
    return items.slice(0, limit).map((item) => {
      const link = typeof item.link === 'string' ? item.link : (item.link as Record<string, string>)?.['@_href'] ?? ''
      const date = String(item.pubDate ?? item.published ?? item.updated ?? '')
      return {
        title: cleanText(item.title, 160),
        link,
        date: date ? new Date(date).toISOString() : '',
        image: pickImage(item),
        summary: cleanText(item.description ?? item.summary, 200),
        source,
      }
    }).filter((item) => item.title && item.link.startsWith('http'))
  } catch {
    return []
  }
}

export function mergeNews(lists: NewsItem[][], limit: number) {
  const seen = new Set<string>()
  return lists.flat()
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((item) => {
      const key = item.title.toLowerCase().slice(0, 60)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, limit)
}

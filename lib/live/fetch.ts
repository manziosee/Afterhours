import { XMLParser } from 'fast-xml-parser'
import { recordFeed, recordSourceFailure } from '@/lib/server/news-log'

const UA = 'Mozilla/5.0 (compatible; AfterhoursBot/1.0; +https://github.com/manziosee/Afterhours)'

/** Fetch JSON with ISR caching. Never throws: a failed source returns null so pages still render. */
export async function fetchJson<T>(url: string, revalidate = 300): Promise<T | null> {
  try {
    const response = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, next: { revalidate }, signal: AbortSignal.timeout(8000) })
    if (!response.ok) {
      if (response.status >= 500 || response.status === 403 || response.status === 429) recordSourceFailure(url, response.status)
      return null
    }
    return (await response.json()) as T
  } catch (error) {
    recordSourceFailure(url, undefined, (error as Error).message)
    return null
  }
}

type TextResult = { text: string | null; status?: number; durationMs: number; error?: string }

async function fetchTextDetailed(url: string, revalidate: number): Promise<TextResult> {
  const started = Date.now()
  try {
    const response = await fetch(url, { headers: { 'User-Agent': UA }, next: { revalidate }, signal: AbortSignal.timeout(8000) })
    if (!response.ok) return { text: null, status: response.status, durationMs: Date.now() - started }
    return { text: await response.text(), status: response.status, durationMs: Date.now() - started }
  } catch (error) {
    return { text: null, durationMs: Date.now() - started, error: (error as Error).message }
  }
}

export async function fetchText(url: string, revalidate = 600): Promise<string | null> {
  const result = await fetchTextDetailed(url, revalidate)
  if (result.text === null && (result.error || (result.status ?? 0) >= 500)) recordSourceFailure(url, result.status, result.error)
  return result.text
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

/** Ask each publisher's image server for a sharp, full-width version instead of the feed's thumbnail. */
export function sharpImage(url: string | undefined, width = 1200): string | undefined {
  if (!url) return url
  const src = url.replace(/&amp;|&#038;/g, '&')
  // The Guardian signs resized URLs, but the same crop is published unsigned at fixed sizes.
  const guardian = src.match(/^https:\/\/i\.guim\.co\.uk\/img\/media\/([^/]+)\/([^/]+)\//)
  if (guardian) {
    // 1000.jpg only exists when the crop is at least 1000px wide; smaller crops are served at their own width.
    const cropWidth = Number(guardian[2].split('_')[2])
    return cropWidth && cropWidth < 1000 ? `https://media.guim.co.uk/${guardian[1]}/${guardian[2]}/master/${cropWidth}.jpg` : `https://media.guim.co.uk/${guardian[1]}/${guardian[2]}/1000.jpg`
  }
  try {
    const parsed = new URL(src)
    if (parsed.hostname === 'cdn.sanity.io') {
      parsed.searchParams.set('w', String(width))
      parsed.searchParams.set('auto', 'format')
      return parsed.toString()
    }
    if (parsed.pathname.includes('/wp-content/uploads/')) {
      // WordPress VIP: drop the thumbnail crop and ask for a wide rendition.
      parsed.pathname = parsed.pathname.replace(/-\d{2,4}x\d{2,4}(\.\w+)$/, '$1')
      parsed.search = `?w=${width}`
      return parsed.toString()
    }
  } catch {
    return src
  }
  return src
}

const notAPhoto = /\.(mp3|mp4|m4a|gif)(\?|$)|tracking|pixel|lazyload-fallback|spacer/i

function pickImage(item: Record<string, unknown>): string | undefined {
  const candidates = ([item['media:content'], item['media:thumbnail'], item.enclosure].flat().filter(Boolean) as Array<Record<string, string>>)
    .filter((candidate) => candidate['@_url'] && !notAPhoto.test(candidate['@_url']))
    .sort((a, b) => Number(b['@_width'] ?? 0) - Number(a['@_width'] ?? 0))
  if (candidates.length) return sharpImage(candidates[0]['@_url'])
  const html = String(item['content:encoded'] ?? item.description ?? '')
  for (const tag of html.match(/<img[^>]+>/gi) ?? []) {
    const src = tag.match(/data-lazy-src=["']([^"']+)["']/i)?.[1] ?? tag.match(/\ssrc=["']([^"']+)["']/i)?.[1]
    if (src && !notAPhoto.test(src)) return sharpImage(src)
  }
  return undefined
}

export async function getRss(url: string, source: string, limit = 12, revalidate = 900, collect = true): Promise<NewsItem[]> {
  const fetched = await fetchTextDetailed(url, revalidate)
  const xml = fetched.text
  const bytes = xml ? Buffer.byteLength(xml) : 0
  if (!xml) {
    recordFeed({ url, source, ok: false, status: fetched.status, bytes, durationMs: fetched.durationMs, items: [], error: fetched.error })
    return []
  }
  try {
    const doc = parser.parse(xml)
    const rawItems = doc?.rss?.channel?.item ?? doc?.feed?.entry ?? []
    const items = (Array.isArray(rawItems) ? rawItems : [rawItems]) as Array<Record<string, unknown>>
    const news = items.slice(0, limit).map((item) => {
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
    if (collect) recordFeed({ url, source, ok: true, status: fetched.status, bytes, durationMs: fetched.durationMs, items: news })
    return news
  } catch (error) {
    recordFeed({ url, source, ok: false, status: fetched.status, bytes, durationMs: fetched.durationMs, items: [], error: `Could not read the feed: ${(error as Error).message}` })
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

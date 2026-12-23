import { prisma } from '@/lib/db'
import { sectionForFeed } from '@/lib/analytics/classify'
import { background, logError } from './log'

type FeedResult = {
  url: string
  source: string
  ok: boolean
  status?: number
  bytes: number
  durationMs: number
  items: Array<{ title: string; link: string; date: string; image?: string }>
  error?: string
}

/** Store a feed pull and any headlines we haven't seen before. Runs after the response. */
export function recordFeed(result: FeedResult) {
  const section = sectionForFeed(result.url, result.source)
  if (!result.ok) {
    logError({ source: 'feed', message: `${result.source} feed failed${result.status ? ` (HTTP ${result.status})` : ''}${result.error ? `: ${result.error}` : ''}`, path: result.url })
  }
  background(async () => {
    let newItems = 0
    if (result.items.length) {
      const created = await prisma.newsItem.createMany({
        data: result.items.map((item) => ({
          link: item.link.slice(0, 2000),
          title: item.title.slice(0, 300),
          source: result.source,
          section,
          image: item.image?.slice(0, 2000) ?? null,
          publishedAt: item.date && !Number.isNaN(Date.parse(item.date)) ? new Date(item.date) : null,
        })),
        skipDuplicates: true,
      })
      newItems = created.count
    }
    await prisma.feedFetch.create({
      data: { source: result.source, section, url: result.url.slice(0, 1000), ok: result.ok, status: result.status ?? null, bytes: result.bytes, durationMs: result.durationMs, items: result.items.length, newItems },
    })
  })
}

const SOURCE_NAMES: Array<[RegExp, string]> = [
  [/marketingtools\.apple\.com/, 'Apple charts'],
  [/itunes\.apple\.com/, 'Apple search'],
  [/espn\.com/, 'ESPN scores'],
  [/boxofficemojo/, 'Box Office Mojo'],
  [/wikipedia\.org|wikimedia\.org/, 'Wikipedia'],
  [/themoviedb\.org/, 'TMDB films'],
  [/coingecko/, 'CoinGecko crypto prices'],
  [/finance\.yahoo/, 'Yahoo Finance stock prices'],
  [/er-api\.com/, 'Exchange rates'],
  [/thesportsdb/, 'TheSportsDB'],
  [/steampowered|steamstatic/, 'Steam games'],
  [/clevelandart/, 'Cleveland Museum of Art'],
  [/trends\.google/, 'Google Trends'],
  [/news\.google/, 'Google News'],
  [/alternative\.me/, 'Fear & Greed index'],
]

/** A plain-language name for a data source, e.g. "Apple charts" instead of its web address. */
export function sourceName(url: string) {
  let host = url
  try { host = new URL(url).hostname.replace(/^www\./, '') } catch { /* keep the raw url */ }
  return SOURCE_NAMES.find(([pattern]) => pattern.test(host))?.[1] ?? host
}

/** A JSON source (scores, charts, prices) failed. */
export function recordSourceFailure(url: string, status: number | undefined, error?: string) {
  const reason = status ? `answered with an error (HTTP ${status})` : /timeout|aborted/i.test(error ?? '') ? 'took too long to answer' : `could not be reached${error ? ` (${error})` : ''}`
  logError({ source: 'feed', message: `${sourceName(url)} ${reason}`, path: url })
}

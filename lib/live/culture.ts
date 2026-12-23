import { XMLParser } from 'fast-xml-parser'
import { cleanText, fetchJson, fetchText, getRss, mergeNews } from './fetch'

const WIKI = 'https://en.wikipedia.org/api/rest_v1'

type WikiPage = {
  titles: { normalized: string }
  description?: string
  extract?: string
  thumbnail?: { source: string }
  content_urls?: { desktop?: { page: string } }
  views?: number
}

export type WikiCard = { title: string; description?: string; extract?: string; image?: string; link: string; views?: number }
export type HistoryEvent = { year: number; text: string; image?: string; link?: string }

const toCard = (page: WikiPage): WikiCard => ({
  title: page.titles.normalized,
  description: page.description,
  extract: page.extract,
  image: page.thumbnail?.source,
  link: page.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(page.titles.normalized)}`,
  views: page.views,
})

function ymdPath(date: Date) {
  return `${date.getUTCFullYear()}/${String(date.getUTCMonth() + 1).padStart(2, '0')}/${String(date.getUTCDate()).padStart(2, '0')}`
}

type Featured = {
  tfa?: WikiPage
  mostread?: { date: string; articles: WikiPage[] }
  image?: { title: string; description?: { text: string }; image?: { source: string; width: number; height: number }; thumbnail?: { source: string }; artist?: { text?: string }; file_page?: string }
  news?: Array<{ story: string; links: WikiPage[] }>
  onthisday?: Array<{ text: string; year: number; pages: WikiPage[] }>
}

/** Wikipedia's daily featured feed: most-read articles, picture of the day, in the news, on this day. */
export async function getWikipediaToday(now = new Date()) {
  let data = await fetchJson<Featured>(`${WIKI}/feed/featured/${ymdPath(now)}`, 1800)
  if (!data?.mostread) data = await fetchJson<Featured>(`${WIKI}/feed/featured/${ymdPath(new Date(now.getTime() - 86_400_000))}`, 3600)
  const skip = /^(Main Page|Special:|Wikipedia:|Portal:|File:|Deaths in )/
  return {
    mostReadDate: data?.mostread?.date?.slice(0, 10) ?? '',
    mostRead: (data?.mostread?.articles ?? []).filter((page) => !skip.test(page.titles.normalized)).slice(0, 10).map(toCard),
    featured: data?.tfa ? toCard(data.tfa) : null,
    picture: data?.image?.image ? {
      title: data.image.title.replace(/^File:/, '').replace(/\.\w+$/, '').replace(/_/g, ' '),
      description: cleanText(data.image.description?.text ?? '', 260),
      image: data.image.thumbnail?.source?.replace(/\/\d+px-/, '/1280px-') ?? data.image.image.source,
      artist: cleanText(data.image.artist?.text ?? '', 80),
      link: data.image.file_page ?? 'https://commons.wikimedia.org/wiki/Main_Page',
    } : null,
    news: (data?.news ?? []).slice(0, 5).map((item) => ({
      text: cleanText(item.story, 220),
      image: item.links.find((link) => link.thumbnail)?.thumbnail?.source,
      link: item.links[0] ? toCard(item.links[0]).link : 'https://en.wikipedia.org/wiki/Portal:Current_events',
    })),
    onThisDay: (data?.onthisday ?? []).slice(0, 6).map((event): HistoryEvent => ({
      year: event.year,
      text: event.text,
      image: event.pages.find((page) => page.thumbnail)?.thumbnail?.source,
      link: event.pages[0] ? toCard(event.pages[0]).link : undefined,
    })),
  }
}

const ART_WORDS = /\b(painter|sculptor|artist|photographer|architect|illustrator|printmaker|designer|cartoonist|ceramicist)\b/i

/** Artists, photographers and architects born on today's date. */
export async function getArtistsBornToday(now = new Date(), limit = 6): Promise<HistoryEvent[]> {
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  const day = String(now.getUTCDate()).padStart(2, '0')
  const data = await fetchJson<{ births?: Array<{ text: string; year: number; pages: WikiPage[] }> }>(`${WIKI}/feed/onthisday/births/${month}/${day}`, 43200)
  return (data?.births ?? [])
    .filter((birth) => ART_WORDS.test(birth.text))
    .sort((a, b) => Number(Boolean(b.pages[0]?.thumbnail)) - Number(Boolean(a.pages[0]?.thumbnail)))
    .slice(0, limit)
    .sort((a, b) => a.year - b.year)
    .map((birth) => ({ year: birth.year, text: birth.text, image: birth.pages[0]?.thumbnail?.source, link: birth.pages[0] ? toCard(birth.pages[0]).link : undefined }))
}

export type Trend = { title: string; traffic: string; image?: string; headline?: string; link?: string; source?: string }

const xml = new XMLParser({ ignoreAttributes: false, processEntities: true, htmlEntities: true })
const asArray = <T,>(value: T | T[] | undefined): T[] => (value === undefined ? [] : Array.isArray(value) ? value : [value])

/** Google Trends daily trending searches (US). */
export async function getTrendingSearches(limit = 12): Promise<Trend[]> {
  const text = await fetchText('https://trends.google.com/trending/rss?geo=US', 1800)
  if (!text) return []
  try {
    const items = asArray(xml.parse(text)?.rss?.channel?.item) as Array<Record<string, unknown>>
    return items.slice(0, limit).map((item) => {
      const news = asArray(item['ht:news_item'] as Record<string, string> | Array<Record<string, string>>)[0]
      return {
        title: cleanText(item.title, 60),
        traffic: String(item['ht:approx_traffic'] ?? ''),
        image: typeof item['ht:picture'] === 'string' ? item['ht:picture'] : undefined,
        headline: news ? cleanText(news['ht:news_item_title'], 140) : undefined,
        link: news?.['ht:news_item_url'] ?? `https://www.google.com/search?q=${encodeURIComponent(cleanText(item.title, 60))}`,
        source: news?.['ht:news_item_source'],
      }
    })
  } catch {
    return []
  }
}

export type Game = { rank: number; appid: number; name: string; image: string; peak: number; lastWeek?: number; link: string }

/** Steam's most-played games right now (by daily peak concurrent players). */
export async function getMostPlayedGames(limit = 10): Promise<Game[]> {
  const data = await fetchJson<{ response?: { ranks: Array<{ rank: number; appid: number; last_week_rank?: number; peak_in_game: number }> } }>('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/', 3600)
  const ranks = (data?.response?.ranks ?? []).slice(0, limit)
  const details = await Promise.all(ranks.map((entry) => fetchJson<Record<string, { success: boolean; data?: { name: string; header_image?: string } }>>(`https://store.steampowered.com/api/appdetails?appids=${entry.appid}&filters=basic&cc=us`, 86400)))
  return ranks
    .map((entry, index) => {
      const info = details[index]?.[entry.appid]?.data
      return {
        rank: 0,
        appid: entry.appid,
        name: info?.name ?? `App ${entry.appid}`,
        image: info?.header_image ?? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${entry.appid}/header.jpg`,
        peak: entry.peak_in_game,
        lastWeek: entry.last_week_rank,
        link: `https://store.steampowered.com/app/${entry.appid}`,
      }
    })
    .sort((x, y) => y.peak - x.peak)
    .map((game, index) => ({ ...game, rank: index + 1 }))
}

type AppleResult = { id: string; name: string; artistName: string; artworkUrl100: string; url: string; genres?: Array<{ name: string }> }
export type BookRow = { rank: number; id: string; title: string; subtitle: string; image: string; link: string; genre?: string }

async function getAppleBooks(path: string, limit: number): Promise<BookRow[]> {
  const data = await fetchJson<{ feed?: { results: AppleResult[] } }>(`https://rss.marketingtools.apple.com/api/v2/us/${path}/${limit}/${path.startsWith('audio') ? 'audio-books' : 'books'}.json`, 3600)
  return (data?.feed?.results ?? []).map((result, index) => ({
    rank: index + 1,
    id: result.id,
    title: result.name,
    subtitle: result.artistName,
    image: result.artworkUrl100.replace('100x100bb', '200x300bb'),
    link: result.url,
    genre: result.genres?.find((genre) => !/^(Books|Audiobooks)$/.test(genre.name))?.name,
  }))
}

export const getTopBooks = (limit = 10) => getAppleBooks('books/top-paid', limit)
export const getTopAudiobooks = (limit = 10) => getAppleBooks('audio-books/top', limit)

export async function getCultureNews(limit = 9) {
  const lists = await Promise.all([
    getRss('https://www.theguardian.com/culture/rss', 'The Guardian'),
    getRss('https://feeds.npr.org/1008/rss.xml', 'NPR Arts'),
  ])
  return mergeNews(lists, limit)
}

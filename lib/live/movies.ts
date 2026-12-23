import { fetchJson, fetchText, getRss, mergeNews } from './fetch'
import { movieHref } from './movie-detail'

export type Movie = { id: string; title: string; poster: string; release?: string; genre?: string; summary?: string; link: string; rating?: string; href?: string }

type ItunesEntry = {
  id: { label: string; attributes: { 'im:id': string } }
  'im:name': { label: string }
  'im:image': Array<{ label: string }>
  'im:releaseDate'?: { attributes: { label: string } }
  category?: { attributes: { label: string } }
  summary?: { label: string }
  link: Array<{ attributes: { href: string; type?: string } }> | { attributes: { href: string } }
}

/** iTunes top movies chart (US) — what people are buying and renting right now. Updated several times a day. */
export async function getTrendingMovies(limit = 12): Promise<Movie[]> {
  const data = await fetchJson<{ feed?: { entry?: ItunesEntry[] } }>(`https://itunes.apple.com/us/rss/topmovies/limit=${limit}/json`, 3600)
  return (data?.feed?.entry ?? []).map((entry) => {
    const links = Array.isArray(entry.link) ? entry.link : [entry.link]
    return {
      id: entry.id.attributes['im:id'],
      title: entry['im:name'].label,
      poster: (entry['im:image'].at(-1)?.label ?? '').replace(/\d+x\d+bb/, '400x600bb'),
      release: entry['im:releaseDate']?.attributes.label,
      genre: entry.category?.attributes.label,
      summary: entry.summary?.label,
      link: links[0]?.attributes.href ?? entry.id.label,
      href: movieHref(entry.id.attributes['im:id'], entry['im:name'].label),
    }
  })
}

type TmdbMovie = { id: number; title: string; poster_path: string | null; release_date: string; overview: string; vote_average: number }

/**
 * Upcoming theatrical releases from TMDB. Needs a free TMDB_API_KEY (v3 key or v4 read token);
 * without it the section is hidden and the page still works.
 */
export async function getUpcomingMovies(limit = 12): Promise<Movie[]> {
  const key = process.env.TMDB_API_KEY
  if (!key) return []
  const isBearer = key.length > 40
  const url = `https://api.themoviedb.org/3/movie/upcoming?language=en-US&page=1&region=US${isBearer ? '' : `&api_key=${key}`}`
  try {
    const response = await fetch(url, { headers: isBearer ? { Authorization: `Bearer ${key}` } : {}, next: { revalidate: 21600 }, signal: AbortSignal.timeout(8000) })
    if (!response.ok) return []
    const data = (await response.json()) as { results?: TmdbMovie[] }
    const today = new Date().toISOString().slice(0, 10)
    return (data.results ?? [])
      .filter((movie) => movie.poster_path && movie.release_date >= today)
      .sort((a, b) => a.release_date.localeCompare(b.release_date))
      .slice(0, limit)
      .map((movie) => ({
        id: String(movie.id),
        title: movie.title,
        poster: `https://image.tmdb.org/t/p/w500${movie.poster_path}`,
        release: new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${movie.release_date}T12:00:00Z`)),
        summary: movie.overview,
        rating: movie.vote_average ? movie.vote_average.toFixed(1) : undefined,
        link: `https://www.themoviedb.org/movie/${movie.id}`,
      }))
  } catch {
    return []
  }
}

export async function getMovieNews(limit = 9) {
  const lists = await Promise.all([
    getRss('https://variety.com/v/film/feed/', 'Variety'),
    getRss('https://www.hollywoodreporter.com/c/movies/movie-news/feed/', 'The Hollywood Reporter'),
  ])
  return mergeNews(lists, limit)
}

export async function getEntertainmentNews(limit = 9) {
  const lists = await Promise.all([
    getRss('https://variety.com/v/tv/feed/', 'Variety TV'),
    getRss('https://www.hollywoodreporter.com/c/tv/tv-news/feed/', 'The Hollywood Reporter'),
    getRss('https://www.billboard.com/c/music/music-news/feed/', 'Billboard'),
  ])
  return mergeNews(lists, limit)
}

export type BoxOfficeRow = { rank: number; lastWeek: string; title: string; weekend: string; change: string; theaters: string; average: string; total: string; weeks: string; studio: string; link: string }

function stripTags(html: string) {
  return html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim()
}

export type BoxOfficeWeek = { week: string; title: string; dates: string; rows: BoxOfficeRow[] }

/** "2026W51" -> { year: 2026, week: 51 } */
export function parseWeek(value: string) {
  const match = value.match(/^(\d{4})W(\d{1,2})$/i)
  return match ? { year: Number(match[1]), week: Number(match[2]) } : null
}

/**
 * US/Canada weekend box office from Box Office Mojo — the latest weekend, or any past one ("2026W50").
 * Columns on the page: rank, last week, release, gross, %± LW, theaters, change, average, total, weeks, studio.
 */
export async function getBoxOffice(limit = 10, week?: string): Promise<BoxOfficeWeek> {
  const url = week ? `https://www.boxofficemojo.com/weekend/${week.toUpperCase()}/` : 'https://www.boxofficemojo.com/weekend/chart/'
  const html = await fetchText(url, week ? 86400 : 3600)
  if (!html) return { week: week ?? '', title: '', dates: '', rows: [] }
  const title = stripTags(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '')
  const dates = stripTags(html.match(/<h4[^>]*>([\s\S]*?)<\/h4>/)?.[1] ?? '')
  const numbers = title.match(/(\d{4}) Weekend (\d{1,2})/)
  const id = week?.toUpperCase() ?? (numbers ? `${numbers[1]}W${numbers[2].padStart(2, '0')}` : '')
  const table = html.slice(html.indexOf('<table'), html.indexOf('</table>'))
  const rows = table.split('<tr').slice(2).map((row) => {
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((match) => match[1])
    const href = cells[2]?.match(/href="([^"]+)"/)?.[1] ?? ''
    return {
      rank: Number(stripTags(cells[0] ?? '')),
      lastWeek: stripTags(cells[1] ?? ''),
      title: stripTags(cells[2] ?? ''),
      weekend: stripTags(cells[3] ?? ''),
      change: stripTags(cells[4] ?? ''),
      theaters: stripTags(cells[5] ?? ''),
      average: stripTags(cells[7] ?? ''),
      total: stripTags(cells[8] ?? ''),
      weeks: stripTags(cells[9] ?? ''),
      studio: stripTags(cells[10] ?? ''),
      link: href ? `https://www.boxofficemojo.com${href.split('?')[0]}` : url,
    }
  }).filter((row) => row.rank && row.title).slice(0, limit)
  return { week: id, title, dates, rows }
}

export type WeekendSummary = { week: string; dates: string; topTen: string; change: string; releases: string; number1: string }

/** Every weekend of a year with its #1 film — powers the box office archive. */
export async function getBoxOfficeWeekends(year: number): Promise<WeekendSummary[]> {
  const html = await fetchText(`https://www.boxofficemojo.com/weekend/by-year/${year}/`, 21600)
  if (!html) return []
  return html.slice(html.indexOf('<table')).split('<tr').slice(2).map((row) => {
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((match) => stripTags(match[1]))
    const week = row.match(/\/weekend\/(\d{4}W\d{2})\//)?.[1] ?? ''
    return { week, dates: cells[0] ?? '', topTen: cells[1] ?? '', change: cells[2] ?? '', releases: cells[5] ?? '', number1: cells[6] ?? '' }
  }).filter((row) => row.week && row.topTen.startsWith('$'))
}

export type YearFilm = { rank: number; title: string; gross: string; theaters: string; released: string; distributor: string; link: string }

/** The year's highest-grossing films at the US & Canada box office. */
export async function getYearBoxOffice(year: number, limit = 20): Promise<YearFilm[]> {
  const html = await fetchText(`https://www.boxofficemojo.com/year/${year}/`, 21600)
  if (!html) return []
  return html.slice(html.indexOf('<table')).split('<tr').slice(2).map((row) => {
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((match) => stripTags(match[1]))
    const href = row.match(/href="(\/release\/[^"?]+)/)?.[1]
    return { rank: Number(cells[0]), title: cells[1] ?? '', gross: cells[5] ?? '', theaters: cells[6] ?? '', released: cells[8] ?? '', distributor: cells[9] ?? '', link: href ? `https://www.boxofficemojo.com${href}` : `https://www.boxofficemojo.com/year/${year}/` }
  }).filter((film) => film.rank && film.title).slice(0, limit)
}

type ItunesMedia = { id: { attributes: { 'im:id': string }; label: string }; 'im:name': { label: string }; 'im:artist'?: { label: string }; 'im:image': Array<{ label: string }>; category?: { attributes: { label: string } }; link: Array<{ attributes: { href: string } }> | { attributes: { href: string } }; 'im:releaseDate'?: { attributes: { label: string } } }
export type MediaRow = { rank: number; id: string; title: string; subtitle: string; image: string; link: string; genre?: string; href?: string }

/** Generic iTunes chart reader (top TV seasons, music videos…). */
export async function getItunesChart(feed: 'toptvseasons' | 'topmusicvideos', limit = 10): Promise<MediaRow[]> {
  const data = await fetchJson<{ feed?: { entry?: ItunesMedia[] } }>(`https://itunes.apple.com/us/rss/${feed}/limit=${limit}/json`, 3600)
  return (data?.feed?.entry ?? []).map((entry, index) => {
    const links = Array.isArray(entry.link) ? entry.link : [entry.link]
    return {
      rank: index + 1,
      id: entry.id.attributes['im:id'],
      title: entry['im:name'].label,
      subtitle: entry['im:artist']?.label ?? entry['im:releaseDate']?.attributes.label ?? '',
      image: (entry['im:image'].at(-1)?.label ?? '').replace(/\d+x\d+bb/, '200x200bb'),
      link: links[0]?.attributes.href ?? entry.id.label,
      genre: entry.category?.attributes.label,
    }
  })
}

type PodcastResult = { id: string; name: string; artistName: string; artworkUrl100: string; url: string; genres?: Array<{ name: string }> }

/** Apple Podcasts top shows (US). */
export async function getTopPodcasts(limit = 10): Promise<MediaRow[]> {
  const data = await fetchJson<{ feed?: { results: PodcastResult[] } }>(`https://rss.marketingtools.apple.com/api/v2/us/podcasts/top/${limit}/podcasts.json`, 3600)
  return (data?.feed?.results ?? []).map((result, index) => ({
    rank: index + 1,
    id: result.id,
    title: result.name,
    subtitle: result.artistName,
    image: result.artworkUrl100.replace('100x100bb', '200x200bb'),
    link: result.url,
    genre: result.genres?.find((genre) => genre.name !== 'Podcasts')?.name,
  }))
}

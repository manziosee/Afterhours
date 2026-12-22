import { fetchJson } from './fetch'
import { slugify } from '../slug'

export const movieHref = (id: string, title: string) => `/movies/${id}-${slugify(title)}`

type ItunesMovie = {
  trackId: number
  trackName: string
  artistName?: string
  artworkUrl100?: string
  previewUrl?: string
  longDescription?: string
  shortDescription?: string
  contentAdvisoryRating?: string
  primaryGenreName?: string
  releaseDate?: string
  trackTimeMillis?: number
  trackViewUrl?: string
  trackPrice?: number
  trackRentalPrice?: number
  currency?: string
}

export type Provider = { name: string; logo: string }
export type MovieDetail = {
  id: string
  title: string
  director?: string
  poster: string
  backdrop?: string
  trailer?: string
  youtube?: string
  description?: string
  rating?: string
  genre?: string
  year?: string
  released?: string
  runtime?: string
  score?: string
  buy?: string
  rent?: string
  itunes?: string
  cast: Array<{ name: string; character?: string; photo?: string }>
  watch?: { link?: string; stream: Provider[]; rent: Provider[]; buy: Provider[] }
}

/** Optional TMDB enrichment (YouTube trailer, cast, score, where to watch). Only runs when TMDB_API_KEY is set. */
async function tmdb<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  const key = process.env.TMDB_API_KEY
  if (!key) return null
  const bearer = key.length > 40
  const query = new URLSearchParams({ language: 'en-US', ...params, ...(bearer ? {} : { api_key: key }) })
  try {
    const response = await fetch(`https://api.themoviedb.org/3${path}?${query}`, { headers: bearer ? { Authorization: `Bearer ${key}` } : {}, next: { revalidate: 86400 }, signal: AbortSignal.timeout(8000) })
    return response.ok ? ((await response.json()) as T) : null
  } catch {
    return null
  }
}

type TmdbDetail = {
  id: number
  backdrop_path?: string | null
  vote_average?: number
  videos?: { results?: Array<{ key: string; site: string; type: string; official?: boolean }> }
  credits?: { cast?: Array<{ name: string; character?: string; profile_path?: string | null }> }
  'watch/providers'?: { results?: Record<string, { link?: string; flatrate?: Array<{ provider_name: string; logo_path: string }>; rent?: Array<{ provider_name: string; logo_path: string }>; buy?: Array<{ provider_name: string; logo_path: string }> }> }
}

const IMG = 'https://image.tmdb.org/t/p'

async function enrich(title: string, year?: string) {
  const search = await tmdb<{ results?: Array<{ id: number; release_date?: string }> }>('/search/movie', { query: title, ...(year ? { year } : {}) })
  const hit = search?.results?.[0]
  if (!hit) return null
  const detail = await tmdb<TmdbDetail>(`/movie/${hit.id}`, { append_to_response: 'videos,credits,watch/providers' })
  if (!detail) return null
  const providers = detail['watch/providers']?.results?.US
  const toProviders = (list?: Array<{ provider_name: string; logo_path: string }>) => (list ?? []).slice(0, 6).map((item) => ({ name: item.provider_name, logo: `${IMG}/w92${item.logo_path}` }))
  const trailer = detail.videos?.results?.find((video) => video.site === 'YouTube' && video.type === 'Trailer' && video.official) ?? detail.videos?.results?.find((video) => video.site === 'YouTube' && video.type === 'Trailer')
  return {
    backdrop: detail.backdrop_path ? `${IMG}/w1280${detail.backdrop_path}` : undefined,
    score: detail.vote_average ? detail.vote_average.toFixed(1) : undefined,
    youtube: trailer?.key,
    cast: (detail.credits?.cast ?? []).slice(0, 10).map((person) => ({ name: person.name, character: person.character, photo: person.profile_path ? `${IMG}/w185${person.profile_path}` : undefined })),
    watch: providers ? { link: providers.link, stream: toProviders(providers.flatrate), rent: toProviders(providers.rent), buy: toProviders(providers.buy) } : undefined,
  }
}

const money = (value?: number, currency = 'USD') => (value ? new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value) : undefined)

/** A film page: iTunes gives the trailer, synopsis, rating and price; TMDB (optional) adds cast and where to watch. */
export async function getMovie(id: string): Promise<MovieDetail | null> {
  if (!/^\d+$/.test(id)) return null
  const data = await fetchJson<{ results?: ItunesMovie[] }>(`https://itunes.apple.com/lookup?id=${id}&country=us&entity=movie`, 21600)
  const movie = data?.results?.find((result) => String(result.trackId) === id)
  if (!movie) return null
  const year = movie.releaseDate?.slice(0, 4)
  const extra = await enrich(movie.trackName, year)
  const minutes = movie.trackTimeMillis ? Math.round(movie.trackTimeMillis / 60000) : 0
  return {
    id,
    title: movie.trackName,
    director: movie.artistName,
    poster: (movie.artworkUrl100 ?? '').replace(/\d+x\d+bb/, '600x900bb'),
    backdrop: extra?.backdrop,
    trailer: movie.previewUrl,
    youtube: extra?.youtube,
    description: movie.longDescription ?? movie.shortDescription,
    rating: movie.contentAdvisoryRating,
    genre: movie.primaryGenreName,
    year,
    released: movie.releaseDate ? new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(movie.releaseDate)) : undefined,
    runtime: minutes ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : undefined,
    score: extra?.score,
    buy: money(movie.trackPrice, movie.currency),
    rent: money(movie.trackRentalPrice, movie.currency),
    itunes: movie.trackViewUrl,
    cast: extra?.cast ?? [],
    watch: extra?.watch,
  }
}

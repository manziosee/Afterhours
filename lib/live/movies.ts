import { fetchJson, getRss, mergeNews } from './fetch'

export type Movie = { id: string; title: string; poster: string; release?: string; genre?: string; summary?: string; link: string; rating?: string }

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

import { getMovie } from './live/movie-detail'
import { getTrendingMovies } from './live/movies'

/** Day 1 of Poster Reveal. Each UTC day gets a new film. */
const LAUNCH = Date.UTC(2026, 11, 22)

export function gameDay(now = new Date()) {
  return Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - LAUNCH) / 86_400_000) + 1
}

function seeded(seed: number) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}

export type DailyGame = {
  day: number
  answer: { id: string; title: string; poster: string; href: string }
  hints: Array<{ label: string; value: string }>
  titles: string[]
}

/** Picks today's film from the top 100 iTunes movies and builds five progressive hints. */
export async function getDailyGame(now = new Date()): Promise<DailyGame | null> {
  const movies = await getTrendingMovies(100)
  if (movies.length < 10) return null
  const day = gameDay(now)
  const random = seeded(day * 7919 + 17)
  for (let index = 0; index < day % 13; index += 1) random()
  const pick = movies[Math.floor(random() * movies.length)]
  const detail = await getMovie(pick.id)
  const redact = (text: string) => text.replace(new RegExp(pick.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split(/[:\-–]/)[0].trim(), 'gi'), '▇▇▇')
  const synopsis = detail?.description ? redact(detail.description.split(/(?<=[.!?])\s/)[0] ?? '') : ''
  const hints = [
    { label: 'Genre', value: detail?.genre ?? pick.genre ?? '—' },
    { label: 'Year', value: detail?.year ?? pick.release?.slice(-4) ?? '—' },
    { label: 'Rated', value: detail?.rating ?? '—' },
    { label: 'Directed by', value: detail?.director ?? '—' },
    { label: 'The story', value: synopsis || '—' },
  ]
  return {
    day,
    answer: { id: pick.id, title: pick.title, poster: pick.poster.replace('400x600bb', '600x900bb'), href: pick.href ?? '' },
    hints,
    titles: [...new Set(movies.map((movie) => movie.title))].sort((a, b) => a.localeCompare(b)),
  }
}

import { fetchJson } from './fetch'
import { getAllScoreboards } from './sports'
import { LEAGUE_ORDER, type Game } from './leagues'

const NOISE = /^(Main_Page|Special:|Wikipedia:|File:|Portal:|Help:|Template:|Category:|User:|Talk:|Deaths_in_|\.|XXX|Cleopatra|Bible|Pornhub|Xvideos|List_of_.*_deaths|Search)/i

export type MonthTop = { month: string; articles: Array<{ title: string; views: number; href: string; description?: string; image?: string }> }

/** The most-read English Wikipedia articles of each month of a year — what the world was curious about. */
export async function getMonthlyMostRead(year: number, perMonth = 3): Promise<MonthTop[]> {
  const now = new Date()
  const lastMonth = year < now.getUTCFullYear() ? 12 : now.getUTCDate() > 1 ? now.getUTCMonth() + 1 : now.getUTCMonth()
  const months = Array.from({ length: Math.max(0, lastMonth) }, (_, index) => index + 1)
  const data = await Promise.all(months.map((month) => fetchJson<{ items?: Array<{ articles: Array<{ article: string; views: number }> }> }>(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/${year}/${String(month).padStart(2, '0')}/all-days`, 86400)))
  const lists = months.map((month, index) => ({
    month: new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 15))),
    articles: (data[index]?.items?.[0]?.articles ?? []).filter((article) => !NOISE.test(article.article)).slice(0, perMonth),
  })).filter((month) => month.articles.length)
  // Enrich each month's #1 with a short description and thumbnail.
  const summaries = await Promise.all(lists.map((month) => fetchJson<{ description?: string; thumbnail?: { source: string } }>(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(month.articles[0].article)}`, 86400)))
  return lists.map((month, index) => ({
    month: month.month,
    articles: month.articles.map((article, position) => ({
      title: article.article.replace(/_/g, ' '),
      views: article.views,
      href: `https://en.wikipedia.org/wiki/${encodeURIComponent(article.article)}`,
      description: position === 0 ? summaries[index]?.description : undefined,
      image: position === 0 ? summaries[index]?.thumbnail?.source : undefined,
    })),
  })).reverse()
}

/** Finished games from the last few days across the big leagues, biggest leagues first. */
export async function getRecentResults(limit = 8): Promise<Game[]> {
  const boards = await getAllScoreboards()
  return LEAGUE_ORDER.flatMap((league) => (boards[league] ?? []).filter((game) => game.state === 'post').slice(0, 2)).slice(0, limit)
}

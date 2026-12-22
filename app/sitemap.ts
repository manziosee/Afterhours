import type { MetadataRoute } from 'next'
import { getPublishedEntries } from '@/lib/stories'
import { absoluteUrl, CATEGORIES, categoryHref } from '@/lib/site'
import { LEAGUE_ORDER, leagueHref, teamHref, type LeagueKey } from '@/lib/live/leagues'
import { getLeagueTeams } from '@/lib/live/team'
import { getBoxOfficeWeekends, getTrendingMovies } from '@/lib/live/movies'
import { CHART_COUNTRIES, getTopSongs } from '@/lib/live/music'

export const revalidate = 21600

/** Pro and top-flight leagues get team pages in the sitemap; college teams are reachable through the site. */
const SITEMAP_TEAM_LEAGUES: LeagueKey[] = ['epl', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'nfl', 'nba', 'nhl', 'mlb']

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const year = now.getUTCFullYear()
  const [entries, teamLists, weekends, movies, songs] = await Promise.all([
    getPublishedEntries(),
    Promise.all(SITEMAP_TEAM_LEAGUES.map(async (league) => ({ league, teams: await getLeagueTeams(league) }))),
    getBoxOfficeWeekends(year),
    getTrendingMovies(100),
    getTopSongs(50),
  ])
  const latest = entries[0]?.data.date ? new Date(entries[0].data.date) : now
  const artists = [...new Map(songs.items.filter((song) => song.href).map((song) => [song.href!, song])).keys()]

  return [
    { url: absoluteUrl('/'), lastModified: now, changeFrequency: 'hourly', priority: 1 },
    ...CATEGORIES.map((category) => ({ url: absoluteUrl(categoryHref(category)), lastModified: now, changeFrequency: 'hourly' as const, priority: 0.9 })),
    { url: absoluteUrl('/box-office'), lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: absoluteUrl('/this-week'), lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: absoluteUrl('/play'), lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: absoluteUrl(`/year/${year}`), lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    ...Object.keys(CHART_COUNTRIES).map((country) => ({ url: absoluteUrl(`/charts/${country}`), lastModified: now, changeFrequency: 'daily' as const, priority: 0.8 })),
    ...LEAGUE_ORDER.map((league) => ({ url: absoluteUrl(leagueHref(league)), lastModified: now, changeFrequency: 'hourly' as const, priority: 0.8 })),
    ...teamLists.flatMap(({ league, teams }) => teams.map((team) => ({ url: absoluteUrl(teamHref(league, team.id, team.name)), lastModified: now, changeFrequency: 'daily' as const, priority: 0.6 }))),
    ...weekends.map((weekend) => ({ url: absoluteUrl(`/box-office/${weekend.week}`), changeFrequency: 'monthly' as const, priority: 0.5 })),
    ...movies.filter((movie) => movie.href).map((movie) => ({ url: absoluteUrl(movie.href!), lastModified: now, changeFrequency: 'weekly' as const, priority: 0.6, images: [movie.poster] })),
    ...artists.map((href) => ({ url: absoluteUrl(href), lastModified: now, changeFrequency: 'weekly' as const, priority: 0.5 })),
    ...entries.map((entry) => ({
      url: absoluteUrl(`/stories/${entry.slug}`),
      lastModified: new Date(entry.data.date ?? latest),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
      images: entry.data.image ? [entry.data.image] : undefined,
    })),
  ]
}

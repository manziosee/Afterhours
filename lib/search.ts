import { CATEGORIES, categoryHref } from './site'
import { getStorySummaries } from './stories'
import { fetchJson } from './live/fetch'
import { LEAGUE_ORDER, LEAGUES, leagueHref, teamHref, type LeagueKey } from './live/leagues'
import { movieHref } from './live/movie-detail'
import { artistHref, CHART_COUNTRIES } from './live/music'
import { getLeagueTeams } from './live/team'

export type SearchHit = { type: 'Story' | 'Team' | 'League' | 'Movie' | 'Artist' | 'Page'; title: string; subtitle?: string; href: string; image?: string }

const normalise = (text: string) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Score: whole-word prefix matches beat substring matches; shorter titles win ties. */
function score(text: string, query: string) {
  const haystack = normalise(text)
  if (haystack === query) return 100
  if (haystack.startsWith(query)) return 80
  if (haystack.split(/[^a-z0-9]+/).some((word) => word.startsWith(query))) return 60
  if (haystack.includes(query)) return 40
  return 0
}

const PAGES: SearchHit[] = [
  { type: 'Page', title: 'Weekend box office', subtitle: 'Top 10 films in US & Canada cinemas', href: '/box-office' },
  { type: 'Page', title: 'Poster Reveal — daily movie game', subtitle: 'Guess the film from a blurred poster', href: '/play' },
  { type: 'Page', title: 'This week in culture', subtitle: 'The week in film, music, sport and art', href: '/this-week' },
  { type: 'Page', title: `${new Date().getUTCFullYear()} in review`, subtitle: 'The year’s biggest films and most-read stories', href: `/year/${new Date().getUTCFullYear()}` },
  ...Object.entries(CHART_COUNTRIES).map(([code, country]) => ({ type: 'Page' as const, title: `Top songs in ${country.name}`, subtitle: 'Apple Music chart', href: `/charts/${code}`, image: `https://flagcdn.com/w80/${code}.png` })),
  ...CATEGORIES.map((category) => ({ type: 'Page' as const, title: category, subtitle: 'Section', href: categoryHref(category) })),
]

const TEAM_LEAGUES: LeagueKey[] = LEAGUE_ORDER.filter((league) => league !== 'ucl')

export async function search(raw: string): Promise<SearchHit[]> {
  const query = normalise(raw.trim())
  if (query.length < 2) return []
  const term = encodeURIComponent(raw.trim())

  const [stories, teamLists, movies, artists] = await Promise.all([
    getStorySummaries(),
    Promise.all(TEAM_LEAGUES.map(async (league) => ({ league, teams: await getLeagueTeams(league) }))),
    fetchJson<{ results?: Array<{ trackId: number; trackName: string; releaseDate?: string; primaryGenreName?: string; artworkUrl100?: string }> }>(`https://itunes.apple.com/search?term=${term}&entity=movie&limit=6&country=us`, 3600),
    fetchJson<{ results?: Array<{ artistId: number; artistName: string; primaryGenreName?: string }> }>(`https://itunes.apple.com/search?term=${term}&entity=musicArtist&limit=4&country=us`, 3600),
  ])

  const ranked: Array<SearchHit & { score: number }> = []
  for (const story of stories) {
    const value = Math.max(score(story.title, query), score(story.detail, query) / 2)
    if (value) ranked.push({ type: 'Story', title: story.title, subtitle: story.category, href: `/stories/${story.slug}`, image: story.image, score: value + 5 })
  }
  for (const league of LEAGUE_ORDER) {
    const value = Math.max(score(LEAGUES[league].label, query), score(LEAGUES[league].sport, query) / 2)
    if (value) ranked.push({ type: 'League', title: LEAGUES[league].label, subtitle: LEAGUES[league].sport, href: leagueHref(league), score: value + 10 })
  }
  for (const { league, teams } of teamLists) {
    for (const team of teams) {
      const value = Math.max(score(team.name, query), score(team.short, query), team.abbr.toLowerCase() === query ? 70 : 0)
      if (value) ranked.push({ type: 'Team', title: team.name, subtitle: LEAGUES[league].label, href: teamHref(league, team.id, team.name), image: team.logo, score: value + (league.startsWith('ncaa') || league === 'cfb' ? 0 : 4) })
    }
  }
  for (const page of PAGES) {
    const value = score(page.title, query)
    if (value) ranked.push({ ...page, score: value })
  }
  const best = ranked.sort((a, b) => b.score - a.score || a.title.length - b.title.length)
  const local = best.filter((hit) => hit.type !== 'Team').slice(0, 8)
  const teams = best.filter((hit) => hit.type === 'Team').slice(0, 8)

  const movieHits: SearchHit[] = (movies?.results ?? []).map((movie) => ({ type: 'Movie', title: movie.trackName, subtitle: [movie.primaryGenreName, movie.releaseDate?.slice(0, 4)].filter(Boolean).join(' · '), href: movieHref(String(movie.trackId), movie.trackName), image: movie.artworkUrl100 }))
  const artistHits: SearchHit[] = (artists?.results ?? []).map((artist) => ({ type: 'Artist', title: artist.artistName, subtitle: artist.primaryGenreName, href: artistHref(String(artist.artistId), artist.artistName) }))

  return [...local, ...teams, ...movieHits, ...artistHits].map((hit) => ({ type: hit.type, title: hit.title, subtitle: hit.subtitle, href: hit.href, image: hit.image }))
}

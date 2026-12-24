import { fetchJson, type NewsItem } from './fetch'
import { LEAGUES, type Game, type LeagueKey, type Team } from './leagues'

const BASE = 'https://site.api.espn.com/apis/site/v2/sports'

type Logo = { href: string }
type ScheduleCompetitor = { homeAway: 'home' | 'away'; winner?: boolean; score?: string | { displayValue?: string }; team: { id: string; displayName: string; shortDisplayName?: string; abbreviation?: string; logos?: Logo[]; logo?: string } }
type ScheduleEvent = { id: string; date: string; competitions: Array<{ competitors: ScheduleCompetitor[]; status?: { type: { state: 'pre' | 'in' | 'post'; shortDetail: string } }; venue?: { fullName?: string }; broadcasts?: Array<{ media?: { shortName?: string } }> }> }

export type TeamInfo = {
  id: string
  league: LeagueKey
  name: string
  short: string
  abbr: string
  location?: string
  nickname?: string
  color?: string
  altColor?: string
  logo?: string
  standing?: string
  record?: string
  venue?: string
}

export type TeamPage = { team: TeamInfo; results: Game[]; fixtures: Game[]; news: NewsItem[] }

function toTeam(competitor?: ScheduleCompetitor): Team {
  const score = typeof competitor?.score === 'object' ? competitor.score?.displayValue : competitor?.score
  return {
    id: competitor?.team.id,
    name: competitor?.team.displayName ?? 'TBD',
    short: competitor?.team.shortDisplayName ?? competitor?.team.displayName ?? 'TBD',
    abbr: competitor?.team.abbreviation ?? '',
    logo: competitor?.team.logos?.[0]?.href ?? competitor?.team.logo,
    score,
    winner: competitor?.winner,
  }
}

function toGames(league: LeagueKey, events: ScheduleEvent[] = []): Game[] {
  return events.map((event) => {
    const competition = event.competitions[0]
    return {
      id: event.id,
      league,
      date: event.date,
      state: competition?.status?.type.state ?? 'pre',
      status: competition?.status?.type.shortDetail ?? '',
      home: toTeam(competition?.competitors.find((c) => c.homeAway === 'home')),
      away: toTeam(competition?.competitors.find((c) => c.homeAway === 'away')),
      venue: competition?.venue?.fullName,
      broadcast: competition?.broadcasts?.map((b) => b.media?.shortName).filter(Boolean).join(', ') || undefined,
    }
  })
}

/** Every team in a league — used for league pages, search and the sitemap. */
export async function getLeagueTeams(league: LeagueKey): Promise<Array<{ id: string; name: string; short: string; abbr: string; logo?: string; color?: string }>> {
  const data = await fetchJson<{ sports?: Array<{ leagues?: Array<{ teams?: Array<{ team: { id: string; displayName: string; shortDisplayName?: string; abbreviation?: string; color?: string; logos?: Logo[] } }> }> }> }>(`${BASE}/${LEAGUES[league].path}/teams?limit=400`, 86400)
  return (data?.sports?.[0]?.leagues?.[0]?.teams ?? [])
    .map(({ team }) => ({ id: team.id, name: team.displayName, short: team.shortDisplayName ?? team.displayName, abbr: team.abbreviation ?? '', logo: team.logos?.[0]?.href, color: team.color }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function getTeamPage(league: LeagueKey, id: string): Promise<TeamPage | null> {
  if (!/^\d+$/.test(id)) return null
  const path = LEAGUES[league].path
  const isSoccer = path.startsWith('soccer')
  type TeamResponse = { team?: { id: string; displayName: string; shortDisplayName?: string; abbreviation?: string; location?: string; nickname?: string; color?: string; alternateColor?: string; logos?: Logo[]; standingSummary?: string; record?: { items?: Array<{ summary?: string }> }; franchise?: { venue?: { fullName?: string } } } }
  const [info, schedule, fixtures, news] = await Promise.all([
    fetchJson<TeamResponse>(`${BASE}/${path}/teams/${id}`, 3600),
    fetchJson<{ events?: ScheduleEvent[] }>(`${BASE}/${path}/teams/${id}/schedule`, 120),
    isSoccer ? fetchJson<{ events?: ScheduleEvent[] }>(`${BASE}/${path}/teams/${id}/schedule?fixture=true`, 120) : Promise.resolve(null),
    fetchJson<{ articles?: Array<{ headline: string; description?: string; published: string; links?: { web?: { href?: string } }; images?: Array<{ url: string }> }> }>(`${BASE}/${path}/news?team=${id}&limit=12`, 900),
  ])
  const team = info?.team
  if (!team) return null

  const all = [...toGames(league, schedule?.events), ...toGames(league, fixtures?.events ?? [])]
  const seen = new Set<string>()
  const games = all.filter((game) => !seen.has(game.id) && seen.add(game.id))
  const results = games.filter((game) => game.state === 'post').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
  const upcoming = games.filter((game) => game.state !== 'post').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8)

  return {
    team: {
      id: team.id,
      league,
      name: team.displayName,
      short: team.shortDisplayName ?? team.displayName,
      abbr: team.abbreviation ?? '',
      location: team.location,
      nickname: team.nickname,
      color: team.color,
      altColor: team.alternateColor,
      logo: team.logos?.[0]?.href,
      standing: team.standingSummary,
      record: team.record?.items?.[0]?.summary,
      venue: team.franchise?.venue?.fullName,
    },
    results,
    fixtures: upcoming,
    news: (news?.articles ?? []).filter((article) => article.links?.web?.href).slice(0, 6).map((article) => ({
      title: article.headline,
      link: article.links!.web!.href!,
      date: article.published,
      image: article.images?.[0]?.url,
      summary: article.description,
      source: 'ESPN',
    })),
  }
}

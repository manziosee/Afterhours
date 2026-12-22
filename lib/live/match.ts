import { fetchJson, type NewsItem } from './fetch'
import { LEAGUES, type LeagueKey } from './leagues'

const BASE = 'https://site.api.espn.com/apis/site/v2/sports'

type Logo = { href: string }
type EspnTeam = { id: string; displayName: string; shortDisplayName?: string; abbreviation?: string; color?: string; logos?: Logo[]; logo?: string }
type HeaderCompetitor = { homeAway: 'home' | 'away'; winner?: boolean; score?: string; team: EspnTeam; record?: Array<{ summary?: string; displayValue?: string }>; linescores?: Array<{ displayValue: string }> }
type Athlete = { displayName: string; shortName?: string; headshot?: { href: string } }

type Summary = {
  header?: { competitions?: Array<{ date: string; status: { type: { state: 'pre' | 'in' | 'post'; detail: string; shortDetail: string } }; competitors: HeaderCompetitor[] }> }
  gameInfo?: { venue?: { fullName?: string; address?: { city?: string; country?: string; state?: string } }; attendance?: number }
  keyEvents?: Array<{ type?: { type?: string; text?: string }; text?: string; shortText?: string; clock?: { displayValue?: string }; scoringPlay?: boolean; team?: { id: string } }>
  scoringPlays?: Array<{ text?: string; clock?: { displayValue?: string }; period?: { number?: number }; team?: { id: string } }>
  boxscore?: { teams?: Array<{ team: EspnTeam; statistics?: Array<{ label: string; displayValue: string; name?: string }> }> }
  rosters?: Array<{ homeAway: 'home' | 'away'; formation?: string; team: EspnTeam; roster?: Array<{ starter?: boolean; jersey?: string; athlete: Athlete; position?: { abbreviation?: string } }> }>
  leaders?: Array<{ team: EspnTeam; leaders?: Array<{ displayName?: string; name?: string; leaders?: Array<{ displayValue: string; athlete: Athlete }> }> }>
  article?: { headline?: string; description?: string; story?: string }
  news?: { articles?: Array<{ headline: string; description?: string; published?: string; links?: { web?: { href?: string } }; images?: Array<{ url: string }> }> }
}

export type MatchSide = { id: string; name: string; short: string; abbr: string; logo?: string; color?: string; score?: string; record?: string; winner?: boolean; linescores: string[] }
export type MatchEvent = { clock: string; kind: 'goal' | 'yellow' | 'red' | 'sub' | 'score' | 'other'; text: string; side?: 'home' | 'away' }
export type MatchDetail = {
  id: string
  league: LeagueKey
  date: string
  state: 'pre' | 'in' | 'post'
  status: string
  venue?: string
  city?: string
  attendance?: number
  home: MatchSide
  away: MatchSide
  events: MatchEvent[]
  stats: Array<{ label: string; home: string; away: string }>
  lineups: Array<{ side: 'home' | 'away'; team: string; formation?: string; starters: Array<{ jersey?: string; name: string; position?: string }>; bench: Array<{ jersey?: string; name: string; position?: string }> }>
  leaders: Array<{ category: string; home?: { name: string; value: string; headshot?: string }; away?: { name: string; value: string; headshot?: string } }>
  recap?: { headline: string; description?: string }
  news: NewsItem[]
}

const KEY_STATS = /^(possession|shots|on goal|corner kicks|fouls|yellow cards|red cards|saves|offsides|passes|pass completion %|fg|field goal %|3pt|three point %|ft|rebounds|assists|steals|blocks|turnovers|points in paint|fast break points|total yards|passing|rushing|turnovers|1st downs|3rd down efficiency|possession|shots on goal|power play goals|hits|faceoffs won|blocked shots|takeaways|giveaways|hits|errors|runs)$/i

function side(competitor: HeaderCompetitor | undefined): MatchSide {
  const team = competitor?.team
  return {
    id: team?.id ?? '',
    name: team?.displayName ?? 'TBD',
    short: team?.shortDisplayName ?? team?.displayName ?? 'TBD',
    abbr: team?.abbreviation ?? '',
    logo: team?.logos?.[0]?.href ?? team?.logo,
    color: team?.color,
    score: competitor?.score,
    record: competitor?.record?.[0]?.summary ?? competitor?.record?.[0]?.displayValue,
    winner: competitor?.winner,
    linescores: (competitor?.linescores ?? []).map((line) => line.displayValue),
  }
}

function eventKind(type = ''): MatchEvent['kind'] {
  if (type.startsWith('goal') || type === 'penalty---scored' || type === 'own-goal') return 'goal'
  if (type === 'yellow-card') return 'yellow'
  if (type === 'red-card') return 'red'
  if (type === 'substitution') return 'sub'
  return 'other'
}

/** Full match centre: score, timeline, team stats, lineups and top performers. Works across ESPN sports. */
export async function getMatch(league: LeagueKey, id: string): Promise<MatchDetail | null> {
  if (!/^\d+$/.test(id)) return null
  const data = await fetchJson<Summary>(`${BASE}/${LEAGUES[league].path}/summary?event=${id}`, 60)
  const competition = data?.header?.competitions?.[0]
  if (!data || !competition) return null
  const home = side(competition.competitors.find((c) => c.homeAway === 'home'))
  const away = side(competition.competitors.find((c) => c.homeAway === 'away'))
  const sideOf = (teamId?: string) => (teamId === home.id ? 'home' : teamId === away.id ? 'away' : undefined)

  const keyEvents = (data.keyEvents ?? [])
    .map((event): MatchEvent => ({ clock: event.clock?.displayValue ?? '', kind: eventKind(event.type?.type), text: event.text ?? event.shortText ?? '', side: sideOf(event.team?.id) }))
    .filter((event) => event.kind !== 'other' && event.text)
  const scoring = (data.scoringPlays ?? [])
    .map((play): MatchEvent => ({ clock: [play.period?.number ? `Q${play.period.number}` : '', play.clock?.displayValue].filter(Boolean).join(' '), kind: 'score', text: play.text ?? '', side: sideOf(play.team?.id) }))
    .filter((event) => event.text)

  const [homeBox, awayBox] = ['home', 'away'].map((which) => data.boxscore?.teams?.find((team) => team.team.id === (which === 'home' ? home.id : away.id)))
  const stats = (homeBox?.statistics ?? [])
    .filter((stat) => KEY_STATS.test(stat.label))
    .map((stat) => ({ label: stat.label, home: stat.displayValue, away: awayBox?.statistics?.find((other) => other.label === stat.label)?.displayValue ?? '–' }))
    .filter((stat, index, all) => all.findIndex((other) => other.label.toLowerCase() === stat.label.toLowerCase()) === index)
    .slice(0, 12)

  const lineups = (data.rosters ?? []).filter((roster) => roster.roster?.length).map((roster) => {
    const players = (roster.roster ?? []).map((player) => ({ jersey: player.jersey, name: player.athlete.displayName, position: player.position?.abbreviation, starter: player.starter }))
    return {
      side: roster.homeAway,
      team: roster.team.displayName,
      formation: roster.formation,
      starters: players.filter((player) => player.starter),
      bench: players.filter((player) => !player.starter),
    }
  }).sort((a) => (a.side === 'home' ? -1 : 1))

  const leaderFor = (teamId: string, category: string) => {
    const group = data.leaders?.find((entry) => entry.team.id === teamId)?.leaders?.find((leader) => (leader.displayName ?? leader.name) === category)
    const top = group?.leaders?.[0]
    return top ? { name: top.athlete.displayName, value: top.displayValue, headshot: top.athlete.headshot?.href } : undefined
  }
  const categories = [...new Set((data.leaders ?? []).flatMap((entry) => (entry.leaders ?? []).map((leader) => leader.displayName ?? leader.name ?? '')))].filter(Boolean).slice(0, 4)
  const leaders = categories.map((category) => ({ category, home: leaderFor(home.id, category), away: leaderFor(away.id, category) })).filter((row) => row.home || row.away)

  const news = (data.news?.articles ?? []).filter((article) => article.links?.web?.href).slice(0, 4).map((article) => ({
    title: article.headline,
    link: article.links!.web!.href!,
    date: article.published ?? '',
    image: article.images?.[0]?.url,
    summary: article.description,
    source: 'ESPN',
  }))

  return {
    id,
    league,
    date: competition.date,
    state: competition.status.type.state,
    status: competition.status.type.detail,
    venue: data.gameInfo?.venue?.fullName,
    city: [data.gameInfo?.venue?.address?.city, data.gameInfo?.venue?.address?.state ?? data.gameInfo?.venue?.address?.country].filter(Boolean).join(', ') || undefined,
    attendance: data.gameInfo?.attendance || undefined,
    home,
    away,
    events: keyEvents.length ? keyEvents : scoring,
    stats,
    lineups,
    leaders,
    recap: data.article?.headline ? { headline: data.article.headline, description: data.article.description } : undefined,
    news,
  }
}

import { recordFeed } from '@/lib/server/news-log'
import { fetchJson, mergeNews, type NewsItem } from './fetch'

import { LEAGUE_ORDER, LEAGUES, type Game, type LeagueKey, type Team } from './leagues'

export { LEAGUE_ORDER, LEAGUES, type Game, type LeagueKey, type Team }

type EspnCompetitor = { homeAway: 'home' | 'away'; winner?: boolean; score?: string; records?: Array<{ summary: string }>; team: { id?: string; displayName: string; shortDisplayName: string; abbreviation: string; logo?: string } }
type EspnEvent = {
  id: string
  date: string
  status: { type: { state: 'pre' | 'in' | 'post'; shortDetail: string; detail: string } }
  competitions: Array<{ competitors: EspnCompetitor[]; venue?: { fullName?: string }; broadcasts?: Array<{ names: string[] }> }>
  links?: Array<{ href: string }>
}

const BASE = 'https://site.api.espn.com/apis/site/v2/sports'

function ymd(date: Date) {
  return date.toISOString().slice(0, 10).replace(/-/g, '')
}

function toTeam(competitor?: EspnCompetitor): Team {
  return {
    id: competitor?.team.id,
    name: competitor?.team.displayName ?? 'TBD',
    short: competitor?.team.shortDisplayName ?? 'TBD',
    abbr: competitor?.team.abbreviation ?? '',
    logo: competitor?.team.logo,
    score: competitor?.score,
    record: competitor?.records?.[0]?.summary,
    winner: competitor?.winner,
  }
}

export async function getScoreboard(league: LeagueKey, now = new Date()): Promise<Game[]> {
  const config = LEAGUES[league]
  const base = `${BASE}/${config.path}/scoreboard`
  // ESPN only accepts single days (US calendar), so fetch each day in parallel. Yesterday, today and tomorrow refresh
  // every minute (a US evening game is "yesterday" in UTC while it is still being played); other days slowly.
  const requests = config.daysBack || config.daysAhead
    ? Array.from({ length: config.daysBack + config.daysAhead + 1 }, (_, index) => {
        const offset = index - config.daysBack
        return fetchJson<{ events?: EspnEvent[] }>(`${base}?dates=${ymd(new Date(now.getTime() + offset * 86_400_000))}`, Math.abs(offset) <= 1 ? 60 : 900)
      })
    : [fetchJson<{ events?: EspnEvent[] }>(base, 60)]
  const seen = new Set<string>()
  const events = (await Promise.all(requests)).flatMap((data) => data?.events ?? []).filter((event) => !seen.has(event.id) && seen.add(event.id))
  const games = events.map((event): Game => {
    const competition = event.competitions[0]
    return {
      id: event.id,
      league,
      date: event.date,
      state: event.status.type.state,
      status: event.status.type.shortDetail,
      home: toTeam(competition?.competitors.find((c) => c.homeAway === 'home')),
      away: toTeam(competition?.competitors.find((c) => c.homeAway === 'away')),
      venue: competition?.venue?.fullName,
      broadcast: competition?.broadcasts?.[0]?.names?.join(', '),
      link: event.links?.[0]?.href,
    }
  })
  // Live first, then upcoming (soonest first), then most recent results.
  const rank = { in: 0, pre: 1, post: 2 }
  return games.sort((a, b) => rank[a.state] - rank[b.state] || (a.state === 'post' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)))
}

export async function getAllScoreboards() {
  const entries = await Promise.all(LEAGUE_ORDER.map(async (key) => [key, await getScoreboard(key)] as const))
  return Object.fromEntries(entries) as Record<LeagueKey, Game[]>
}

export type StandingRow = { rank: number; team: string; abbr: string; logo?: string; played: string; diff: string; points: string; record: string }

export async function getPremierLeagueTable(): Promise<{ season: string; rows: StandingRow[] }> {
  type Stat = { name: string; displayValue: string }
  type Entry = { team: { displayName: string; abbreviation: string; logos?: Array<{ href: string }> }; stats: Stat[] }
  const data = await fetchJson<{ children?: Array<{ name: string; standings: { seasonDisplayName: string; entries: Entry[] } }> }>('https://site.api.espn.com/apis/v2/sports/soccer/eng.1/standings', 900)
  const table = data?.children?.[0]
  if (!table) return { season: '', rows: [] }
  const stat = (entry: Entry, name: string) => entry.stats.find((s) => s.name === name)?.displayValue ?? ''
  const rows = table.standings.entries.map((entry) => ({
    rank: Number(stat(entry, 'rank')) || 0,
    team: entry.team.displayName,
    abbr: entry.team.abbreviation,
    logo: entry.team.logos?.[0]?.href,
    played: stat(entry, 'gamesPlayed'),
    diff: stat(entry, 'pointDifferential'),
    points: stat(entry, 'points'),
    record: stat(entry, 'overall'),
  })).sort((a, b) => a.rank - b.rank)
  return { season: table.standings.seasonDisplayName, rows }
}

type EspnArticle = { headline: string; description?: string; published: string; links?: { web?: { href?: string } }; images?: Array<{ url: string }> }

export async function getEspnNews(path: string, source: string): Promise<NewsItem[]> {
  const url = `${BASE}/${path}/news?limit=25`
  const started = Date.now()
  const data = await fetchJson<{ articles?: EspnArticle[] }>(url, 600)
  const items = (data?.articles ?? [])
    .filter((article) => article.links?.web?.href)
    .map((article) => ({
      title: article.headline,
      link: article.links!.web!.href!,
      date: article.published,
      image: article.images?.[0]?.url,
      summary: article.description,
      source,
    }))
  recordFeed({ url, source, ok: Boolean(data), bytes: data ? JSON.stringify(data).length : 0, durationMs: Date.now() - started, items })
  return items
}

const MARKET_WORDS = /\b(transfer|trade[sd]?|trading|sign(s|ed|ing)?|deal|contract|extension|loan|bid|fee|target|swap|free agen\w*|waive[sd]?|acquire[sd]?|release[sd]?|move to|joins?|linked)\b/i

/** Headlines from football, NBA, NFL and NHL, plus a filtered "market" list of transfers & trades. */
export async function getSportNews() {
  const lists = await Promise.all([
    getEspnNews('soccer/eng.1', 'ESPN FC'),
    getEspnNews('soccer/esp.1', 'ESPN FC'),
    getEspnNews('basketball/nba', 'ESPN NBA'),
    getEspnNews('football/nfl', 'ESPN NFL'),
    getEspnNews('hockey/nhl', 'ESPN NHL'),
  ])
  const all = mergeNews(lists, 60)
  const market = all.filter((item) => MARKET_WORDS.test(`${item.title} ${item.summary ?? ''}`)).slice(0, 8)
  const headlines = all.filter((item) => !market.includes(item)).slice(0, 9)
  return { headlines, market }
}

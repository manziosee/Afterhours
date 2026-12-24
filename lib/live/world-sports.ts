import { fetchJson, getRss, type NewsItem } from './fetch'
import { isStale, nextEvent, todayNews, type NextEvent } from './fresh'

const ESPN = 'https://site.api.espn.com/apis/site/v2/sports'
type State = 'pre' | 'in' | 'post'

export type GolfPlayer = { position: number; name: string; flag?: string; score: string }
export type GolfEvent = { stale: boolean; next?: NextEvent; today: NewsItem[]; tour: string; name: string; state: State; date: string; detail?: string; leaders: GolfPlayer[]; link?: string }
export type Side = { name: string; logo?: string; score?: string; winner?: boolean }
export type WorldMatch = { league: string; home: Side; away: Side; state: State; status: string; date: string; link?: string }
export type WorldSport = { key: string; sport: string; emoji: string; matches: WorldMatch[]; news: NewsItem[] }

/** Latest headlines for any topic, from Google News. Titles end in " - Publisher". */
/** `collect: false` for visitor searches, so their queries are not stored as collected headlines. */
export async function getGoogleNews(query: string, limit = 8, revalidate = 900, collect = true): Promise<NewsItem[]> {
  const items = await getRss(`https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`, 'Google News', limit, revalidate, collect)
  return items.map((item) => {
    const split = item.title.lastIndexOf(' - ')
    return split > 0 ? { ...item, title: item.title.slice(0, split), source: item.title.slice(split + 3), summary: undefined } : { ...item, summary: undefined }
  })
}

type GolfCompetitor = { order?: number; score?: string | { displayValue?: string }; athlete?: { displayName?: string; flag?: { href?: string } } }
type GolfData = { events?: Array<{ name: string; date: string; status?: { type?: { state?: State; detail?: string } }; competitions?: Array<{ competitors?: GolfCompetitor[] }>; links?: Array<{ href: string }> }> }

/** PGA Tour, LPGA and DP World Tour: the current or latest tournament's leaderboard. */
export async function getGolf(): Promise<GolfEvent[]> {
  const tours = [['pga', 'PGA TOUR'], ['lpga', 'LPGA'], ['eur', 'DP WORLD TOUR']] as const
  const events = await Promise.all(tours.map(async ([path, tour]): Promise<GolfEvent | null> => {
    const [data, today] = await Promise.all([fetchJson<GolfData>(`${ESPN}/golf/${path}/scoreboard`, 300), todayNews(path === 'pga' ? 'PGA Tour golf' : path === 'lpga' ? 'LPGA golf' : '"DP World Tour" golf')])
    const event = data?.events?.[0]
    if (!event) return null
    const state = event.status?.type?.state ?? 'pre'
    // A tournament runs four days, so it is "old news" two days after the final round.
    const stale = isStale(state, new Date(Date.parse(event.date) + 4 * 86_400_000).toISOString())
    const leaders = [...(event.competitions?.[0]?.competitors ?? [])]
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .slice(0, 6)
      .map((player, index) => ({ position: player.order ?? index + 1, name: player.athlete?.displayName ?? '', flag: player.athlete?.flag?.href, score: typeof player.score === 'object' ? player.score?.displayValue ?? '' : player.score ?? '' }))
      .filter((player) => player.name)
    return { tour, name: event.name, state, date: event.date, detail: event.status?.type?.detail, leaders, link: event.links?.[0]?.href, stale, next: stale ? await nextEvent(`golf/${path}`) : undefined, today }
  }))
  return events.filter((event): event is GolfEvent => event !== null)
}

type PanelCompetitor = { homeAway?: string; winner?: boolean; score?: string; team?: { displayName?: string; logo?: string } }
type PanelEvent = { name: string; date: string; status?: { summary?: string; type?: { state?: State; shortDetail?: string; description?: string } }; competitions?: Array<{ status?: { summary?: string }; competitors?: PanelCompetitor[] }>; links?: Array<{ href: string }> }
type Panel = { scores?: Array<{ leagues?: Array<{ name?: string; shortName?: string }>; events?: PanelEvent[] }> }

const rank = (state: State) => (state === 'in' ? 0 : state === 'post' ? 1 : 2)

/** ESPN's world "score panel": every cricket or rugby match today, live ones first. */
async function getScorePanel(sport: 'cricket' | 'rugby', limit: number): Promise<WorldMatch[]> {
  const data = await fetchJson<Panel>(`${ESPN}/${sport}/scorepanel`, 120)
  const matches = (data?.scores ?? []).flatMap((group) => (group.events ?? []).map((event): WorldMatch => {
    const competition = event.competitions?.[0]
    const side = (competitor?: PanelCompetitor): Side => ({ name: competitor?.team?.displayName ?? 'TBA', logo: competitor?.team?.logo || undefined, score: competitor?.score || undefined, winner: competitor?.winner })
    const home = competition?.competitors?.find((team) => team.homeAway === 'home') ?? competition?.competitors?.[0]
    const away = competition?.competitors?.find((team) => team !== home)
    const state = event.status?.type?.state ?? 'pre'
    return {
      league: group.leagues?.[0]?.shortName ?? group.leagues?.[0]?.name ?? '',
      home: side(home),
      away: side(away),
      state,
      status: competition?.status?.summary || event.status?.summary || event.status?.type?.shortDetail || event.status?.type?.description || '',
      date: event.date,
      link: event.links?.[0]?.href,
    }
  }))
  return matches.sort((a, b) => rank(a.state) - rank(b.state)).slice(0, limit)
}

type DbEvent = { strLeague?: string; strHomeTeam?: string; strAwayTeam?: string; intHomeScore?: string | null; intAwayScore?: string | null; strStatus?: string | null; strTimestamp?: string; dateEvent?: string; strTime?: string; strHomeTeamBadge?: string; strAwayTeamBadge?: string; idEvent?: string }

/** TheSportsDB's free daily fixtures for sports ESPN doesn't cover internationally. */
async function getSportsDb(sport: string, limit: number, now = new Date()): Promise<WorldMatch[]> {
  const days = [0, -1, 1].map((offset) => new Date(now.getTime() + offset * 86_400_000).toISOString().slice(0, 10))
  const lists = await Promise.all(days.map((day) => fetchJson<{ events?: DbEvent[] | null }>(`https://www.thesportsdb.com/api/v1/json/123/eventsday.php?d=${day}&s=${encodeURIComponent(sport)}`, 900)))
  return lists.flatMap((data) => data?.events ?? []).map((event): WorldMatch => {
    const finished = event.intHomeScore != null && event.intHomeScore !== '' && /FT|Finished|AET|AP|Match Finished/i.test(event.strStatus ?? 'FT')
    const live = !finished && event.intHomeScore != null && event.intHomeScore !== '' && !/NS|Not Started/i.test(event.strStatus ?? '')
    const home = Number(event.intHomeScore), away = Number(event.intAwayScore)
    return {
      league: event.strLeague ?? '',
      home: { name: event.strHomeTeam ?? 'TBA', logo: event.strHomeTeamBadge ? `${event.strHomeTeamBadge}/tiny` : undefined, score: event.intHomeScore ?? undefined, winner: finished && home > away },
      away: { name: event.strAwayTeam ?? 'TBA', logo: event.strAwayTeamBadge ? `${event.strAwayTeamBadge}/tiny` : undefined, score: event.intAwayScore ?? undefined, winner: finished && away > home },
      state: finished ? 'post' : live ? 'in' : 'pre',
      status: finished ? 'Final' : live ? event.strStatus ?? 'Live' : '',
      date: event.strTimestamp ? `${event.strTimestamp.replace(/\+.*$/, '')}Z` : `${event.dateEvent}T${event.strTime ?? '00:00:00'}Z`,
    }
  }).sort((a, b) => rank(a.state) - rank(b.state) || b.date.localeCompare(a.date)).slice(0, limit)
}

type EspnBoard = { events?: Array<{ date: string; status?: { type?: { state?: State; shortDetail?: string } }; competitions?: Array<{ competitors?: Array<{ homeAway?: string; winner?: boolean; score?: string; team?: { displayName?: string; logo?: string } }> }>; links?: Array<{ href: string }> }> }

/** A college scoreboard from ESPN, only if its games are from the last week. */
async function getEspnBoard(path: string, league: string, limit: number): Promise<WorldMatch[]> {
  const data = await fetchJson<EspnBoard>(`${ESPN}/${path}/scoreboard`, 120)
  const weekAgo = Date.now() - 7 * 86_400_000
  return (data?.events ?? []).filter((event) => new Date(event.date).getTime() > weekAgo).slice(0, limit).map((event) => {
    const teams = event.competitions?.[0]?.competitors ?? []
    const side = (team?: (typeof teams)[number]): Side => ({ name: team?.team?.displayName ?? 'TBA', logo: team?.team?.logo, score: team?.score, winner: team?.winner })
    return { league, home: side(teams.find((team) => team.homeAway === 'home')), away: side(teams.find((team) => team.homeAway === 'away')), state: event.status?.type?.state ?? 'pre', status: event.status?.type?.shortDetail ?? '', date: event.date, link: event.links?.[0]?.href }
  })
}

/** Cricket, rugby, volleyball, field hockey and table tennis — scores where there are games, headlines always. */
/** ESPN sometimes lists a logo it doesn't have (404). Check each once a day and drop the missing ones. */
async function logoExists(url: string) {
  try {
    const response = await fetch(url, { method: 'HEAD', next: { revalidate: 86_400 }, signal: AbortSignal.timeout(4000) })
    return response.ok
  } catch {
    return false
  }
}
async function withRealLogos(matches: WorldMatch[]) {
  const urls = [...new Set(matches.flatMap((match) => [match.home.logo, match.away.logo]).filter((url): url is string => Boolean(url)))]
  const ok = new Map(await Promise.all(urls.map(async (url) => [url, await logoExists(url)] as const)))
  const clean = (side: Side): Side => (side.logo && !ok.get(side.logo) ? { ...side, logo: undefined } : side)
  return matches.map((match) => ({ ...match, home: clean(match.home), away: clean(match.away) }))
}

export async function getWorldSports(): Promise<WorldSport[]> {
  const [cricket, rugby, volleyball, collegeVolleyball, hockey, collegeHockey, tableTennis, cricketNews, rugbyNews, volleyballNews, hockeyNews, tableTennisNews, dartsNews, boxingNews] = await Promise.all([
    getScorePanel('cricket', 6).then(withRealLogos),
    getScorePanel('rugby', 6).then(withRealLogos),
    getSportsDb('Volleyball', 6),
    getEspnBoard('volleyball/womens-college-volleyball', 'NCAA Women', 3).then(withRealLogos),
    getSportsDb('Field Hockey', 6),
    getEspnBoard('field-hockey/womens-college-field-hockey', 'NCAA Women', 3).then(withRealLogos),
    getSportsDb('Table Tennis', 6),
    todayNews('cricket international', 4),
    todayNews('rugby union OR "rugby league"', 4),
    todayNews('volleyball league OR "volleyball nations" OR FIVB', 4),
    todayNews('"field hockey" OR FIH OR "Hockey India League"', 4),
    todayNews('"table tennis" OR WTT OR ITTF', 4),
    todayNews('darts PDC OR "World Darts Championship"', 4),
    todayNews('boxing fight OR "world title" boxing', 4),
  ])
  return [
    { key: 'cricket', sport: 'Cricket', emoji: '🏏', matches: cricket, news: cricketNews },
    { key: 'rugby', sport: 'Rugby', emoji: '🏉', matches: rugby, news: rugbyNews },
    { key: 'volleyball', sport: 'Volleyball', emoji: '🏐', matches: [...volleyball, ...collegeVolleyball].slice(0, 6), news: volleyballNews },
    { key: 'field-hockey', sport: 'Field hockey', emoji: '🏑', matches: [...hockey, ...collegeHockey].slice(0, 6), news: hockeyNews },
    { key: 'table-tennis', sport: 'Table tennis', emoji: '🏓', matches: tableTennis, news: tableTennisNews },
    { key: 'darts', sport: 'Darts', emoji: '🎯', matches: [], news: dartsNews },
    { key: 'boxing', sport: 'Boxing', emoji: '🥊', matches: [], news: boxingNews },
  ].filter((sport) => sport.matches.length || sport.news.length)
}

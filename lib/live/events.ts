import { fetchJson, type NewsItem } from './fetch'
import { isStale, nextEvent, todayNews, type NextEvent } from './fresh'

const BASE = 'https://site.api.espn.com/apis/site/v2/sports'

type Athlete = { id?: string; displayName: string; shortName?: string; flag?: { href?: string; alt?: string }; headshot?: { href?: string } }
type Competitor = { id?: string; order?: number; winner?: boolean; athlete?: Athlete; team?: { displayName?: string }; records?: Array<{ summary?: string }>; score?: string }
type Competition = { date: string; type?: { abbreviation?: string; text?: string }; status?: { type: { state: 'pre' | 'in' | 'post'; shortDetail?: string; detail?: string } }; competitors?: Competitor[]; notes?: Array<{ text?: string }>; venue?: { fullName?: string } }
type EspnEvent = { id: string; name: string; shortName?: string; date: string; endDate?: string; status?: { type: { state: 'pre' | 'in' | 'post'; detail?: string } }; circuit?: { fullName?: string; address?: { city?: string; country?: string } }; venue?: { fullName?: string }; competitions?: Competition[]; groupings?: Array<{ grouping?: { displayName?: string }; competitions?: Competition[] }>; links?: Array<{ href: string }> }

export type Racer = { position: number; name: string; team?: string; flag?: string }
/** Every card carries today's headlines; `stale` means the last event ended days ago and `next` is what comes after it. */
export type Freshness = { stale: boolean; next?: NextEvent; today: NewsItem[] }
export type RaceWeekend = Freshness & { name: string; circuit?: string; place?: string; state: 'pre' | 'in' | 'post'; date: string; sessions: Array<{ name: string; date: string; state: string }>; results: Racer[]; link?: string }
export type Fighter = { name: string; record?: string; flag?: string; headshot?: string; winner?: boolean }
export type Fight = { division: string; red: Fighter; blue: Fighter; state: string; result?: string }
export type FightCard = Freshness & { name: string; date: string; venue?: string; state: 'pre' | 'in' | 'post'; fights: Fight[]; link?: string }
export type TennisEvent = Freshness & { tour: string; name: string; venue?: string; date: string; endDate?: string; state: 'pre' | 'in' | 'post'; results: string[]; link?: string }

/** Formula 1: the latest (or next) Grand Prix with its sessions and race result. */
export async function getFormulaOne(): Promise<RaceWeekend | null> {
  const [data, today] = await Promise.all([fetchJson<{ events?: EspnEvent[] }>(`${BASE}/racing/f1/scoreboard`, 900), todayNews('"Formula 1" OR F1 Grand Prix')])
  const event = data?.events?.[0]
  if (!event) return null
  const state = event.status?.type.state ?? 'pre'
  const date = event.competitions?.at(-1)?.date ?? event.date
  const stale = isStale(state, date)
  const sessions = (event.competitions ?? []).map((session) => ({ name: session.type?.abbreviation ?? session.type?.text ?? 'Session', date: session.date, state: session.status?.type.state ?? 'pre' }))
  const race = [...(event.competitions ?? [])].reverse().find((session) => session.status?.type.state === 'post' && session.competitors?.length)
  return {
    name: event.name,
    circuit: event.circuit?.fullName,
    place: [event.circuit?.address?.city, event.circuit?.address?.country].filter(Boolean).join(', ') || undefined,
    state,
    date,
    sessions,
    stale,
    next: stale ? await nextEvent('racing/f1', true) : undefined,
    today,
    results: [...(race?.competitors ?? [])].sort((a, b) => (a.order ?? 99) - (b.order ?? 99)).slice(0, 10).map((driver, index) => ({
      position: driver.order ?? index + 1,
      name: driver.athlete?.displayName ?? '',
      team: driver.team?.displayName,
      flag: driver.athlete?.flag?.href,
    })),
    link: event.links?.[0]?.href,
  }
}

/** UFC: the latest or next fight card, main event first. */
export async function getUfcCard(): Promise<FightCard | null> {
  const [data, today] = await Promise.all([fetchJson<{ events?: EspnEvent[] }>(`${BASE}/mma/ufc/scoreboard`, 900), todayNews('UFC fight')])
  const event = data?.events?.[0]
  if (!event) return null
  const fighter = (competitor?: Competitor): Fighter => ({
    name: competitor?.athlete?.displayName ?? 'TBA',
    record: competitor?.records?.[0]?.summary,
    flag: competitor?.athlete?.flag?.href,
    // The scoreboard omits photos, but ESPN serves every fighter's headshot at a fixed URL.
    headshot: competitor?.athlete?.headshot?.href ?? ((competitor?.id ?? competitor?.athlete?.id) ? `https://a.espncdn.com/combiner/i?img=/i/headshots/mma/players/full/${competitor?.id ?? competitor?.athlete?.id}.png&w=200&h=146` : undefined),
    winner: competitor?.winner,
  })
  const fights = [...(event.competitions ?? [])].reverse().map((bout) => ({
    division: bout.type?.abbreviation ?? bout.type?.text ?? '',
    red: fighter(bout.competitors?.[0]),
    blue: fighter(bout.competitors?.[1]),
    state: bout.status?.type.state ?? 'pre',
    result: bout.status?.type.state === 'post' ? bout.status.type.detail : undefined,
  }))
  return {
    name: event.name,
    date: event.date,
    venue: event.venue?.fullName ?? event.competitions?.[0]?.venue?.fullName,
    state: event.status?.type.state ?? 'pre',
    stale: isStale(event.status?.type.state ?? 'pre', event.date),
    today,
    fights,
    link: event.links?.[0]?.href,
  }
}

/** ATP and WTA: the current or most recent tournament and its latest results. */
export async function getTennis(): Promise<TennisEvent[]> {
  const tours = await Promise.all((["atp", "wta"] as const).map(async (tour): Promise<TennisEvent | null> => {
    const [data, today] = await Promise.all([fetchJson<{ events?: EspnEvent[] }>(`${BASE}/tennis/${tour}/scoreboard`, 900), todayNews(tour === 'atp' ? 'ATP tennis' : 'WTA tennis')])
    const event = data?.events?.[0]
    if (!event) return null
    const state = event.status?.type.state ?? 'pre'
    const stale = isStale(state, event.endDate ?? event.date)
    const matches = (event.groupings ?? []).flatMap((group) => group.competitions ?? [])
    const results = matches
      .filter((match) => match.status?.type.state === 'post')
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((match) => match.notes?.[0]?.text ?? '')
      .filter(Boolean)
      .slice(0, 5)
    return {
      tour: tour.toUpperCase(),
      name: event.name,
      venue: event.venue?.fullName ?? matches[0]?.venue?.fullName,
      date: event.date,
      endDate: event.endDate,
      state,
      results,
      stale,
      next: stale ? await nextEvent(`tennis/${tour}`) : undefined,
      today,
      link: event.links?.[0]?.href,
    }
  }))
  return tours.filter((tour): tour is TennisEvent => tour !== null)
}

import { fetchJson, type NewsItem } from './fetch'
import { getGoogleNews } from './world-sports'

const ESPN = 'https://site.api.espn.com/apis/site/v2/sports'
const DAY = 86_400_000

export type NextEvent = { name: string; date: string; place?: string }

/** Results are "stale" once an event finished more than two days ago (off-season, between tournaments). */
export function isStale(state: string, endIso: string | undefined, now = Date.now()) {
  if (state !== 'post' || !endIso) return false
  const end = Date.parse(endIso)
  return Number.isFinite(end) && now - end > 2 * DAY
}

/** Headlines published in the last day (two at most if the day was quiet), so the card changes every day. */
export async function todayNews(query: string, limit = 3): Promise<NewsItem[]> {
  const fresh = (items: NewsItem[], hours: number) => items.filter((item) => item.date && Date.now() - Date.parse(item.date) < hours * 3_600_000)
  const day = fresh(await getGoogleNews(`${query} when:1d`, 8, 1800), 30)
  if (day.length >= 2) return day.slice(0, limit)
  const twoDays = fresh(await getGoogleNews(`${query} when:2d`, 8, 1800), 54)
  return twoDays.slice(0, limit)
}

const ymd = (date: Date) => date.toISOString().slice(0, 10).replace(/-/g, '')

type ScheduleEvent = { name: string; date: string; status?: { type?: { state?: string } }; circuit?: { address?: { city?: string; country?: string } }; venue?: { fullName?: string } }

/** The next event on an ESPN schedule (F1 by season, everything else by date range). */
export async function nextEvent(path: string, byYear = false): Promise<NextEvent | undefined> {
  const now = new Date()
  const urls = byYear
    ? [now.getUTCFullYear(), now.getUTCFullYear() + 1].map((year) => `${ESPN}/${path}/scoreboard?dates=${year}`)
    : [`${ESPN}/${path}/scoreboard?dates=${ymd(now)}-${ymd(new Date(now.getTime() + 75 * DAY))}`]
  for (const url of urls) {
    const data = await fetchJson<{ events?: ScheduleEvent[] }>(url, 3600)
    const upcoming = (data?.events ?? [])
      .filter((event) => event.status?.type?.state !== 'post' && Date.parse(event.date) > now.getTime() - DAY)
      .sort((a, b) => a.date.localeCompare(b.date))[0]
    if (upcoming) {
      const place = [upcoming.circuit?.address?.city, upcoming.circuit?.address?.country].filter(Boolean).join(', ') || upcoming.venue?.fullName
      return { name: upcoming.name, date: upcoming.date, place: place || undefined }
    }
  }
  return undefined
}

/** Things on the home page that change once a day (in Kigali time, or ADMIN_TIMEZONE). */

const TIMEZONE = process.env.ADMIN_TIMEZONE || 'Africa/Kigali'

export function todayKey(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** A number that is the same all day and different tomorrow. */
export function daySeed(now = new Date()) {
  const key = todayKey(now)
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return Math.floor(Date.parse(`${key}T00:00:00Z`) / 86_400_000) + (hash % 7)
}

/** Pick `count` items for today, cycling through the whole list over the days. */
export function pickForToday<T>(items: T[], count: number, now = new Date()): T[] {
  if (items.length <= count) return items
  const start = (daySeed(now) * count) % items.length
  return Array.from({ length: count }, (_, index) => items[(start + index) % items.length])
}

export type Headline = { lines: [string, string]; accent: string; deck: string }

/** The big words at the top of the home page — a different one each day. */
export const HEADLINES: Headline[] = [
  { lines: ['For the', 'culture'], accent: 'curious.', deck: 'What to watch, hear, play and feel next. Movies, music, sport, entertainment & everything in between.' },
  { lines: ['Tonight', 'belongs to'], accent: 'you.', deck: 'The scores, the songs, the films and the stories worth staying up for.' },
  { lines: ['Good taste', 'is a group'], accent: 'project.', deck: 'Read it, share it, argue about it in the comments. That’s how culture moves.' },
  { lines: ['Make a', 'night of'], accent: 'it.', deck: 'Your guide to what’s on, what’s playing and what everyone will be talking about tomorrow.' },
  { lines: ['Stay up', 'for the good'], accent: 'stuff.', deck: 'Live scores, world charts, box office and the stories behind them — refreshed all day.' },
  { lines: ['From Kigali', 'to the'], accent: 'world.', deck: 'Rwanda’s charts next to London’s, Nairobi’s scores next to New York’s. Culture without borders.' },
  { lines: ['Open late', 'by'], accent: 'design.', deck: 'Movies, music, sport, art and money — everything worth your evening, in one place.' },
  { lines: ['The things', 'we feel'], accent: 'together.', deck: 'The match everyone watched, the song everyone played, the film everyone saw.' },
  { lines: ['Press play', 'on your'], accent: 'evening.', deck: 'Thirty-second previews, live scores and the day’s best stories, one tap away.' },
  { lines: ['Culture', 'never'], accent: 'sleeps.', deck: 'Something is always happening somewhere. We keep track so you don’t miss it.' },
]

export const headlineForToday = (now = new Date()) => HEADLINES[daySeed(now) % HEADLINES.length]

import { revalidatePath } from 'next/cache'
import { dbEnabled, prisma } from '@/lib/db'
import { TIMEZONE } from '@/lib/admin/range'
import { getAllScoreboards } from '@/lib/live/sports'
import { getRecentResults } from '@/lib/live/review'
import { LEAGUE_ORDER, LEAGUES, matchHref, type Game } from '@/lib/live/leagues'
import { getTopSongs } from '@/lib/live/music'
import { getBoxOffice } from '@/lib/live/movies'
import { getCrypto, getQuotes } from '@/lib/live/markets'
import { getWikipediaToday } from '@/lib/live/culture'

/**
 * "Today on Afterhours": one short story a day, written automatically from the live data the site already
 * shows (ESPN, Apple Music, Box Office Mojo, CoinGecko, Yahoo Finance, Wikipedia). Every line is a fact
 * from a named source, with a link to it. It is an ordinary dashboard story, so it can be edited or deleted.
 */

export const DAILY_PREFIX = 'today-'
export const isDailySlug = (slug: string) => slug.startsWith(DAILY_PREFIX)

/** Today's date where the admin lives (default Kigali), as YYYY-MM-DD. */
export function localDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
const dailySlug = (date: string) => `${DAILY_PREFIX}${date}`

const money = (value: number) => (value >= 1000 ? `$${Math.round(value).toLocaleString('en-US')}` : `$${value.toFixed(2)}`)
const pct = (value: number) => `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(1)}%`
const esc = (text: string) => text.replace(/([*_[\]])/g, '\\$1')

function resultLine(game: Game) {
  const home = Number(game.home.score ?? 0)
  const away = Number(game.away.score ?? 0)
  const [win, lose, winScore, loseScore] = home >= away ? [game.home, game.away, home, away] : [game.away, game.home, away, home]
  const draw = home === away
  return `- **${esc(win.name)} ${winScore}–${loseScore} ${esc(lose.name)}**${draw ? ' (draw)' : ''} · ${LEAGUES[game.league].label} · [match report](${matchHref(game.league, game.id)})`
}

function kickoff(game: Game) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' }).format(new Date(game.date))
}

export async function buildDailyStory(now = new Date()) {
  const date = localDate(now)
  const pretty = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, weekday: 'long', day: 'numeric', month: 'long' }).format(now)
  const [results, boards, rwanda, world, box, coins, quotes, wiki] = await Promise.all([
    getRecentResults(8).catch(() => []),
    getAllScoreboards().catch(() => ({} as Awaited<ReturnType<typeof getAllScoreboards>>)),
    getTopSongs(3, 'rw').catch(() => ({ items: [] as Awaited<ReturnType<typeof getTopSongs>>['items'] })),
    getTopSongs(3, 'us').catch(() => ({ items: [] as Awaited<ReturnType<typeof getTopSongs>>['items'] })),
    getBoxOffice(3).catch(() => null),
    getCrypto(2).catch(() => []),
    getQuotes().catch(() => []),
    getWikipediaToday(now).catch(() => null),
  ])

  // Games starting today in the admin's timezone, the biggest leagues first.
  const today = LEAGUE_ORDER.flatMap((league) => (boards[league] ?? []).filter((game) => game.state === 'pre' && localDate(new Date(game.date)) === date)).slice(0, 6)
  const sections: string[] = []
  const sources = new Set<string>()

  if (results.length) {
    sections.push(`## Last night's results\n\n${results.slice(0, 6).map(resultLine).join('\n')}`)
    sources.add('ESPN')
  }
  if (today.length) {
    sections.push(`## On today\n\n${today.map((game) => `- **${esc(game.away.name)} v ${esc(game.home.name)}** · ${LEAGUES[game.league].label} · ${kickoff(game)} Kigali time · [preview](${matchHref(game.league, game.id)})`).join('\n')}`)
    sources.add('ESPN')
  }
  const songs: string[] = []
  if (rwanda.items[0]) songs.push(`- **Rwanda's #1:** “${esc(rwanda.items[0].title)}” by ${esc(rwanda.items[0].artist)}${rwanda.items[1] ? `, ahead of “${esc(rwanda.items[1].title)}” by ${esc(rwanda.items[1].artist)}` : ''}. [Full chart](/charts/rw)`)
  if (world.items[0]) songs.push(`- **USA's #1:** “${esc(world.items[0].title)}” by ${esc(world.items[0].artist)}. [Full chart](/charts/us)`)
  if (songs.length) {
    sections.push(`## What people are playing\n\n${songs.join('\n')}`)
    sources.add((rwanda as { source?: string }).source ?? (world as { source?: string }).source ?? 'Apple Music')
  }
  if (box?.rows.length) {
    sections.push(`## At the box office\n\nThe US & Canada weekend (${esc(box.dates)}):\n\n${box.rows.slice(0, 3).map((row) => `${row.rank}. **${esc(row.title)}** — ${row.weekend}${row.weeks && row.weeks !== '1' ? ` (week ${row.weeks})` : ' (new)'}`).join('\n')}\n\n[Full top 10](/box-office)`)
    sources.add('Box Office Mojo')
  }
  const markets: string[] = []
  const btc = coins.find((coin) => coin.symbol.toLowerCase() === 'btc')
  if (btc) markets.push(`- **Bitcoin** ${money(btc.price)} (${pct(btc.change24h)} in 24 hours)`)
  const eth = coins.find((coin) => coin.symbol.toLowerCase() === 'eth')
  if (eth) markets.push(`- **Ethereum** ${money(eth.price)} (${pct(eth.change24h)})`)
  for (const name of ['S&P 500', 'Gold']) {
    const quote = quotes.find((item) => item.name === name)
    if (quote) markets.push(`- **${name}** ${quote.price.toLocaleString('en-US', { maximumFractionDigits: 2 })} (${pct(quote.change)})`)
  }
  if (markets.length) {
    sections.push(`## Markets\n\n${markets.join('\n')}\n\n[Prices, charts and currency converter](/category/money)`)
    sources.add('CoinGecko').add('Yahoo Finance')
  }
  if (wiki?.news.length) {
    sections.push(`## In the news\n\n${wiki.news.slice(0, 3).map((item) => `- ${esc(item.text)} [More](${item.link})`).join('\n')}`)
    sources.add('Wikipedia')
  }
  if (wiki?.onThisDay.length) {
    sections.push(`## On this day\n\n${wiki.onThisDay.slice(0, 3).map((event) => `- **${event.year}:** ${esc(event.text)}`).join('\n')}`)
    sources.add('Wikipedia')
  }
  if (sections.length < 3) return null // Too little real data to be worth a story today.

  // A headline made of the day's two biggest facts.
  const lead = results[0]
  const winner = lead ? (Number(lead.home.score) >= Number(lead.away.score) ? lead.home : lead.away) : null
  const loser = lead ? (winner === lead.home ? lead.away : lead.home) : null
  const parts = [
    winner && loser ? `${winner.short || winner.name} beat ${loser.short || loser.name}` : null,
    rwanda.items[0] ? `“${rwanda.items[0].title}” tops Rwanda` : null,
    btc ? `Bitcoin at ${money(btc.price)}` : null,
  ].filter(Boolean).slice(0, 2)
  const title = `${parts.join(', ')}: your ${pretty}`.replace(/^: your/, 'Your')
  const description = `Last night's results, what's on today, the songs everyone is playing, the box office, markets and the news — ${pretty}, in one read.`
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit' }).format(now)
  const body = [
    `Good morning. Here's everything worth knowing this ${pretty.split(' ')[0]}, in two minutes.`,
    ...sections,
    `---\n\n*Put together automatically at ${time} Kigali time from ${[...sources].join(', ')}. Every number links to its source. What caught your eye today? Tell us in the comments.*`,
  ].join('\n\n')
  const image = wiki?.picture?.image ?? rwanda.items[0]?.artwork ?? null
  return { slug: dailySlug(date), date, title: title.slice(0, 140), description, body, image }
}

/** Publish today's story once. Safe to call often: it returns straight away when today's story exists. */
export async function ensureDailyStory(now = new Date()) {
  if (!dbEnabled) return null
  const slug = dailySlug(localDate(now))
  if (await prisma.story.findUnique({ where: { slug }, select: { id: true } })) return null
  const story = await buildDailyStory(now)
  if (!story) return null
  const created = await prisma.story.create({
    data: {
      slug: story.slug,
      title: story.title,
      description: story.description,
      body: story.body,
      image: story.image,
      category: 'Culture',
      format: 'TODAY / 2 MIN',
      tags: ['today', 'daily briefing'],
      status: 'published',
      author: 'Afterhours (automatic)',
      publishedAt: now,
    },
  }).catch(() => null) // Another server may have published it a moment ago.
  if (created) {
    for (const path of ['/', `/stories/${created.slug}`, '/category/culture', '/feed.xml', '/sitemap.xml']) {
      try { revalidatePath(path) } catch {}
    }
  }
  return created
}

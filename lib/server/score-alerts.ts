import { dbEnabled, prisma } from '@/lib/db'
import { LEAGUES, matchHref, type Game, type LeagueKey } from '@/lib/live/leagues'
import { sendPush } from './push'
import { throttle } from './settings'

const n = (score?: string) => Number.parseInt(score ?? '', 10) || 0
const SPORT_ICON: Record<string, string> = { Football: '⚽', Basketball: '🏀', 'American football': '🏈', Baseball: '⚾', Hockey: '🏒' }

/**
 * Compare the latest scoreboards with what we saw last time and push an alert to everyone following
 * either team: kick-off, every score change, and full time. Runs at most every 45 seconds site-wide.
 */
export async function checkScoreAlerts(boards: Partial<Record<LeagueKey, Game[]>>) {
  if (!dbEnabled || !(await throttle('score-alerts:check', 0.75))) return { checked: 0, sent: 0 }
  const subs = await prisma.pushSubscription.findMany({ where: { NOT: { teams: { isEmpty: true } } } })
  if (!subs.length) return { checked: 0, sent: 0 }
  const followed = new Set(subs.flatMap((sub) => sub.teams))
  const key = (game: Game, id?: string) => `${game.league}:${id ?? ''}`
  const games = Object.values(boards).flat().filter((game): game is Game => Boolean(game) && (followed.has(key(game, game.home.id)) || followed.has(key(game, game.away.id))))
  if (!games.length) return { checked: 0, sent: 0 }

  const ids = games.map((game) => `${game.league}:${game.id}`)
  const previous = new Map((await prisma.gameState.findMany({ where: { id: { in: ids } } })).map((row) => [row.id, row]))
  let sent = 0

  for (const game of games) {
    const id = `${game.league}:${game.id}`
    const before = previous.get(id)
    const home = n(game.home.score)
    const away = n(game.away.score)
    const line = `${game.home.short || game.home.name} ${home}–${away} ${game.away.short || game.away.name}`
    const icon = SPORT_ICON[LEAGUES[game.league]?.sport ?? ''] ?? '🏟'
    let message: { title: string; body: string } | null = null

    if (game.state === 'in' && (!before || before.state === 'pre')) {
      message = { title: `${icon} Kick-off: ${game.home.name} v ${game.away.name}`, body: `${LEAGUES[game.league]?.label ?? ''} · it’s underway.` }
    } else if (before?.state === 'in' && game.state === 'in' && (home !== before.home || away !== before.away)) {
      const scorer = home > before.home ? game.home.name : game.away.name
      message = { title: `${icon} ${line}`, body: `${LEAGUES[game.league]?.sport === 'Football' ? 'Goal' : 'Score'} for ${scorer} · ${game.status}` }
    } else if (before?.state === 'in' && game.state === 'post') {
      message = { title: `${icon} Full time: ${line}`, body: game.home.winner ? `${game.home.name} win.` : game.away.winner ? `${game.away.name} win.` : 'It finishes level.' }
    }

    if (!before || before.state !== game.state || before.home !== home || before.away !== away) {
      await prisma.gameState.upsert({ where: { id }, update: { state: game.state, home, away }, create: { id, state: game.state, home, away } })
    }
    if (message) {
      const teams = [key(game, game.home.id), key(game, game.away.id)]
      const audience = subs.filter((sub) => sub.teams.some((team) => teams.includes(team)))
      sent += await sendPush(audience, { ...message, url: matchHref(game.league, game.id), tag: id })
    }
  }
  return { checked: games.length, sent }
}

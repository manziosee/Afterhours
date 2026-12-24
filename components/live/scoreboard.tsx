'use client'

import { useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useFollows } from '@/lib/follows'
import { LEAGUE_ORDER, LEAGUES, matchHref, type Game, type LeagueKey, type Team } from '@/lib/live/leagues'
import { When } from './when'

type Boards = Record<LeagueKey, Game[]>

function TeamRow({ team, state }: { team: Team; state: Game['state'] }) {
  return (
    <div className={`game-team ${state === 'post' && team.winner === false ? 'is-loser' : ''}`}>
      {team.logo ? <img src={team.logo} alt="" width={24} height={24} loading="lazy" /> : <span className="logo-fallback">{team.abbr.slice(0, 3)}</span>}
      <span className="team-name">{team.short}</span>
      {team.record && <span className="team-record">{team.record}</span>}
      {state !== 'pre' && <strong className="team-score">{team.score}</strong>}
    </div>
  )
}

export function GameCard({ game, showLeague = false, pinned = false }: { game: Game; showLeague?: boolean; pinned?: boolean }) {
  const content = (
    <>
      <div className="game-top">
        {game.state === 'in' ? <span className="live-badge"><i />LIVE · {game.status}</span>
          : game.state === 'post' ? <span className="final-badge">{game.status}</span>
          : <span className="pre-badge"><When iso={game.date} mode="kickoff" /></span>}
        {showLeague && <span className="game-league">{LEAGUES[game.league].label}</span>}
      </div>
      <TeamRow team={game.away} state={game.state} />
      <TeamRow team={game.home} state={game.state} />
      {(game.broadcast || game.venue) && <div className="game-foot">{game.broadcast ? `📺 ${game.broadcast}` : game.venue}</div>}
    </>
  )
  return <a className={`game-card state-${game.state} ${pinned ? 'is-pinned' : ''}`} href={matchHref(game.league, game.id)}>{content}</a>
}

export function Scoreboard({ initial }: { initial: Boards }) {
  const [boards, setBoards] = useState(initial)
  const firstWithGames = LEAGUE_ORDER.find((key) => initial[key]?.length) ?? 'epl'
  const [active, setActive] = useState<LeagueKey>(firstWithGames)
  const [updated, setUpdated] = useState<string>('')
  const [refreshing, setRefreshing] = useState(false)

  // "Live" includes games whose start time has passed but still say not-started: the copy may be from before kick-off.
  const anyLive = useMemo(() => Object.values(boards).some((games) => games.some((game) => game.state === 'in' || (game.state === 'pre' && Date.parse(game.date) <= Date.now()))), [boards])

  async function refresh() {
    setRefreshing(true)
    try {
      const response = await fetch('/api/scores', { cache: 'no-store' })
      if (response.ok) {
        setBoards(await response.json())
        setUpdated(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))
      }
    } catch { /* keep last good data */ } finally {
      setRefreshing(false)
    }
  }

  // The page itself may be a few minutes old, so fetch fresh scores as soon as it opens.
  useEffect(() => { void refresh() }, [])

  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === 'visible') refresh() }, anyLive ? 30_000 : 120_000)
    return () => clearInterval(timer)
  }, [anyLive])

  const { follows } = useFollows()
  const followed = new Set(follows.filter((team) => team.league === active).map((team) => team.id))
  const isPinned = (game: Game) => followed.has(game.home.id ?? '') || followed.has(game.away.id ?? '')
  const games = [...(boards[active] ?? [])].sort((a, b) => Number(isPinned(b)) - Number(isPinned(a)))

  return (
    <div className="scoreboard">
      <div className="league-tabs" role="tablist" aria-label="Leagues">
        {LEAGUE_ORDER.filter((key) => (boards[key]?.length ?? 0) > 0 || key === active).map((key) => {
          const liveCount = boards[key]?.filter((game) => game.state === 'in').length ?? 0
          return (
            <button key={key} type="button" role="tab" aria-selected={active === key} className={`league-tab ${active === key ? 'is-active' : ''}`} onClick={() => setActive(key)}>
              {LEAGUES[key].label}
              {liveCount > 0 ? <span className="tab-live">{liveCount} LIVE</span> : <span className="tab-count">{boards[key]?.length ?? 0}</span>}
            </button>
          )
        })}
        <button type="button" className="refresh-button" onClick={refresh} aria-label="Refresh scores" disabled={refreshing}><RefreshCw size={14} className={refreshing ? 'spin' : ''} />{updated ? `Updated ${updated}` : anyLive ? 'Auto-updating' : 'Refresh'}</button>
      </div>
      {games.length ? (
        <div className="game-grid" role="tabpanel">{games.slice(0, 12).map((game) => <GameCard key={game.id} game={game} pinned={isPinned(game)} />)}</div>
      ) : (
        <p className="live-empty">No {LEAGUES[active].label} games scheduled in this window — check back on matchday.</p>
      )}
      <p className="data-credit">Live data: ESPN · Times shown in your timezone</p>
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Star, X } from 'lucide-react'
import { toggleFollow, useFollows } from '@/lib/follows'
import { LEAGUES, teamHref, type Game, type LeagueKey } from '@/lib/live/leagues'
import { GameCard } from '@/components/live/scoreboard'
import { AlertsButton } from './alerts-button'

type Boards = Partial<Record<LeagueKey, Game[]>>

/** "My teams": the visitor's followed teams and their live, next and latest games. Hidden on the home page until they follow someone. */
export function MyTeams({ initial, hideWhenEmpty = false }: { initial?: Boards; hideWhenEmpty?: boolean }) {
  const { follows, ready } = useFollows()
  const [boards, setBoards] = useState<Boards | undefined>(initial)

  useEffect(() => {
    if (!follows.length || initial) return
    let cancelled = false
    fetch('/api/scores').then((response) => (response.ok ? response.json() : null)).then((data) => { if (!cancelled && data) setBoards(data) }).catch(() => {})
    return () => { cancelled = true }
  }, [follows.length, initial])

  if (!ready) return null
  if (!follows.length) {
    if (hideWhenEmpty) return null
    return (
      <div className="my-teams is-empty">
        <Star size={18} />
        <p><strong>Follow your teams.</strong> Open any team page and tap <em>Follow team</em> — their games will be pinned here and on the home page. Saved on this device — and to your account when you’re signed in, so they follow you to your phone.</p>
      </div>
    )
  }

  const games = follows.flatMap((team) => (boards?.[team.league] ?? []).filter((game) => game.home.id === team.id || game.away.id === team.id))
  const unique = games.filter((game, index) => games.findIndex((other) => other.id === game.id) === index)

  return (
    <div className="my-teams">
      <div className="my-teams-head">
        <span className="section-kicker"><Star size={12} /> MY TEAMS</span>
        <AlertsButton />
        <div className="follow-chips">
          {follows.map((team) => (
            <span key={`${team.league}-${team.id}`} className="follow-chip">
              <Link href={teamHref(team.league, team.id, team.name)}>{team.logo && <img src={team.logo} alt="" width={20} height={20} />}{team.name}<small>{LEAGUES[team.league]?.label}</small></Link>
              <button type="button" aria-label={`Unfollow ${team.name}`} onClick={() => toggleFollow(team)}><X size={12} /></button>
            </span>
          ))}
        </div>
      </div>
      {unique.length > 0
        ? <div className="game-grid">{unique.slice(0, 6).map((game) => <GameCard key={game.id} game={game} showLeague />)}</div>
        : <p className="live-empty">No games for your teams in this window — tap a team to see its full fixture list.</p>}
    </div>
  )
}

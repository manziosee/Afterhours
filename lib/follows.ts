'use client'

import { useEffect, useState } from 'react'
import type { LeagueKey } from './live/leagues'

/** Teams a visitor follows, kept in their own browser — no account needed. */
export type FollowedTeam = { league: LeagueKey; id: string; name: string; logo?: string }

const KEY = 'afterhours:follows'
const EVENT = 'afterhours:follows-changed'

export function readFollows(): FollowedTeam[] {
  if (typeof window === 'undefined') return []
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function write(list: FollowedTeam[]) {
  localStorage.setItem(KEY, JSON.stringify(list))
  window.dispatchEvent(new Event(EVENT))
}

export function toggleFollow(team: FollowedTeam) {
  const list = readFollows()
  const exists = list.some((item) => item.league === team.league && item.id === team.id)
  write(exists ? list.filter((item) => !(item.league === team.league && item.id === team.id)) : [...list, team])
}

export function useFollows() {
  const [follows, setFollows] = useState<FollowedTeam[]>([])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const sync = () => setFollows(readFollows())
    sync()
    setReady(true)
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  return { follows, ready }
}

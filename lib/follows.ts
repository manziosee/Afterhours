'use client'

import { useEffect, useState } from 'react'
import type { LeagueKey } from './live/leagues'

/**
 * Teams a visitor follows. Always kept in the browser so it works without an account; when the
 * visitor is signed in, the list is also saved to their account and shared across their devices.
 */
export type FollowedTeam = { league: LeagueKey; id: string; name: string; logo?: string }

const KEY = 'afterhours:follows'
const SYNCED = 'afterhours:follows-synced'
const EVENT = 'afterhours:follows-changed'
const teamKey = (team: Pick<FollowedTeam, 'league' | 'id'>) => `${team.league}:${team.id}`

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
  void updateAlertTeams(list)
}

const toSaved = (team: FollowedTeam) => ({ kind: 'team', key: teamKey(team), label: team.name, ...(team.logo ? { image: team.logo } : {}), meta: team.league })

export function toggleFollow(team: FollowedTeam) {
  const list = readFollows()
  const exists = list.some((item) => teamKey(item) === teamKey(team))
  write(exists ? list.filter((item) => teamKey(item) !== teamKey(team)) : [...list, team])
  // Mirror to the account, only for signed-in members (no pointless 401s for visitors).
  if (!signedIn) return
  if (exists) fetch(`/api/saved?kind=team&key=${encodeURIComponent(teamKey(team))}`, { method: 'DELETE' }).catch(() => {})
  else fetch('/api/saved', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(toSaved(team)) }).catch(() => {})
}

let syncing: Promise<void> | null = null
let signedIn = false

/**
 * Once per page load: the first time a device is signed in, merge its teams into the account;
 * after that the account is the source of truth, so unfollowing on one device sticks everywhere.
 */
function syncWithAccount() {
  syncing ??= (async () => {
    const me = await fetch('/api/me', { cache: 'no-store' }).then((r) => r.json()).catch(() => null) as { id?: string } | null
    if (!me?.id) return
    signedIn = true
    const response = await fetch('/api/saved?kind=team', { cache: 'no-store' }).catch(() => null)
    if (!response?.ok) return
    const saved = (await response.json()) as { key: string; label: string; image?: string | null; meta?: string | null }[]
    const fromAccount: FollowedTeam[] = saved.map((item) => ({ league: (item.meta ?? item.key.split(':')[0]) as LeagueKey, id: item.key.split(':').slice(1).join(':'), name: item.label, ...(item.image ? { logo: item.image } : {}) }))
    const local = readFollows()
    const marker = me.id
    if (localStorage.getItem(SYNCED) !== marker) {
      const missing = local.filter((team) => !fromAccount.some((item) => teamKey(item) === teamKey(team)))
      if (missing.length) await fetch('/api/saved', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: missing.map(toSaved) }) }).catch(() => {})
      localStorage.setItem(SYNCED, marker)
      write([...fromAccount, ...missing])
    } else if (JSON.stringify(fromAccount.map(teamKey).sort()) !== JSON.stringify(local.map(teamKey).sort())) {
      write(fromAccount)
    }
  })()
  return syncing
}

export function useFollows() {
  const [follows, setFollows] = useState<FollowedTeam[]>([])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const sync = () => setFollows(readFollows())
    sync()
    setReady(true)
    void syncWithAccount()
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  return { follows, ready }
}

/* ---------- Score alerts (web push) ---------- */

export const alertsSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

async function registration() {
  return (await navigator.serviceWorker.getRegistration('/')) ?? navigator.serviceWorker.register('/sw.js')
}

export async function currentAlertSubscription() {
  if (!alertsSupported()) return null
  const existing = await navigator.serviceWorker.getRegistration('/')
  return (await existing?.pushManager.getSubscription()) ?? null
}

const base64ToBytes = (value: string) => {
  const padded = (value + '='.repeat((4 - (value.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0))
}

async function saveSubscription(subscription: PushSubscription, teams: FollowedTeam[]) {
  const response = await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: subscription.toJSON(), teams: teams.map(teamKey) }) })
  if (!response.ok) throw new Error('Could not save alerts.')
}

/** Ask permission and subscribe this browser to alerts for the followed teams. */
export async function enableAlerts() {
  if (!alertsSupported()) throw new Error('This browser can’t show alerts. On iPhone, add Afterhours to your Home Screen first.')
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Notifications are blocked for this site. Allow them in your browser settings.')
  const reg = await registration()
  await navigator.serviceWorker.ready
  const { publicKey } = await fetch('/api/push').then((r) => r.json())
  const subscription = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64ToBytes(publicKey) })
  await saveSubscription(subscription, readFollows())
  return subscription
}

export async function disableAlerts() {
  const subscription = await currentAlertSubscription()
  if (!subscription) return
  await fetch('/api/push', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: subscription.endpoint }) }).catch(() => {})
  await subscription.unsubscribe().catch(() => {})
}

/** Keep an existing subscription's team list in step with follows. */
async function updateAlertTeams(list: FollowedTeam[]) {
  try {
    const subscription = await currentAlertSubscription()
    if (subscription) await saveSubscription(subscription, list)
  } catch {}
}

'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Re-fetches the page's server data on an interval while something is live. Pass `startsAt` for a game
 * that hasn't started: once that time has passed, the page refreshes itself straight away (in case this
 * copy was saved before kick-off) and keeps checking until the result is in.
 */
export function AutoRefresh({ every = 30_000, enabled = true, startsAt }: { every?: number; enabled?: boolean; startsAt?: string }) {
  const router = useRouter()
  useEffect(() => {
    const start = startsAt ? Date.parse(startsAt) : NaN
    const due = () => enabled || (Number.isFinite(start) && Date.now() >= start)
    if (due()) router.refresh()
    const timer = setInterval(() => { if (document.visibilityState === 'visible' && due()) router.refresh() }, every)
    return () => clearInterval(timer)
  }, [enabled, every, router, startsAt])
  return null
}

'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** Re-fetches the page's server data on an interval while something is live. */
export function AutoRefresh({ every = 30_000, enabled = true }: { every?: number; enabled?: boolean }) {
  const router = useRouter()
  useEffect(() => {
    if (!enabled) return
    const timer = setInterval(() => { if (document.visibilityState === 'visible') router.refresh() }, every)
    return () => clearInterval(timer)
  }, [enabled, every, router])
  return null
}

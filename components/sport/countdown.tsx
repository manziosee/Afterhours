'use client'

import { useEffect, useState } from 'react'

function parts(ms: number) {
  const total = Math.max(0, ms)
  return { days: Math.floor(total / 86_400_000), hours: Math.floor((total / 3_600_000) % 24), minutes: Math.floor((total / 60_000) % 60) }
}

/** "12 days 4 h 30 min" until an event starts, ticking every minute. */
export function Countdown({ iso }: { iso: string }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])
  if (now === null) return <div className="countdown" aria-hidden="true" />
  const left = Date.parse(iso) - now
  if (left <= 0) return null
  const { days, hours, minutes } = parts(left)
  return (
    <div className="countdown" role="timer" aria-label={`Starts in ${days} days ${hours} hours ${minutes} minutes`}>
      <span><b>{days}</b><small>{days === 1 ? 'day' : 'days'}</small></span>
      <span><b>{hours}</b><small>h</small></span>
      <span><b>{minutes}</b><small>min</small></span>
    </div>
  )
}

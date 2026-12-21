'use client'

import { useEffect, useState } from 'react'

function ago(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.round(diff / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'yesterday' : `${days}d ago`
}

function kickoff(iso: string) {
  const date = new Date(iso)
  const today = new Date()
  const tomorrow = new Date(today.getTime() + 86_400_000)
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  if (date.toDateString() === today.toDateString()) return `Today · ${time}`
  if (date.toDateString() === tomorrow.toDateString()) return `Tomorrow · ${time}`
  return `${date.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })} · ${time}`
}

/** Renders a time in the visitor's own timezone (server output is a UTC fallback). */
export function When({ iso, mode = 'ago' }: { iso: string; mode?: 'ago' | 'kickoff' }) {
  const [label, setLabel] = useState(() => new Date(iso).toISOString().slice(0, 16).replace('T', ' ') + ' UTC')
  useEffect(() => {
    const update = () => setLabel(mode === 'ago' ? ago(iso) : kickoff(iso))
    update()
    const timer = setInterval(update, 60_000)
    return () => clearInterval(timer)
  }, [iso, mode])
  if (!iso) return null
  return <time dateTime={iso} suppressHydrationWarning>{label}</time>
}

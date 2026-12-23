'use client'

/** Send an analytics event without slowing the page. Fails silently. */
export function track(type: string, data: Record<string, unknown> = {}) {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return
  try {
    const body = JSON.stringify({ type, visitorId: visitorId(), path: window.location.pathname, ...data })
    if (navigator.sendBeacon?.(`/api/track`, new Blob([body], { type: 'application/json' }))) return
    void fetch('/api/track', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {})
  } catch {
    /* never break the page */
  }
}

function randomId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`
}

export function visitorId() {
  try {
    let id = localStorage.getItem('ah_vid')
    if (!id) { id = randomId(); localStorage.setItem('ah_vid', id) }
    return id
  } catch {
    return 'anonymous'
  }
}

export function sessionId() {
  try {
    let id = sessionStorage.getItem('ah_sid')
    if (!id) { id = randomId(); sessionStorage.setItem('ah_sid', id) }
    return id
  } catch {
    return 'anonymous'
  }
}

export { randomId }

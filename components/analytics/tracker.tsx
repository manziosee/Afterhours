'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { randomId, sessionId, track } from '@/lib/analytics/client'

/** Bytes the browser actually downloaded since the last call (cached files count as 0). */
let countedResources = 0
function bytesSinceLastCall(includeDocument: boolean) {
  try {
    let total = 0
    if (includeDocument) {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
      total += navigation?.transferSize ?? 0
    }
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    for (let index = countedResources; index < resources.length; index++) total += resources[index].transferSize ?? 0
    countedResources = resources.length
    return total
  } catch {
    return 0
  }
}

function loadTime() {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  return navigation && navigation.loadEventEnd > 0 ? Math.round(navigation.loadEventEnd) : navigation ? Math.round(navigation.domContentLoadedEventEnd) : undefined
}

/**
 * Records each page someone opens, how long they stay, data downloaded,
 * clicks out to publishers, share buttons and browser errors. Mounted once in the root layout.
 */
export function Tracker() {
  const pathname = usePathname()
  const current = useRef<{ id: string; visibleSince: number; visibleMs: number } | null>(null)
  const previousUrl = useRef<string | null>(null)

  // One page view per route.
  useEffect(() => {
    if (pathname.startsWith('/admin')) return
    const first = previousUrl.current === null
    const leave = current.current
    if (leave) {
      track('leave', { id: leave.id, durationMs: leave.visibleMs + (document.visibilityState === 'visible' ? Date.now() - leave.visibleSince : 0) })
    }
    const id = randomId()
    current.current = { id, visibleSince: Date.now(), visibleMs: 0 }
    const referrer = first ? document.referrer : previousUrl.current
    previousUrl.current = window.location.href

    // Wait for the new page's <title> and metadata to land, and for its files to download.
    const timer = setTimeout(() => {
      const params = new URLSearchParams(window.location.search)
      track('pageview', {
        id,
        sessionId: sessionId(),
        title: document.title,
        articleSection: document.querySelector('meta[property="article:section"]')?.getAttribute('content') ?? undefined,
        referrer: referrer || undefined,
        utmSource: params.get('utm_source') ?? undefined,
        utmMedium: params.get('utm_medium') ?? undefined,
        utmCampaign: params.get('utm_campaign') ?? undefined,
        bytes: bytesSinceLastCall(first),
        loadMs: first ? loadTime() : undefined,
      })
    }, first ? 1500 : 700)
    return () => clearTimeout(timer)
  }, [pathname])

  // Reading time, clicks out, errors.
  useEffect(() => {
    const onVisibility = () => {
      const page = current.current
      if (!page) return
      if (document.visibilityState === 'hidden') {
        page.visibleMs += Date.now() - page.visibleSince
        track('leave', { id: page.id, durationMs: page.visibleMs })
      } else {
        page.visibleSince = Date.now()
      }
    }

    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!anchor) return
      const share = anchor.dataset.share
      if (share) { track('share', { target: share, label: document.title }); return }
      let url: URL
      try { url = new URL(anchor.href) } catch { return }
      if (!/^https?:$/.test(url.protocol) || url.host === window.location.host) return
      track('outbound', { target: anchor.href, label: (anchor.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 160) })
    }

    let errors = 0
    const onError = (event: ErrorEvent | PromiseRejectionEvent) => {
      if (errors++ >= 5) return
      const reason = 'reason' in event ? event.reason : event.error
      const message = 'message' in event && event.message ? event.message : String(reason?.message ?? reason ?? 'Unknown error')
      if (/ResizeObserver loop|Script error\.?$/i.test(message)) return
      track('client_error', { label: message.slice(0, 300), target: String(reason?.stack ?? '').slice(0, 2000) })
    }

    // A picture from another site that fails (404, blocked): hide it instead of a broken icon, and tell the dashboard once per site.
    const reportedHosts = new Set<string>()
    const onResourceError = (event: Event) => {
      const img = event.target
      if (!(img instanceof HTMLImageElement)) return
      img.classList.add('img-broken')
      let host = ''
      try { host = new URL(img.currentSrc || img.src).host } catch { return }
      if (reportedHosts.has(host) || reportedHosts.size >= 3) return
      reportedHosts.add(host)
      track('client_error', { label: `Image failed to load from ${host}`, target: (img.currentSrc || img.src).slice(0, 500) })
    }

    // Some browsers skip "hidden" when a tab is closed or a full page load replaces it.
    const onPageHide = () => {
      const page = current.current
      if (!page || document.visibilityState === 'hidden') return
      track('leave', { id: page.id, durationMs: page.visibleMs + Date.now() - page.visibleSince })
    }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    document.addEventListener('click', onClick, { capture: true })
    window.addEventListener('error', onError)
    document.addEventListener('error', onResourceError, true)
    // Pictures that already failed before this script started.
    for (const img of Array.from(document.images)) if (img.complete && img.naturalWidth === 0 && img.src) onResourceError({ target: img } as unknown as Event)
    window.addEventListener('unhandledrejection', onError)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      document.removeEventListener('click', onClick, { capture: true })
      window.removeEventListener('error', onError)
      document.removeEventListener('error', onResourceError, true)
      window.removeEventListener('unhandledrejection', onError)
    }
  }, [])

  return null
}

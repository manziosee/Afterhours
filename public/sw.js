/* Afterhours service worker: makes the site installable and keeps recently visited pages readable offline. */
const VERSION = 'afterhours-v2'
const OFFLINE_URLS = ['/']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(OFFLINE_URLS)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)))).then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  // Static build assets never change: cache first.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((response) => {
      const copy = response.clone()
      caches.open(VERSION).then((cache) => cache.put(request, copy))
      return response
    })))
    return
  }

  // Pages: always try the network for fresh scores and charts, fall back to the last copy when offline.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => {
      const copy = response.clone()
      caches.open(VERSION).then((cache) => cache.put(request, copy))
      return response
    }).catch(() => caches.match(request).then((hit) => hit || caches.match('/'))))
  }
})

// Score alerts for followed teams.
self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { title: 'Afterhours', body: event.data ? event.data.text() : '' } }
  event.waitUntil(self.registration.showNotification(data.title || 'Afterhours', {
    body: data.body || '',
    icon: data.icon || '/pwa-icon/192',
    badge: '/pwa-icon/192',
    tag: data.tag,
    renotify: Boolean(data.tag),
    data: { url: data.url || '/' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
    const open = windows.find((client) => client.url === target)
    if (open) return open.focus()
    return self.clients.openWindow(target)
  }))
})

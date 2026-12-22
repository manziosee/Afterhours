/* Afterhours service worker: makes the site installable and keeps recently visited pages readable offline. */
const VERSION = 'afterhours-v1'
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

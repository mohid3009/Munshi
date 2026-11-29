/* Munshi service worker: offline app shell only. Villager data never touches it.
 * Bypassed entirely: non-GET requests, /api/*, other origins. */
const CACHE_VERSION = 1 // bump to drop old caches on the next activate
const CACHE = `munshi-shell-v${CACHE_VERSION}`
const SHELL = ['/', '/manifest.webmanifest', '/icon.svg']

function shouldHandle(request, origin) {
  if (request.method !== 'GET') return false
  const url = new URL(request.url)
  if (url.origin !== origin) return false
  if (url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return false
  // Only the app shell and static assets: never arbitrary same-origin pages.
  return url.pathname === '/' || isStatic(url.pathname)
}

function isStatic(pathname) {
  return /^\/(_next\/static\/|locales\/|fonts\/)/.test(pathname) || /\.(woff2?|svg|png|webmanifest)$/.test(pathname)
}

async function put(request, response) {
  if (response.ok && response.type === 'basic') {
    const cache = await caches.open(CACHE)
    await cache.put(request, response.clone())
  }
  return response
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (!shouldHandle(request, self.location.origin)) return
  const { pathname } = new URL(request.url)

  if (isStatic(pathname)) {
    // Hashed or immutable assets: cache first.
    event.respondWith(
      caches.match(request).then((hit) => hit || fetch(request).then((r) => put(request, r))),
    )
    return
  }

  // The shell page '/': network first, fall back to the cached copy.
  event.respondWith(
    fetch(request)
      .then((r) => put(request, r))
      .catch(async () => (await caches.match(request)) || (await caches.match('/')) || Response.error()),
  )
})

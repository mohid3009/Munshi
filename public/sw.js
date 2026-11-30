// Munshi is a plain website, not a PWA. An earlier build registered a worker here;
// browsers that kept it fetch this file on their next visit, so it removes itself:
// it clears every cache it made, unregisters, and handles no requests.
self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(names.filter((n) => n.startsWith('munshi-')).map((n) => caches.delete(n)))
      await self.registration.unregister()
      const clients = await self.clients.matchAll({ type: 'window' })
      clients.forEach((client) => client.navigate(client.url))
    })(),
  )
})

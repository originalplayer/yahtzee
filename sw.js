const CACHE_NAME = 'yahtzee-pwa-v23';
const ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    Promise.all([
      caches.keys().then(keys =>
        Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
      ),
      self.registration.navigationPreload ? self.registration.navigationPreload.enable() : Promise.resolve()
    ])
  );
  self.clients.claim();
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Stale-While-Revalidate: Serve cached copy immediately for instant startup,
// while updating the cache in the background from the server (ignoring query strings).
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const cachedResponse = await cache.match(event.request, { ignoreSearch: true });

      const networkFetch = (async () => {
        try {
          const preloadResponse = await event.preloadResponse;
          const freshReq = new Request(event.request.url, { cache: 'no-cache' });
          const networkResponse = preloadResponse || await fetch(freshReq);
          if (networkResponse && networkResponse.ok) {
            const cleanUrl = new URL(event.request.url);
            cleanUrl.search = '';
            cache.put(cleanUrl.toString(), networkResponse.clone());
          }
          return networkResponse;
        } catch (err) {
          return null;
        }
      })();

      return cachedResponse || networkFetch;
    })
  );
});

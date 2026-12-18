// Minimal service worker: just enough to make the site installable and
// usable on a flaky connection, without risking stale content.
//
// - Navigations (HTML pages) always go to the network first. If that fails
//   (offline), fall back to whatever was last cached for that URL.
// - Static assets under /_astro/ are cache-first. This is safe specifically
//   because Astro content-hashes those filenames — a new build never reuses
//   an old URL for different content, so there's no staleness risk.
// - Bump CACHE_NAME only when this file's *logic* changes, not for content
//   changes (those are handled automatically by the strategies above).

const CACHE_NAME = 'recipe-journal-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('/'))),
    );
    return;
  }

  if (url.pathname.startsWith('/_astro/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            return response;
          }),
      ),
    );
  }
});

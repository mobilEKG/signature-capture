// The build replaces __BUILD_ID__ with a hash of the built asset names
// (scripts/version-service-worker.mjs). A new deploy then gets a new cache
// name, the activate step deletes the old cache, and old hashed assets do not
// pile up. In `npm run dev` the placeholder stays, which is harmless.
const BUILD_ID = '__BUILD_ID__';
const CACHE_NAME = `signature-cache-${BUILD_ID}`;
const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/app-icon.svg',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((key) => key !== CACHE_NAME && caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/index.html'))
    );
    return;
  }

  const requestUrl = new URL(request.url);
  const isSameOrigin = requestUrl.origin === self.location.origin;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (isSameOrigin && response.ok) {
          const responseForCache = response.clone();
          event.waitUntil(
            caches.open(CACHE_NAME).then((cache) =>
              cache.put(request, responseForCache)
            )
          );
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});

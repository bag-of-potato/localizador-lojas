const CACHE_NAME = 'localizador-shell-v3';
const scopeUrl = self.registration.scope;
const APP_URL = new URL('./', scopeUrl).toString();
const DATA_URL = new URL('lojas.json', scopeUrl).toString();
const TEMP_COORDINATES_URL = new URL('coordenadas-temporarias.json', scopeUrl).toString();

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll([APP_URL, DATA_URL]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(scopeUrl)) return;

  // Coordenadas temporárias não podem permanecer no cache offline do navegador.
  if (url.href === TEMP_COORDINATES_URL) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        const cache = await caches.open(CACHE_NAME);
        await cache.put(APP_URL, fresh.clone());
        return fresh;
      } catch {
        return (await caches.match(APP_URL)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      return cached || Response.error();
    }
  })());
});

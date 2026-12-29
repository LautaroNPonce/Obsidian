const CACHE = 'obsidian-v4';

// Solo assets propios. Los recursos de terceros (CDN/fuentes) NO se cachean acá:
// si el CDN devolviera algo comprometido, quedaría persistido en el dispositivo.
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .catch(() => { })
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;

  // Nunca interceptar métodos que mutan estado.
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Solo mismo origen. Antes se cacheaba cualquier respuesta 200, incluidas las de
  // terceros, y el fallback devolvía './' ante cualquier error de red.
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        // 'basic' = mismo origen y no opaca. Evita persistir respuestas opacas o de error.
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(req, clone)).catch(() => { });
        }
        return res;
      }).catch(() => {
        // Fallback solo para navegación, no para cualquier request.
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});

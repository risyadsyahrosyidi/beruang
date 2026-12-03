/* ==========================================================================
   BERUANG — Progressive Web App Service Worker
   Offline-capable asset caching (Network-First for app shell, Cache Fallback)
   ========================================================================== */

const CACHE_NAME = 'beruang-pwa-v4.0.4-pro';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './i18n.js',
  './currency.js',
  './analytics.js',
  './sync.js',
  './state.js',
  './ui-render.js',
  './modals.js',
  './events.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-512.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Let live FX & Cloud Sync API calls go directly to network
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 503, statusText: 'Offline' });
        })
      )
  );
});

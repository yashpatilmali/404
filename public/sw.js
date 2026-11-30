// sw.js: offline support that never turns a missing page into a found one.
// Online: every response is passed through untouched (a real 404 stays a real 404).
// Offline: cached real pages are served; missing routes get the nursery with status 404.
const CACHE = 'typillar-nursery-v2';
const PAGES = ['/', '/field-guide/', '/about/'];
const FILES = [
  '/404.html',
  '/favicon.svg',
  '/assets/nursery.css',
  '/assets/app.js',
  '/assets/games.js',
  '/assets/home.js',
  '/assets/seed.js',
  '/assets/match.js',
  '/assets/art.js',
  '/assets/i18n.js',
  '/assets/sound.js'
];
const KNOWN = new Set([...PAGES, ...FILES]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll([...PAGES, ...FILES]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function notFound(html) {
  return new Response(html, {
    status: 404,
    statusText: 'Not Found',
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

async function offline(request, url) {
  const cache = await caches.open(CACHE);
  const path = url.pathname;
  const hit = (await cache.match(path)) || (path.endsWith('/') ? null : await cache.match(path + '/'));
  if (hit) return hit;
  const wantsPage = request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html');
  if (wantsPage) {
    const page = await cache.match('/404.html');
    const html = page
      ? await page.text()
      : '<!doctype html><meta charset="utf-8"><title>No page here</title><h1>No page here.</h1><p><a href="/">Take me home</a></p>';
    return notFound(html);
  }
  return new Response('', { status: 503, statusText: 'Offline' });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        // Network first. Keep the offline copy fresh, but only with real 200s for files we know.
        if (response.status === 200 && response.type === 'basic' && KNOWN.has(url.pathname)) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(url.pathname, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => offline(request, url))
  );
});

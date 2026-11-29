// Only the files shipped with Kanalen belong in the offline cache.
const scope = self.registration.scope;
const prefix = 'kanalen-shell:' + new URL(scope).pathname + ':';
const cacheName = prefix + '1.5.4';
const indexUrl = new URL('index.html', scope).href;
const shellFiles = [
  'index.html',
  'manifest.webmanifest',
  'icons/tv.svg',
  'icons/tv-192.png',
  'icons/tv-512.png',
  'icons/tv-maskable-512.png',
  'icons/apple-touch-icon.png'
];
const shellUrls = new Set(shellFiles.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const requests = [...shellUrls].map(url =>
      new Request(url, { cache: 'reload', credentials: 'omit' })
    );
    await cache.addAll(requests);
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    if (url.pathname !== new URL(scope).pathname && url.pathname !== new URL(indexUrl).pathname) return;
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch (error) {
        const cached = await (await caches.open(cacheName)).match(indexUrl);
        if (cached) return cached;
        throw error;
      }
    })());
  } else if (shellUrls.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return await cache.match(request) || fetch(request);
    })());
  }
});

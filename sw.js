/* Offline copy of the whole app. The version changes with any file, see tools/build.mjs. */
const VERSION = 'e03059d29c1d', CACHE = `kodeks-${VERSION}`;

self.addEventListener('install', e => e.waitUntil((async () => {
  const { files } = await (await fetch('precache.json', { cache: 'no-store' })).json(), cache = await caches.open(CACHE), queue = [...files];
  /* Unchanged pictures come from the previous copy only through the browser's own HTTP cache check. */
  const worker = async () => { for (let f; (f = queue.shift());) { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${f}: ${r.status}`); await cache.put(f, r); } };
  await Promise.all(Array.from({ length: 6 }, worker));
  await cache.put('precache.json', new Response(JSON.stringify({ version: VERSION, files }), { headers: { 'content-type': 'application/json' } }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('kodeks-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    return hit ?? fetch(e.request);
  })());
});

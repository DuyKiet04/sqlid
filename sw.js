'use strict';
const CORE_CACHE = 'sqlab-core-v17';
const DATA_CACHE = 'sqlab-data-v17';
const CDN_CACHE = 'sqlab-cdn-v17';

const CORE_URLS = [
  './',
  './index.html',
  './style.css?v=17',
  './manifest.webmanifest?v=17',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-64.png',
  './sql-wasm.js',
  './wasm-data.js',
  './util.js?v=17',
  './sql-lang.js',
  './learn.js',
  './learn-ui.js?v=17',
  './roadmap-index.js?v=17',
  './practice-hub.js?v=17',
  './explain-viz.js',
  './de-studio.js',
  './pipeline-lab.js',
  './gis-lint.js',
  './exporters.js',
  './editor.js?v=17',
  './grid.js',
  './map.js',
  './viz.js',
  './db.js',
  './pg-engine.js',
  './duck-engine.js',
  './mysql-engine.js',
  './samples.js?v=17',
  './fx.js',
  './exercise.js',
  './app.js',
  './ui-explorer.js',
  './ui-extra.js?v=17',
  './boot.js?v=17',
  './vendor/sql-formatter.min.js',
  './vendor/leaflet.js',
  './vendor/leaflet.css'
];

const OFFLINE_PACK_URLS = [
  './learn-pg-01.js?v=17',
  './learn-pg-02.js?v=17',
  './learn-pg-03.js?v=17',
  './learn-pgis-01.js?v=17',
  './learn-pgis-02.js?v=17',
  './practice-data/lvl-01-03.js?v=17',
  './practice-data/lvl-04-06.js?v=17',
  './practice-data/lvl-07-09.js?v=17',
  './practice-data/lvl-10-11.js?v=17',
  './practice-data/pg-extra-01.js?v=17',
  './practice-data/pg-extra-02.js?v=17',
  './practice-data/pg-extra-03.js?v=17',
  './practice-data/pg-extra-04.js?v=17',
  './practice-data/pg-extra-05.js?v=17',
  './practice-data/pg-extra-06.js?v=17',
  './practice-data/pg-extra-07.js?v=17',
  './practice-data/pg-extra-08.js?v=17',
  './practice-data/pg-extra-09.js?v=17',
  './practice-data/pg-extra-10.js?v=17',
  './practice-data/pg-extra-11.js?v=17',
  './practice-data/gis-01-03.js?v=17',
  './practice-data/gis-04-06.js?v=17',
  './practice-data/gis-07-09.js?v=17',
  './practice-data/gis-10-11.js?v=17',
  './practice-data/gis-extra-01.js?v=17',
  './practice-data/gis-extra-02.js?v=17',
  './practice-data/gis-extra-03.js?v=17',
  './practice-data/gis-extra-04.js?v=17',
  './practice-data/gis-extra-05.js?v=17',
  './practice-data/gis-extra-06.js?v=17',
  './practice-data/gis-extra-07.js?v=17',
  './practice-data/gis-extra-08.js?v=17',
  './practice-data/gis-extra-09.js?v=17',
  './practice-data/gis-extra-10.js?v=17',
  './practice-data/gis-extra-11.js?v=17'
];

const SKIP_TILE_HOSTS = /openstreetmap\.org|cartocdn\.com|arcgisonline\.com|opentopomap\.org/i;
const CDN_HOSTS = /cdn\.jsdelivr\.net/i;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CORE_CACHE);
    await Promise.all(CORE_URLS.map(async url => {
      try {
        const res = await fetch(url, { cache: 'reload' });
        if (res && res.ok) await cache.put(url, res);
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([CORE_CACHE, DATA_CACHE, CDN_CACHE]);
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('sqlab-') && !keep.has(k)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (SKIP_TILE_HOSTS.test(url.hostname)) return;

  // Navigation (index.html): Network-first so updates arrive when online, cached fallback offline
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const cache = await caches.open(CORE_CACHE);
          cache.put('./index.html', fresh.clone());
        }
        return fresh;
      } catch (_) {
        return (await caches.match('./index.html', { ignoreSearch: true })) ||
               (await caches.match('./', { ignoreSearch: true })) ||
               new Response('<h1>SQLab đang offline</h1><p>Hãy mở lại khi có mạng lần đầu để lưu cache.</p>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  // Same-origin app assets & lazy-loaded chunks: Cache-first + background populate
  if (url.origin === self.location.origin) {
    event.respondWith((async () => {
      const hit = (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true }));
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) {
        const isChunk = /\/(practice-data\/|learn-(pg|pgis))/.test(url.pathname);
        const cache = await caches.open(isChunk ? DATA_CACHE : CORE_CACHE);
        cache.put(req, res.clone());
      }
      return res;
    })());
    return;
  }

  // External WASM/ESM CDNs (PGlite / PostGIS / DuckDB / AlaSQL): cache once downloaded online
  if (CDN_HOSTS.test(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CDN_CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    })());
  }
});

self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'CACHE_OFFLINE_PACK') {
    event.waitUntil((async () => {
      const cache = await caches.open(DATA_CACHE);
      const total = OFFLINE_PACK_URLS.length;
      let done = 0, ok = 0, fail = 0;
      const client = event.source;
      const batchSize = 4;
      for (let i = 0; i < total; i += batchSize) {
        const batch = OFFLINE_PACK_URLS.slice(i, i + batchSize);
        await Promise.all(batch.map(async u => {
          try {
            const existing = await cache.match(u);
            if (existing) { ok++; }
            else {
              const res = await fetch(u);
              if (res && res.ok) { await cache.put(u, res); ok++; }
              else fail++;
            }
          } catch (_) { fail++; }
          done++;
          if (client && client.postMessage) client.postMessage({ type: 'OFFLINE_PROGRESS', done, total });
        }));
      }
      if (client && client.postMessage) client.postMessage({ type: 'OFFLINE_DONE', ok, fail, total });
    })());
  } else if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

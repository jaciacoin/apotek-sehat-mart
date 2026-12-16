// Service worker v5.6: tahan banting — instal tidak gagal karena 1 file, navigasi network-first + timeout, fallback cache/offline.
const VERSION = '5.14.0';
const CACHE = 'asm-' + VERSION;
const V = '?v=' + VERSION;
const CORE = ['./', './index.html', './manifest.json', './version.json', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './style.css' + V, './data.js' + V, './data4.js' + V, './data5.js' + V, './data51.js' + V, './data52.js' + V, './data53.js' + V, './data54.js' + V, './data55.js' + V, './data56.js' + V, './data57.js' + V, './data58.js' + V, './data510.js' + V, './data513.js' + V,
  './supabase-config.js' + V, './payment-config.js' + V, './backend.js' + V, './firebase-config.js' + V, './art.js' + V, './people.js' + V, './people3d.js' + V, './sprites3d/people3d.png' + V, './sprites3d/people3d_mask.png' + V, './sprites3d/people3d_meta.json' + V, './payment.js' + V, './game.js' + V];
const OFFLINE_HTML = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Apotek Sehat Mart</title><body style="font-family:sans-serif;background:#0b7a5a;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center"><div><h2>📴 Belum bisa dimuat</h2><p>Sambungkan internet sekali untuk mengunduh game, lalu buka lagi.</p><button onclick="location.reload()" style="font-size:18px;padding:10px 18px;border-radius:10px;border:0">Coba lagi</button></div></body>';
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // satu per satu: 1 file gagal TIDAK membatalkan instalasi SW (beda dengan addAll)
    await Promise.all(CORE.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (r.ok && !r.redirected) return c.put(u, r); }).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys(); await Promise.all(ks.filter(k => k.startsWith('asm-') && k !== CACHE).map(k => caches.delete(k)));
    if (self.registration.navigationPreload) { try { await self.registration.navigationPreload.enable(); } catch (err) {} }
    await self.clients.claim();
  })());
});
const timeout = (ms) => new Promise(r => setTimeout(() => r(null), ms));
async function shell() { const c = await caches.open(CACHE); return (await c.match('./')) || (await c.match('./index.html')) || (await caches.match('./index.html', { ignoreSearch: true })); }
async function onNavigate(e) {
  const net = (async () => {
    try {
      const pre = await e.preloadResponse; const res = pre || await fetch(e.request);
      if (res && res.ok && res.type === 'basic' && !res.redirected) { const c = await caches.open(CACHE); c.put('./', res.clone()); }
      return res;
    } catch (err) { return null; }
  })();
  e.waitUntil(net.then(() => {}));
  const first = await Promise.race([net, timeout(4000)]);
  if (first && (first.ok || first.type === 'opaqueredirect')) return first;
  const cached = await shell(); if (cached) return cached;
  const late = await net; if (late) return late;
  return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === 'https://www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; })));
    return;
  }
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') { e.respondWith(onNavigate(e)); return; }
  if (url.pathname.endsWith('version.json') || url.pathname.endsWith('sw.js')) {
    e.respondWith(fetch(req, { cache: 'no-store' }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || new Response('{}', { headers: { 'Content-Type': 'application/json' } }))));
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req); if (hit) return hit;
    try { const res = await fetch(req); if (res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; }
    catch (err) { const any = await caches.match(req, { ignoreSearch: true }); if (any) return any; throw err; }
  })());
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

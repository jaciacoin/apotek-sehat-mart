// Service worker: cache offline, versi baru = cache baru.
const VERSION = '5.5.0';
const CACHE = 'asm-' + VERSION;
const ASSETS = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './style.css?v=' + VERSION, './data.js?v=' + VERSION, './data4.js?v=' + VERSION, './data5.js?v=' + VERSION, './data51.js?v=' + VERSION, './data52.js?v=' + VERSION, './data53.js?v=' + VERSION, './data54.js?v=' + VERSION, './data55.js?v=' + VERSION, './data56.js?v=' + VERSION, './supabase-config.js?v=' + VERSION, './payment-config.js?v=' + VERSION, './backend.js?v=' + VERSION, './firebase-config.js?v=' + VERSION, './art.js?v=' + VERSION, './people.js?v=' + VERSION, './payment.js?v=' + VERSION, './game.js?v=' + VERSION];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === 'https://www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) { // SDK Firebase (versi terkunci) → cache agar bisa offline
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; })));
    return;
  }
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('version.json')) { // network-first untuk halaman
    e.respondWith(fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return res; })));
});

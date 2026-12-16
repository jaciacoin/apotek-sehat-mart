// Service worker v5.14.1: buka instan — app shell cache-first (tanpa menunggu jaringan), update di latar belakang.
// - Navigasi: index.html dari cache versi ini langsung; jaringan hanya dipakai bila cache kosong (timeout 3 dtk → halaman offline).
//   HTML baru disegarkan di latar HANYA bila versinya sama (meta game-version) agar tidak mencampur aset versi lain.
// - SW baru TIDAK merebut halaman yang sedang jalan: menunggu (waiting) → dipakai saat app dibuka lagi, atau saat pemain
//   mengetuk toast "Update siap". Pengecualian sekali: migrasi dari SW lama (≤5.14.0) langsung aktif agar perbaikan ini sampai.
// - Firebase SDK (gstatic) disimpan di cache terpisah per versi SDK → tidak diunduh ulang setiap update game.
// - File yang isinya sama dengan versi sebelumnya disalin dari cache lama (cek ETag) → update tidak mengunduh ulang semuanya.
// PENTING saat deploy: setiap perubahan index.html/aset WAJIB menaikkan VERSION di sini (dan ?v= di index.html).
const VERSION = '5.16.1';
const CACHE = 'asm-' + VERSION;
const FB_SDK = '10.14.1';
const FB_CACHE = 'asmfb-' + FB_SDK; // sengaja tidak berawalan 'asm-' → tidak ikut dihapus saat update game
const FB_FILES = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => 'https://www.gstatic.com/firebasejs/' + FB_SDK + '/' + f);
const V = '?v=' + VERSION;
const CORE = ['./', './manifest.json', './version.json', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './style.css' + V, './layout2.css' + V, './props3d.js' + V, './layout2.js' + V, './ui-bar.js' + V, './sprites3d/props3d.png' + V, './sprites3d/props3d_mask.png' + V, './sprites3d/props3d.json' + V, './data.js' + V, './data4.js' + V, './data5.js' + V, './data51.js' + V, './data52.js' + V, './data53.js' + V, './data54.js' + V, './data55.js' + V, './data56.js' + V, './data57.js' + V, './data58.js' + V, './data510.js' + V, './data513.js' + V, './data516.js' + V,
  './supabase-config.js' + V, './payment-config.js' + V, './backend.js' + V, './firebase-config.js' + V, './art.js' + V, './people.js' + V, './people3d.js' + V, './sprites3d/people3d.png' + V, './sprites3d/people3d_mask.png' + V, './sprites3d/people3d_meta.json' + V, './payment.js' + V, './game.js' + V, './life515.js' + V, './sprites3d/avatar515.png' + V, './sprites3d/avatar515_mask.png' + V, './sprites3d/avatar515.json' + V];
const OFFLINE_HTML = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Apotek Sehat Mart</title><body style="font-family:sans-serif;background:#0b7a5a;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center"><div><h2>📴 Belum bisa dimuat</h2><p>Sambungkan internet sekali untuk mengunduh game, lalu buka lagi.</p><button onclick="location.reload()" style="font-size:18px;padding:10px 18px;border-radius:10px;border:0">Coba lagi</button></div></body>';
const strip = u => { const x = new URL(u, self.registration.scope); x.search = ''; return x.href; };
const htmlVer = t => ((t || '').match(/name="game-version" content="([^"]+)"/) || [])[1] || '';

async function prevCaches() { return (await caches.keys()).filter(k => k.startsWith('asm-') && k !== CACHE); }
// file lama yang ETag-nya sama dengan server → salin saja (hemat kuota & waktu update)
async function reuseOrFetch(c, u, olds) {
  const req = new Request(u, { cache: u.includes('?v=') ? 'default' : 'no-cache' }); // aset ber-?v= boleh dari cache HTTP (baru saja diunduh halaman)
  if (u !== './') {
    for (const k of olds) {
      const oc = await caches.open(k); const hit = await oc.match(u, { ignoreSearch: true }); const et = hit && hit.headers.get('etag');
      if (!et) continue;
      try { const h = await fetch(new Request(u, { method: 'HEAD', cache: 'no-store' })); if (h.ok && h.headers.get('etag') === et) { await c.put(u, hit.clone()); return; } } catch (e) {}
      break;
    }
  }
  const r = await fetch(req); if (r.ok && !r.redirected) await c.put(u, r);
}
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const olds = await prevCaches();
    const c = await caches.open(CACHE);
    // satu per satu: 1 file gagal TIDAK membatalkan instalasi
    await Promise.all(CORE.map(u => reuseOrFetch(c, u, olds).catch(() => {})));
    try { const fc = await caches.open(FB_CACHE); await Promise.all(FB_FILES.map(async u => { if (!(await fc.match(u))) { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await fc.put(u, r); } }).map(p => p.catch(() => {}))); } catch (err) {}
    // migrasi sekali dari SW lama (≤5.14.0, network-first) → langsung aktif; halaman lama memuat ulang sendiri
    const legacy = olds.some(k => /^asm-(\d+)\.(\d+)\.(\d+)$/.test(k) && (() => { const m = k.match(/(\d+)\.(\d+)\.(\d+)/).slice(1).map(Number); return m[0] < 5 || (m[0] === 5 && (m[1] < 14 || (m[1] === 14 && m[2] === 0))); })());
    if (legacy) await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys(); await Promise.all(ks.filter(k => (k.startsWith('asm-') && k !== CACHE) || (k.startsWith('asmfb-') && k !== FB_CACHE)).map(k => caches.delete(k)));
    if (self.registration.navigationPreload) { try { await self.registration.navigationPreload.disable(); } catch (err) {} } // cache-first: preload hanya membuang kuota
    await self.clients.claim();
  })());
});
const timeout = (ms) => new Promise(r => setTimeout(() => r(null), ms));
async function shell() { const c = await caches.open(CACHE); return (await c.match('./')) || (await c.match('./index.html')); }
async function refreshShell() { // stale-while-revalidate, hanya untuk HTML versi yang sama
  try {
    const res = await fetch('./', { cache: 'no-cache' }); if (!res.ok || res.redirected) return;
    const t = await res.clone().text(); if (htmlVer(t) !== VERSION) return;
    await (await caches.open(CACHE)).put('./', res);
  } catch (err) {}
}
async function onNavigate(e) {
  const cached = await shell();
  if (cached) { e.waitUntil(refreshShell()); return cached; }
  // belum ada cache (SW baru saja terpasang / cache dihapus): jaringan dengan batas waktu
  const net = fetch(e.request).then(res => { if (res && res.ok && res.type === 'basic' && !res.redirected) { const cp = res.clone(); caches.open(CACHE).then(c => c.put('./', cp)); } return res; }).catch(() => null);
  const first = await Promise.race([net, timeout(3000)]);
  if (first) return first;
  const any = await caches.match('./', { ignoreSearch: true }); if (any) return any;
  const late = await Promise.race([net, timeout(9000)]); if (late) return late;
  return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === 'https://www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { if (res.ok) { const cp = res.clone(); caches.open(url.pathname.includes('/' + FB_SDK + '/') ? FB_CACHE : CACHE).then(c => c.put(req, cp)); } return res; })));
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

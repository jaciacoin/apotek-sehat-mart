// Apotek Sehat Mart v3 — 2.5D canvas, plain JS, tanpa build step.
// Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.
(() => {
'use strict';
const GAME_VERSION = '3.0.0';
window.GAME_VERSION = GAME_VERSION;
const W = 1280, H = 720;
const D = window.GAME_DATA, P = window.People, A = window.Art;
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const SAVE_KEY = 'apotekSehatMart_v3', OLD_KEYS = ['apotekSehatMart_v2', 'apotekSehatMart_v1'];
const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rp = n => (n < 0 ? '-Rp' : 'Rp') + String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const rpShort = n => n >= 1e6 ? 'Rp' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',') + ' jt' : rp(n);
const rpTag = n => n >= 1000 ? 'Rp' + Math.round(n / 1000) + 'rb' : 'Rp' + n;
const prodById = Object.fromEntries(D.products.map(p => [p.id, p]));
const catById = Object.fromEntries(D.categories.map(c => [c.id, c]));
const look = id => D.looks[id] || ['box', '#90a4ae'];
const img = (id, cls = '') => `<img class="pimg ${cls}" src="${A.cardImage(id, catById[prodById[id].cat].box[0] + '55')}" alt="">`;

// ---------- SUARA ----------
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, dur, type = 'sine', vol = 0.15, delay = 0, f2) {
  if (S.muted) return; const a = audio(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
const SFX = {
  ding: () => { tone(1568, 0.12, 'triangle', 0.18); tone(2093, 0.35, 'triangle', 0.15, 0.08); },
  chime: () => { tone(659, 0.25, 'sine', 0.1); tone(880, 0.25, 'sine', 0.1, 0.12); tone(1175, 0.4, 'sine', 0.1, 0.24); },
  ok: () => { tone(523, 0.12, 'sine', 0.15); tone(659, 0.12, 'sine', 0.15, 0.1); tone(784, 0.25, 'sine', 0.15, 0.2); },
  err: () => { tone(300, 0.18, 'square', 0.08, 0, 180); tone(180, 0.3, 'square', 0.08, 0.18, 120); },
  pop: () => tone(880, 0.08, 'sine', 0.12, 0, 1320),
  click: () => tone(1000, 0.04, 'square', 0.04),
  level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.14, i * 0.1))
};

// ---------- SIMPAN / MUAT ----------
const batches = day => [{ q: rint(4, 6), ed: day + rint(2, 4) }, { q: rint(5, 8), ed: day + rint(6, 12) }];
function freshStock(day) { const st = {}; D.products.forEach(p => st[p.id] = batches(day)); return st; }
function defaultState() {
  return { v: 3, cash: 1500000, diamonds: 20, xp: 0, level: 1, rep: 50, day: 1, shelves: 4,
    theme: 'standar', ownedThemes: ['standar'], vehicle: null, ownedVehicles: [],
    stock: freshStock(1), ratings: [], reviews: [], members: 0, muted: false,
    starterBought: false, tutorialDone: false, totalServed: 0, notice: null };
}
function sanitize(m) {
  D.products.forEach(p => { if (!Array.isArray(m.stock[p.id])) m.stock[p.id] = batches(m.day); });
  m.ownedThemes = (m.ownedThemes || ['standar']).filter(t => D.themes.some(x => x.id === t)); if (!m.ownedThemes.includes('standar')) m.ownedThemes.unshift('standar');
  if (!m.ownedThemes.includes(m.theme)) m.theme = 'standar';
  m.ownedVehicles = (m.ownedVehicles || []).filter(v => D.vehicles.some(x => x.id === v)); if (!m.ownedVehicles.includes(m.vehicle)) m.vehicle = null;
  m.shelves = Math.min(10, Math.max(4, m.shelves || 4)); m.v = 3; return m;
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 3) return sanitize(Object.assign(defaultState(), s)); } catch (e) {}
  try { // migrasi v2 → v3
    const o = JSON.parse(localStorage.getItem(OLD_KEYS[0]));
    if (o && o.v === 2) { const m = sanitize(Object.assign(defaultState(), o, { stock: Object.assign(freshStock(o.day || 1), o.stock || {}) })); m.tutorialDone = false;
      m.notice = 'Game diperbarui ke v3: tampilan 2.5D, rak lebih lengkap, upselling produk pendamping & mode layar penuh. Progres v2 kamu tetap aman.'; localStorage.removeItem(OLD_KEYS[0]); return m; }
  } catch (e) {}
  try { // migrasi v1 (koin) → v3
    const o = JSON.parse(localStorage.getItem(OLD_KEYS[1]));
    if (o && o.stock) { const d = defaultState(); Object.assign(d, { level: o.level || 1, rep: o.rep ?? 50, day: o.day || 1, diamonds: o.diamonds || 20, shelves: o.shelves, ownedThemes: o.ownedThemes, theme: o.theme, ownedVehicles: o.ownedVehicles, vehicle: o.vehicle });
      d.cash = 1500000 + (d.level - 1) * 250000; d.stock = freshStock(d.day); sanitize(d);
      d.notice = 'Simpanan versi lama dipindahkan: level, hari, permata, rak, tema & kendaraan tetap. Uang kini Rupiah dan stok diisi ulang.'; localStorage.removeItem(OLD_KEYS[1]); return d; }
  } catch (e) {}
  return defaultState();
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
let S = load();

// ---------- STOK (FEFO) ----------
const qty = id => S.stock[id].reduce((s, b) => s + b.q, 0);
const expiredQty = id => S.stock[id].filter(b => b.ed < S.day).reduce((s, b) => s + b.q, 0);
const nextBatch = id => S.stock[id].filter(b => b.q > 0).sort((a, b) => a.ed - b.ed)[0];
function take(id, n) { let exp = 0; const bs = S.stock[id].sort((a, b) => a.ed - b.ed); for (const b of bs) { if (n <= 0) break; const k = Math.min(n, b.q); b.q -= k; n -= k; if (b.ed < S.day) exp += k; } S.stock[id] = bs.filter(b => b.q > 0); return exp; }
function addStock(id, n) { S.stock[id].push({ q: n, ed: S.day + rint(5, 12) }); }
function removeExpired(id) { const n = expiredQty(id); S.stock[id] = S.stock[id].filter(b => b.ed >= S.day); return n; }
function edLabel(id) {
  const b = nextBatch(id); if (!b) return '<span class="ed none">Habis</span>';
  const d = b.ed - S.day;
  if (d < 0) return '<span class="ed bad">KEDALUWARSA</span>';
  if (d <= 1) return `<span class="ed warn">ED ${d === 0 ? 'hari ini' : 'besok'}</span>`;
  return `<span class="ed">ED ${d} hari lagi</span>`;
}
const catQty = c => D.products.filter(p => p.cat === c).reduce((s, p) => s + qty(p.id), 0);
const catExpired = c => D.products.filter(p => p.cat === c).some(p => expiredQty(p.id) > 0);

// ---------- LAYAR: skala, safe-area, DPR, layar penuh ----------
let K = 1; // resolusi canvas per unit game
const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(probe);
function fit() {
  const g = $('#game'), vv = window.visualViewport;
  const vw = vv ? vv.width : innerWidth, vh = vv ? vv.height : innerHeight;
  const cs = getComputedStyle(probe), ins = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
  const aw = vw - ins.l - ins.r, ah = vh - ins.t - ins.b, sc = Math.min(aw / W, ah / H);
  g.style.transform = `scale(${sc})`; g.style.left = (ins.l + (aw - W * sc) / 2) + 'px'; g.style.top = (ins.t + (ah - H * sc) / 2) + 'px';
  g.dataset.scale = sc;
  const k = Math.max(0.6, Math.min(2, sc * Math.min(2, window.devicePixelRatio || 1)));
  if (Math.abs(k - K) > 0.01 || cv.width !== Math.round(W * k)) { K = k; cv.width = Math.round(W * K); cv.height = Math.round(H * K); spriteCache.clear(); staticKey = ''; }
  window.scrollTo(0, 0);
}
addEventListener('resize', fit); if (window.visualViewport) visualViewport.addEventListener('resize', fit);
addEventListener('orientationchange', () => setTimeout(fit, 250));
document.addEventListener('fullscreenchange', () => setTimeout(fit, 100)); document.addEventListener('webkitfullscreenchange', () => setTimeout(fit, 100));
document.addEventListener('touchmove', e => { if (!e.target.closest('.box')) e.preventDefault(); }, { passive: false });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
const isStandalone = () => matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isTouch = () => 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const isIOS = () => /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
async function toggleFullscreen() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} return; }
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!req) { homeHint(true); return; }
  try { const r = req.call(el, { navigationUI: 'hide' }); if (r && r.then) await r; } catch (e) { homeHint(true); return; }
  try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {}
  setTimeout(fit, 200);
}
function homeHint(force) {
  if (!force && (localStorage.getItem('asm_home_hint') || isStandalone() || !isTouch())) return false;
  localStorage.setItem('asm_home_hint', '1');
  modal(`<h2>📲 Main layar penuh</h2>
    <p>${isIOS() ? 'Di iPhone/iPad, browser tidak mendukung tombol layar penuh.' : 'Tombol ⛶ di kanan atas membuat game layar penuh.'} Supaya benar-benar penuh tanpa bilah alamat, <b>tambahkan game ke Layar Utama</b>:</p>
    <div class="card"><b>iPhone (Safari):</b> ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas) → <b>Tambahkan ke Layar Utama</b> → buka dari ikon <b>Apotek Mart</b>.</div>
    <div class="card"><b>Android (Chrome):</b> ketuk menu <b>⋮</b> → <b>Tambahkan ke layar utama</b> / <b>Instal aplikasi</b>. Setelah dibuka dari ikon, game otomatis layar penuh & miring.</div>
    <p class="muted">Bisa dimainkan offline setelah dibuka sekali.</p>
    <div class="row end"><button class="btn" id="x">Mengerti</button></div>`);
  bindClose(); return true;
}
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const hadController = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.register('./sw.js?v=' + GAME_VERSION).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
}

// ---------- LAYOUT 2.5D (proyeksi kabinet: belakang = ke atas & sedikit ke kanan) ----------
const TOP = 56, WALL_B = 150, BOTTOM = 654, SKEW = 0.4;
const SH = { w: 130, depth: 35, h: 95, dx: 14 };
const DOOR = { x: 46, y: 612 };
const AISLE = [298, 478];
const CORR_X = 905;
const COUNTER = { x: 960, y0: 192, y1: 225, w: 290, h: 46 };
const KASIR = { x: 1000, y0: 440, y1: 475, w: 240, h: 46 };
function shelfRect(i) { const row = i < 5 ? 0 : 1, col = i % 5, y0 = row ? 385 : 215; return { x: 90 + col * 160, y0, y1: y0 + SH.depth, w: SH.w, h: SH.h, row }; }
const shelfCat = i => D.shelfOrder[i];
const unlockedCats = () => [...new Set(D.shelfOrder.slice(0, S.shelves))];
const kasirQueuePos = i => ({ x: 1100 - i * 50, y: 606 });
const counterQueuePos = i => ({ x: 1110 - i * 50, y: 345 });

// ---------- HARI ----------
const WEATHER = { cerah: { icon: '☀️', name: 'Cerah' }, hujan: { icon: '🌧️', name: 'Musim hujan — flu meningkat' }, panas: { icon: '🥵', name: 'Panas terik — minuman laris' } };
const MISSIONS = [
  { key: 'served', text: n => `Layani ${n} pelanggan`, n: () => rint(10, 16), reward: { cash: 150000 } },
  { key: 'rxOk', text: n => `Resep tepat ${n}x`, n: () => rint(2, 3), reward: { diamonds: 2 } },
  { key: 'swOk', text: n => `Swamedikasi/rujukan tepat ${n}x`, n: () => rint(2, 4), reward: { cash: 120000 } },
  { key: 'referOk', text: () => 'Rujuk 1 kasus bahaya dengan benar', n: () => 1, reward: { diamonds: 2 } },
  { key: 'promoSold', text: n => `Jual ${n} produk promo`, n: () => rint(4, 7), reward: { cash: 100000 } },
  { key: 'newMembers', text: n => `Dapatkan ${n} member baru`, n: () => 2, reward: { cash: 100000 } },
  { key: 'upAccepted', text: n => `Upsell produk pendamping diterima ${n}x`, n: () => rint(2, 4), reward: { cash: 150000 } },
  { key: 'expRemoved', text: () => 'Buang produk kedaluwarsa dari rak', n: () => 1, reward: { cash: 80000 } }
];
let day, customers, floats, flies, paused = false, lastT = 0, spawnT = 2, nextId = 1, delivery, doorOpen = 0;
const staff = { apoteker: P.make('apoteker'), kasir: P.make('kasir') };
function newDay() {
  if (delivery && delivery.busy > 0) S.cash += delivery.reward;
  const w = S.day === 1 ? 'cerah' : pick(['cerah', 'cerah', 'hujan', 'hujan', 'panas']);
  const promoCat = pick(unlockedCats());
  const hasExp = D.products.some(p => expiredQty(p.id) > 0);
  let pool = shuffle(MISSIONS.filter(m => m.key !== 'expRemoved' || hasExp));
  if (!pool.slice(0, 3).some(m => m.key === 'upAccepted') && Math.random() < 0.6) pool = [MISSIONS.find(m => m.key === 'upAccepted'), ...pool.filter(m => m.key !== 'upAccepted')];
  day = { t: 0, len: 150, ended: false, reportShown: false, income: 0, spent: 0, served: 0, rxOk: 0, rxBad: 0, swOk: 0, swBad: 0, referOk: 0,
    lost: 0, repStart: S.rep, delivered: 0, promoSold: 0, newMembers: 0, expRemoved: 0, expiredSold: 0, upOffered: 0, upAccepted: 0, upRevenue: 0,
    weather: w, promoCat, rushShown: false, todayReviews: [],
    missions: pool.slice(0, 3).map(m => { const n = m.n(); return { key: m.key, n, text: m.text(n), reward: m.reward, done: false }; }) };
  customers = []; floats = []; flies = []; spawnT = 1.5;
  delivery = { orders: makeOrders(), busy: 0, current: null };
}
function makeOrders() {
  const v = D.vehicles.find(v => v.id === S.vehicle); if (!v) return [];
  const names = ['Bu Ani (Perum Melati)', 'Pak Rahmat (Jl. Kenanga)', 'Kak Dina (Kos Mawar)', 'Klinik Sehati', 'Bu Siti (Gg. Anggrek)', 'Pak Eko (Ruko Baru)'];
  const cats = unlockedCats(); const out = [];
  for (let i = 0; i < v.orders; i++) { const items = {}; for (let k = 0, n = rint(2, 4); k < n; k++) { const p = pick(D.products.filter(p => cats.includes(p.cat) && p.id !== 'tensi')); items[p.id] = (items[p.id] || 0) + 1; } out.push({ name: pick(names), items, done: false }); }
  return out;
}
const isRush = () => day.t > 62 && day.t < 88;
function clockText() { const m = 8 * 60 + Math.min(1, day.t / day.len) * 13 * 60; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60 / 15) * 15).padStart(2, '0'); }

// ---------- PELANGGAN ----------
function spawnCustomer(force) {
  if (customers.length >= 10) return;
  const r = Math.random(), swRate = day.weather === 'hujan' ? 0.27 : 0.19;
  const type = force || (r < 1 - 0.2 - swRate ? 'shop' : r < 0.8 ? 'rx' : 'sw');
  const c = { id: nextId++, type, x: -30, y: DOOR.y, path: [], state: 'enter', patience: 0, maxPatience: 34, items: [], wait: 0, phase: Math.random() * 6, reach: 0, member: Math.random() < Math.min(0.6, 0.2 + S.members * 0.01) };
  if (type === 'shop') {
    c.look = P.random(); c.vip = Math.random() < 0.08; if (c.vip) c.maxPatience = 20;
    let s = Math.floor(Math.random() * S.shelves);
    const idx = cat => [...Array(S.shelves).keys()].filter(i => shelfCat(i) === cat);
    if (idx(day.promoCat).length && Math.random() < 0.3) s = pick(idx(day.promoCat));
    if (day.weather === 'panas' && idx('minuman').length && Math.random() < 0.3) s = pick(idx('minuman'));
    if (day.weather === 'hujan' && Math.random() < 0.25) s = 0;
    const sr = shelfRect(s); c.shelf = s; c.toPick = c.vip ? rint(3, 5) : rint(1, 3);
    c.path = [{ x: DOOR.x, y: DOOR.y }, { x: DOOR.x, y: AISLE[sr.row] }, { x: sr.x + sr.w / 2 + rnd(-30, 30), y: AISLE[sr.row] + rnd(-4, 4) }];
  } else {
    if (type === 'rx') { c.case = pick(D.prescriptions); c.look = P.random(); c.patient = pick(['Ny. Rahma, 42 th', 'Tn. Bagus, 51 th', 'Ny. Fitri, 30 th', 'Tn. Haris, 63 th', 'Ny. Ratna, 47 th', 'Tn. Yusuf, 39 th']); }
    else { const pool = D.complaints.flatMap(cs => Array(day.weather === 'hujan' && cs.tag === 'flu' ? 3 : day.weather === 'panas' && cs.tag === 'panas' ? 3 : 1).fill(cs)); c.case = pick(pool); c.look = P.make(c.case.look); }
    c.path = [{ x: DOOR.x, y: DOOR.y }, { x: DOOR.x, y: AISLE[0] }, { x: CORR_X, y: AISLE[0] }];
    c.state = 'toCounter';
  }
  customers.push(c);
}
function pickOne(c) { // pelanggan mengambil 1 barang dari rak (FEFO)
  const cats = [shelfCat(c.shelf), shelfCat(c.shelf), ...shuffle(unlockedCats()).slice(0, 1)];
  const pool = D.products.filter(p => cats.includes(p.cat) && p.cat !== 'keras' && qty(p.id) > 0 && (p.id !== 'tensi' || Math.random() < 0.12));
  if (!pool.length) return false;
  const p = pick(pool), exp = take(p.id, 1); c.items.push({ id: p.id, exp });
  const sr = shelfRect(c.shelf);
  flies.push({ id: p.id, x0: Math.min(sr.x + sr.w - 10, Math.max(sr.x + 10, c.x + rnd(-10, 10))), y0: sr.y1 - rnd(20, 70), x1: c.x - 14, y1: c.y - 30, t: 0 });
  c.reach = 0.35; return true;
}
function leave(c, mood) {
  c.state = 'leave'; c.mood = mood; const pts = [];
  if (c.x > CORR_X - 10) pts.push({ x: CORR_X, y: c.y }, { x: CORR_X, y: 636 }); else pts.push({ x: DOOR.x, y: c.y });
  pts.push({ x: DOOR.x, y: 636 }, { x: -40, y: 636 }); c.path = pts;
}
const queueOf = kind => customers.filter(c => c.state === kind).sort((a, b) => a.qAt - b.qAt);
function updateCustomers(dt) {
  for (const c of customers) {
    if (c.reach > 0) c.reach -= dt;
    if (c.path.length) {
      c.phase += dt * 10;
      const p = c.path[0], dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy), sp = (c.look.cane ? 120 : 165) * dt;
      if (d <= sp) { c.x = p.x; c.y = p.y; c.path.shift(); } else { c.x += dx / d * sp; c.y += dy / d * sp; }
      continue;
    }
    if (c.state === 'enter') { c.state = 'browse'; c.wait = rnd(0.6, 1.0); }
    else if (c.state === 'browse') {
      c.wait -= dt;
      if (c.wait <= 0) {
        if (c.items.length < c.toPick && pickOne(c)) { c.wait = rnd(0.6, 0.9); staticDirty(); }
        else if (!c.items.length) { float(c.x, c.y - 80, 'Stok habis! 😞', '#d84343'); changeRep(-2); rate(2, c); day.lost++; leave(c, 'sad'); }
        else { c.state = 'kasir'; c.qAt = performance.now() + Math.random(); c.path = [{ x: CORR_X, y: c.y }, { x: CORR_X, y: 606 }]; }
      }
    } else if (c.state === 'toCounter') { c.state = 'counter'; c.qAt = performance.now() + Math.random(); }
    if (c.state === 'kasir' || c.state === 'counter') {
      const q = queueOf(c.state), i = q.indexOf(c), pos = c.state === 'kasir' ? kasirQueuePos(i) : counterQueuePos(i);
      if (Math.abs(pos.x - c.x) > 2 || Math.abs(pos.y - c.y) > 2) c.path = [pos];
      else { c.patience += dt; if (c.patience > c.maxPatience) { float(c.x, c.y - 90, 'Kelamaan! 😠', '#d84343'); changeRep(-3); rate(1, c, 'Ditinggal nunggu lama, kecewa.'); day.lost++; SFX.err(); if (c.type === 'shop') c.items.forEach(i => addStock(i.id, 1)); leave(c, 'angry'); } }
    }
  }
  customers = customers.filter(c => !(c.state === 'leave' && !c.path.length));
  for (const f of flies) f.t += dt / 0.4; flies = flies.filter(f => f.t < 1);
}
function staticDirty() { /* sprite rak dihitung ulang otomatis dari tanda tangan stok */ }

// ---------- REWARD / STATUS ----------
function float(x, y, text, color = '#0b7a5a') { floats.push({ x, y, text, color, t: 0 }); }
function earn(n, x, y) { S.cash += n; day.income += n; if (x != null) float(x, y, '+' + rp(n), '#b07d00'); }
const xpNeed = l => Math.round(80 + l * 60);
function addXP(n) { S.xp += n; while (S.xp >= xpNeed(S.level)) { S.xp -= xpNeed(S.level); S.level++; S.diamonds += 5; S.cash += 100000; float(640, 330, `NAIK LEVEL ${S.level}! +5 💎 +Rp100.000`, '#7b1fa2'); SFX.level(); } }
function changeRep(n) { S.rep = Math.max(0, Math.min(100, S.rep + n)); }
function rate(stars, c, text) {
  S.ratings.push(stars); if (S.ratings.length > 40) S.ratings.shift();
  if (Math.random() < 0.5 || stars <= 2 || text) {
    const rv = { stars, text: text || pick(D.reviews[stars]), name: c && c.case && c.case.who ? c.case.who.split(',')[0] : pick(['Rina', 'Dodi', 'Sinta', 'Agus', 'Maya', 'Fajar', 'Lina', 'Hadi']), day: S.day };
    S.reviews.unshift(rv); S.reviews = S.reviews.slice(0, 30); day.todayReviews.push(rv);
  }
}
const avgRating = () => S.ratings.length ? S.ratings.reduce((a, b) => a + b, 0) / S.ratings.length : 4;
function checkMissions() {
  for (const m of day.missions) if (!m.done && day[m.key] >= m.n) {
    m.done = true; if (m.reward.cash) S.cash += m.reward.cash; if (m.reward.diamonds) S.diamonds += m.reward.diamonds;
    float(640, 300, `🎯 Misi selesai! ${m.reward.cash ? '+' + rp(m.reward.cash) : '+' + m.reward.diamonds + ' 💎'}`, '#6a1b9a'); SFX.level();
  }
}
const price = id => Math.round(prodById[id].sell * (prodById[id].cat === day.promoCat ? 0.85 : 1) / 100) * 100;

// ---------- KASIR ----------
function checkout() {
  const q = queueOf('kasir').filter(c => !c.path.length); if (!q.length) return;
  const c = q[0], good = c.items.filter(i => !i.exp), bad = c.items.filter(i => i.exp);
  let total = good.reduce((s, i) => s + price(i.id), 0); if (c.vip) total = Math.round(total * 1.2 / 100) * 100;
  day.promoSold += good.filter(i => prodById[i.id].cat === day.promoCat).length;
  if (bad.length) { changeRep(-8); day.expiredSold += bad.length; rate(1, c, 'Dapat barang KEDALUWARSA! 😡'); SFX.err(); float(c.x, c.y - 110, `⚠️ ${bad.length} barang KEDALUWARSA! Reputasi -8`, '#d84343'); }
  else { changeRep(c.vip ? 2 : 1); rate(c.vip || avgRating() > 4 ? 5 : rint(4, 5), c); }
  if (total) { earn(total, c.x, c.y - 90); SFX.ding(); }
  if (c.member) float(c.x + 40, c.y - 60, `💳 +${Math.floor(total / 10000)} poin`, '#1565c0');
  else if (!bad.length && Math.random() < 0.18) { S.members++; day.newMembers++; float(c.x + 40, c.y - 60, '💳 Daftar member!', '#1565c0'); }
  addXP(3 + c.items.length + (c.vip ? 5 : 0)); day.served++; S.totalServed++; leave(c, bad.length ? 'angry' : 'happy'); checkMissions();
}

// ---------- AMBIL OBAT: DRAG KE KERANJANG ----------
function openCounter() { const q = queueOf('counter').filter(c => !c.path.length); if (q.length) pickingModal(q[0]); }
function cardHtml(id, reserved = 0) {
  const p = prodById[id], q = qty(id) - reserved;
  return `<div class="pcard ${q <= 0 ? 'empty' : ''}" data-id="${id}">${img(id)}
    <div class="pname">${p.name}</div><div class="pgen">${p.gen} · ${p.unit}</div>
    <div class="pmeta"><span>${rp(price(id))}</span><span>Stok ${q}</span></div>${edLabel(id)}</div>`;
}
function bagHtml(bag, hint) {
  const ids = Object.keys(bag);
  if (!ids.length) return `<div class="drophint">⬇️ ${hint}</div>`;
  return ids.map(id => `<div class="bitem">${img(id, 'mini')}<span class="bname">${prodById[id].name}</span>
    <span class="qty"><button data-m="${id}">−</button><b>${bag[id]}</b><button data-p="${id}">+</button><button data-x="${id}" class="x">✕</button></span></div>`).join('')
    + `<div class="btotal">Total: <b>${rp(ids.reduce((s, id) => s + price(id) * bag[id], 0))}</b></div>`;
}
function bindBag(bag, rerender) {
  $$('[data-p]').forEach(b => b.onclick = () => { const id = b.dataset.p; if (qty(id) - bag[id] > 0) bag[id]++; else SFX.err(); rerender(); });
  $$('[data-m]').forEach(b => b.onclick = () => { const id = b.dataset.m; if (--bag[id] <= 0) delete bag[id]; rerender(); });
  $$('[data-x]').forEach(b => b.onclick = () => { delete bag[b.dataset.x]; rerender(); });
}
function pickingModal(c) {
  const isRx = c.type === 'rx', cs = c.case;
  let cards;
  if (isRx) {
    const others = shuffle(D.products.filter(p => p.cat === 'keras' && !cs.ok.includes(p.id) && p.id !== cs.lasa)).slice(0, 6 - cs.ok.length - 1);
    cards = shuffle([...cs.ok, cs.lasa, ...others.map(p => p.id)]);
  } else {
    const need = (cs.need || []).flat();
    const pool = D.products.filter(p => p.cat !== 'keras' && !need.includes(p.id) && (p.cat === 'obat' || unlockedCats().includes(p.cat)) && p.id !== 'tensi');
    const ob = shuffle(pool.filter(p => p.cat === 'obat')).slice(0, 3).map(p => p.id), ot = shuffle(pool.filter(p => p.cat !== 'obat')).slice(0, 3).map(p => p.id);
    cards = cs.need === null ? shuffle([...ob, ...ot, ...shuffle(D.products.filter(p => p.cat === 'keras')).slice(0, 2).map(p => p.id)]) : shuffle([...need, ...ob, ...ot]).slice(0, 8);
    need.forEach(id => { if (!cards.includes(id)) cards[Math.floor(Math.random() * cards.length)] = id; });
  }
  const basket = {}; let rule = -1;
  const ruleOpts = isRx ? shuffle([{ label: cs.rule, ok: true }, ...cs.wrong.map(w => ({ label: w, ok: false }))]) : [];
  const head = isRx ? `<div class="resep">dr. Sinta Lestari (fiktif)<br><b>R/ ${cs.r}</b><br><b>${cs.s}</b><br><span style="font-size:15px">Pro: ${c.patient}</span></div><button class="btn sec small" id="abbr">📖 Kamus singkatan</button>`
    : `<div class="complaint"><b>${cs.who}</b><br>“${cs.text}”</div><div class="muted">Cek umur, kehamilan & tanda bahaya sebelum memberi obat bebas.</div>`;
  function render() {
    modal(`<div class="pick">
      <div class="pleft"><h2>${isRx ? '📄 Resep' : '💬 Keluhan'}</h2>${head}
        ${isRx ? `<h3>Etiket aturan pakai</h3>${ruleOpts.map((o, i) => `<button class="opt small ${rule === i ? 'sel' : ''}" data-r="${i}">${o.label}</button>`).join('')}` : ''}</div>
      <div class="pmid"><h3>${isRx ? 'Rak obat resep (belakang meja)' : 'Ambil dari rak'}</h3><div class="pgrid">${cards.map(id => cardHtml(id, basket[id] || 0)).join('')}</div></div>
      <div class="pright"><h3>🧺 Keranjang</h3><div id="basket" class="basket drop">${bagHtml(basket, 'Tarik (drag) produk ke sini')}</div>
        <button class="btn" id="give" ${!Object.keys(basket).length || (isRx && rule < 0) ? 'disabled' : ''}>✅ Serahkan</button>
        ${isRx ? '<button class="btn sec small" id="cant">❌ Tidak bisa dilayani</button>' : '<button class="btn warn" id="refer">🏥 Rujuk ke dokter</button>'}</div></div>`, true);
    $$('.pcard').forEach(el => makeDraggable(el, '#basket', id => { if (qty(id) - (basket[id] || 0) > 0) { basket[id] = (basket[id] || 0) + 1; SFX.pop(); render(); } else SFX.err(); }));
    bindBag(basket, render);
    $$('[data-r]').forEach(b => b.onclick = () => { rule = +b.dataset.r; SFX.click(); render(); });
    if ($('#abbr')) $('#abbr').onclick = () => alertAbbr(render);
    $('#give').onclick = () => finish('give');
    if ($('#refer')) $('#refer').onclick = () => finish('refer');
    if ($('#cant')) $('#cant').onclick = () => finish('cant');
  }
  function finish(action) {
    let exp = 0, paid = 0; const given = Object.entries(basket);
    if (action === 'give') given.forEach(([id, n]) => { exp += take(id, n); paid += price(id) * n; });
    let rep = 0, xp = 2, msg, ok = false, detail = '';
    if (isRx) {
      if (action === 'cant') { rep = -2; msg = '😕 Pasien pulang tanpa obat.'; }
      else {
        const goodIds = given.filter(([id]) => cs.ok.includes(id)), wrongIds = given.filter(([id]) => !cs.ok.includes(id));
        const qOk = goodIds.length === 1 && goodIds[0][1] === cs.qty, rOk = ruleOpts[rule] && ruleOpts[rule].ok;
        if (wrongIds.length) { rep = -5; xp = 3; msg = `❌ Ada obat yang SALAH: ${wrongIds.map(([id]) => prodById[id].name).join(', ')}`; paid = Math.round(paid * 0.5); }
        else if (qOk && rOk) { rep = 3; xp = 20; ok = true; paid += 5000; msg = '🎉 Sempurna! Obat, jumlah & etiket benar (+jasa resep Rp5.000)'; if (goodIds[0][0].startsWith('g_')) msg += ' · hemat pakai generik 👍'; }
        else { rep = -1; xp = 8; msg = !qOk ? `⚠️ Jumlahnya kurang tepat (resep minta ${cs.qty} ${prodById[cs.ok[0]].unit.split(' ')[0]})` : '⚠️ Obat benar, tapi etiket salah.'; }
      }
      detail = `Benar: <b>${cs.ok.map(id => prodById[id].name).join(' / ')}</b> × ${cs.qty}, etiket “${cs.rule}”. <span class="muted">${prodById[cs.lasa].name} = obat mirip nama (LASA).</span>`;
      if (ok) day.rxOk++; else day.rxBad++;
    } else {
      if (cs.need === null) {
        if (action === 'refer') { ok = true; rep = 4; xp = 25; msg = '🏥 Tepat! Kasus ini harus dirujuk.'; day.referOk++; }
        else { rep = cs.redflag ? -8 : -4; xp = 3; msg = '❌ Seharusnya DIRUJUK ke dokter, bukan diberi produk!'; }
      } else if (action === 'refer') { rep = -1; xp = 5; msg = '🙂 Aman, tapi sebenarnya bisa swamedikasi.'; }
      else {
        const ids = given.map(([id]) => id), slotsOk = cs.need.every(slot => slot.some(id => ids.includes(id))), extra = ids.filter(id => !cs.need.flat().includes(id));
        if (slotsOk && !extra.length) { ok = true; rep = 2; xp = 15; msg = '🎉 Saran & produk tepat!'; }
        else if (slotsOk) { xp = 8; msg = `⚠️ Produk utama benar, tapi ada yang tidak perlu: ${extra.map(id => prodById[id].name).join(', ')}`; }
        else { rep = -3; xp = 3; msg = '❌ Produknya kurang tepat.'; paid = Math.round(paid * 0.5); }
      }
      detail = (cs.need ? `Yang tepat: <b>${cs.need.map(s => s.map(id => prodById[id].name).join(' / ')).join(' + ')}</b>. ` : '') + cs.explain;
      if (ok) day.swOk++; else day.swBad++;
    }
    if (exp) { rep -= 8; day.expiredSold += exp; msg += ` · ⚠️ ${exp} unit KEDALUWARSA ikut diserahkan! (-8)`; }
    if (paid > 0) earn(paid, c.x, c.y - 90);
    addXP(xp); changeRep(rep); day.served++; S.totalServed++;
    rate(exp ? 1 : ok ? 5 : rep < -3 ? 1 : 3, c, exp ? 'Dapat barang KEDALUWARSA! 😡' : !ok && rep <= -5 ? 'Obatnya salah, bahaya!' : null);
    (ok && !exp ? SFX.ok : SFX.err)(); checkMissions();
    const result = { msg, detail, line: `${paid ? '+' + rp(paid) + ' · ' : ''}+${xp} XP · Reputasi ${rep >= 0 ? '+' : ''}${rep}`, ok: ok && !exp };
    if (action === 'cant') { leave(c, 'sad'); showResult(result); } else upsellModal(c, result);
  }
  render();
}
function showResult(r) {
  modal(`<h2>${r.msg}</h2><div class="card">${r.detail}</div><p>${r.line}</p><div class="disc">Game ini hiburan/edukasi, bukan acuan medis.</div><div class="row end"><button class="btn" id="ok">Lanjut</button></div>`);
  $('#ok').onclick = closeModal;
}

// ---------- UPSELLING PRODUK PENDAMPING ----------
const BUDGET = { mahasiswa: 60000, pemuda: 70000, anak: 40000, ibu_hijab: 130000, ibu_bayi: 130000, hamil: 120000, bapak_kantor: 250000, nenek: 160000, kakek: 160000 };
function relevantFor(c) {
  const rel = new Set(c.case.up || []);
  if (c.look.type === 'kakek' || c.look.type === 'nenek') { rel.add('dvita'); rel.add('kalsifit'); }
  return rel;
}
function upsellModal(c, result) {
  const cs = c.case, unsafe = c.type === 'sw' && cs.need === null && cs.redflag;
  const rel = relevantFor(c), cats = unlockedCats();
  const okCat = id => cats.includes(prodById[id].cat) && prodById[id].cat !== 'keras';
  let cands = [...rel].filter(okCat);
  D.generalUpsell.filter(okCat).forEach(id => cands.push(id));
  shuffle(D.products.filter(p => okCat(p.id) && p.id !== 'tensi')).forEach(p => cands.push(p.id));
  cands = shuffle([...new Set(cands)].slice(0, 8));
  const offer = {};
  function render() {
    modal(`<div class="ups">
      <div class="uleft"><h2>${result.msg}</h2><div class="card small">${result.detail}</div><p><b>${result.line}</b></p>
        <div class="disc">Game ini hiburan/edukasi, bukan acuan medis.</div></div>
      <div class="umid"><h3>🛍️ Tawarkan produk pendamping? <span class="muted">(opsional)</span></h3>
        <div class="muted">Tawarkan yang <b>relevan</b> dengan kasus & profil pasien. Terlalu banyak / tidak nyambung = pasien kesal.</div>
        <div class="pgrid">${cands.map(id => cardHtml(id, offer[id] || 0)).join('')}</div></div>
      <div class="pright"><h3>💬 Tawarkan</h3><div id="offer" class="basket drop offer">${bagHtml(offer, 'Tarik produk yang mau ditawarkan')}</div>
        <button class="btn gold" id="doOffer" ${Object.keys(offer).length ? '' : 'disabled'}>💬 Tawarkan ke pasien</button>
        <button class="btn sec" id="skip">Lewati, lanjut ▶</button></div></div>`, true);
    $$('.pcard').forEach(el => makeDraggable(el, '#offer', id => { if (qty(id) - (offer[id] || 0) > 0) { offer[id] = (offer[id] || 0) + 1; SFX.pop(); render(); } else SFX.err(); }));
    bindBag(offer, render);
    $('#skip').onclick = () => { leave(c, result.ok ? 'happy' : 'sad'); closeModal(); };
    $('#doOffer').onclick = resolve;
  }
  function resolve() {
    const items = Object.entries(offer), count = items.reduce((s, [, n]) => s + n, 0);
    day.upOffered += count;
    if (unsafe) {
      changeRep(-4); addXP(2); rate(1, c, 'Lagi darurat malah ditawari produk 😠'); SFX.err(); leave(c, 'angry');
      modal(`<h2>🚫 Jangan upsell di kasus darurat!</h2><div class="card">Pasien ini perlu <b>segera ke dokter</b>. Menawarkan suplemen/produk bisa menunda penanganan dan terkesan tidak peduli. Fokus: jelaskan alasan rujukan & minta segera periksa.</div>
        <p>Reputasi -4</p><div class="row end"><button class="btn" id="ok">Lanjut</button></div>`);
      $('#ok').onclick = closeModal; return;
    }
    const budget = (BUDGET[c.look.type] || 120000) * (c.vip ? 2 : 1);
    let spent = 0, relAcc = 0, irrel = 0, rows = [], exp = 0, gained = 0;
    items.forEach(([id, n]) => {
      const isRel = rel.has(id), isGen = D.generalUpsell.includes(id);
      if (!isRel && !isGen) irrel++;
      let p = isRel ? 0.78 : isGen ? 0.3 : 0.07;
      if (count > 2) p -= 0.12 * (count - 2);
      if (spent + price(id) * n > budget) p *= 0.4;
      const acc = Math.random() < Math.max(0.03, p);
      if (acc) { spent += price(id) * n; exp += take(id, n); gained += price(id) * n; if (isRel) relAcc++; day.upAccepted++; }
      rows.push(`<div class="bitem">${img(id, 'mini')}<span class="bname">${prodById[id].name} ×${n}</span><b class="${acc ? 'okc' : 'noc'}">${acc ? '✅ Dibeli' : '❌ Ditolak'}</b><span class="tagc ${isRel ? 'rel' : isGen ? 'gen' : 'irr'}">${isRel ? 'relevan' : isGen ? 'umum' : 'tidak nyambung'}</span></div>`);
    });
    const pushy = count > 3 || irrel >= 2;
    let rep = 0, xp = relAcc * 6, note;
    if (pushy) { rep = -2; note = '😒 Pasien merasa dipaksa beli. Tawarkan 1–2 produk yang benar-benar nyambung.'; rate(2, c, 'Ditawari macam-macam, kesannya maksa.'); }
    else if (relAcc) { rep = 1; xp += 4; note = '👍 Upsell yang relevan & sopan — pasien terbantu!'; rate(5, c, 'Apotekernya kasih saran produk pendamping yang pas 👍'); }
    else note = irrel ? '🤔 Produk yang ditawarkan kurang nyambung dengan kebutuhan pasien.' : '🙂 Pasien belum tertarik kali ini.';
    if (exp) { rep -= 8; day.expiredSold += exp; note += ` ⚠️ ${exp} unit kedaluwarsa ikut terjual (-8)!`; }
    if (gained) { earn(gained, c.x, c.y - 120); day.upRevenue += gained; SFX.ding(); } else SFX.click();
    changeRep(rep); addXP(xp); checkMissions(); leave(c, pushy ? 'sad' : 'happy');
    modal(`<h2>🛍️ Hasil penawaran</h2>${rows.join('')}<div class="card">${note}</div>
      <p>${gained ? '+' + rp(gained) + ' · ' : ''}+${xp} XP · Reputasi ${rep >= 0 ? '+' : ''}${rep}</p><div class="row end"><button class="btn" id="ok">Lanjut</button></div>`);
    $('#ok').onclick = closeModal;
  }
  render();
}

// ---------- DRAG (mouse & sentuh) ----------
function makeDraggable(el, target, onDrop) {
  el.addEventListener('pointerdown', e => {
    if (el.classList.contains('empty')) { SFX.err(); return; }
    e.preventDefault(); audio();
    const g = $('#game'), sc = +g.dataset.scale || 1, gr = g.getBoundingClientRect(), r = el.getBoundingClientRect();
    const ghost = el.cloneNode(true); ghost.classList.add('ghost');
    const offX = (e.clientX - r.left) / sc, offY = (e.clientY - r.top) / sc;
    const place = ev => { ghost.style.left = ((ev.clientX - gr.left) / sc - offX) + 'px'; ghost.style.top = ((ev.clientY - gr.top) / sc - offY) + 'px'; };
    ghost.style.width = (r.width / sc) + 'px'; place(e); g.appendChild(ghost); el.classList.add('dragging');
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    const zone = $(target);
    const over = ev => { const b = zone.getBoundingClientRect(); return ev.clientX >= b.left && ev.clientX <= b.right && ev.clientY >= b.top && ev.clientY <= b.bottom; };
    const move = ev => { place(ev); zone.classList.toggle('hot', over(ev)); };
    const up = ev => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); ghost.remove(); el.classList.remove('dragging'); zone.classList.remove('hot'); if (ev.type === 'pointerup' && over(ev)) onDrop(el.dataset.id); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}
function alertAbbr(back) {
  modal(`<h2>📖 Kamus Singkatan Resep</h2><div class="grid">${D.abbreviations.map(a => `<div class="card"><b>${a[0]}</b> = ${a[1]}</div>`).join('')}</div><div class="row end"><button class="btn" id="bk">Kembali</button></div>`, true);
  $('#bk').onclick = back;
}

// ---------- MODAL ----------
function modal(html, wide) { paused = true; $('#mbox').className = 'box' + (wide ? ' wide' : ''); $('#mbox').innerHTML = html; $('#mbox').scrollTop = 0; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); paused = false; save(); }
const closeBtn = () => `<button class="btn sec" id="x">Tutup</button>`;
function bindClose() { const x = $('#x'); if (x) x.onclick = closeModal; }

// ---------- STOK ----------
function openStock(cat) {
  const cats = [...unlockedCats(), 'keras']; cat = cats.includes(cat) ? cat : cats[0];
  const prods = D.products.filter(p => p.cat === cat), anyExp = D.products.some(p => expiredQty(p.id) > 0);
  modal(`<h2>📦 Stok, Kedaluwarsa & Restock</h2>
    <div class="tabs wrap">${cats.map(c => `<button class="btn small ${c === cat ? '' : 'sec'}" data-c="${c}">${catById[c].name}${catExpired(c) ? ' ⚠️' : ''}</button>`).join('')}</div>
    <div class="grid">${prods.map(p => { const e = expiredQty(p.id); return `<div class="card row">${img(p.id, 'mid')}
      <div style="flex:1"><b>${p.name}</b> <span class="muted">${p.unit}</span><br><span class="muted">Stok <b>${qty(p.id)}</b> · Beli ${rp(p.buy)} · Jual <span class="price">${rp(p.sell)}</span></span><br>${edLabel(p.id)} ${e ? `<b style="color:#d84343">${e} unit kedaluwarsa</b>` : ''}</div>
      <div class="col">${e ? `<button class="btn red small" data-e="${p.id}">🗑️ Buang ED</button>` : ''}<button class="btn small" data-b="${p.id}" ${S.cash < p.buy * 10 ? 'disabled' : ''}>+10 (${rpShort(p.buy * 10)})</button></div></div>`; }).join('')}</div>
    <p class="muted">💰 Kas: <b>${rp(S.cash)}</b>. Prinsip <b>FEFO</b>: yang ED-nya paling dekat terjual duluan. Produk kedaluwarsa wajib dibuang.</p>
    <div class="row between"><div class="row"><button class="btn gold" id="all">Isi kategori ini ke 15</button>${anyExp ? '<button class="btn red" id="expall">🗑️ Buang semua yang kedaluwarsa</button>' : ''}</div>${closeBtn()}</div>`, true);
  $$('[data-c]').forEach(b => b.onclick = () => openStock(b.dataset.c));
  $$('[data-b]').forEach(b => b.onclick = () => { buyStock(prodById[b.dataset.b], 10); openStock(cat); });
  $$('[data-e]').forEach(b => b.onclick = () => { if (removeExpired(b.dataset.e)) { day.expRemoved++; checkMissions(); SFX.click(); } openStock(cat); });
  $('#all').onclick = () => { prods.forEach(p => buyStock(p, Math.max(0, 15 - (qty(p.id) - expiredQty(p.id))))); openStock(cat); };
  if ($('#expall')) $('#expall').onclick = () => { let n = 0; D.products.forEach(p => n += removeExpired(p.id)); if (n) { day.expRemoved++; checkMissions(); } openStock(cat); };
  bindClose();
}
function buyStock(p, n) { const cost = p.buy * n; if (n <= 0 || S.cash < cost) return false; S.cash -= cost; day.spent += cost; addStock(p.id, n); return true; }

// ---------- UPGRADE ----------
const shelfCost = () => 750000 + (S.shelves - 4) * 400000;
function openUpgrade(tab = 'rak') {
  let body = '';
  if (tab === 'rak') {
    const next = S.shelves < 10 ? catById[D.shelfOrder[S.shelves]] : null;
    body = `<div class="card"><b>Rak terpasang: ${S.shelves}/10</b><br><span class="muted">Rak baru membuka kategori produk & membuat pelanggan lebih ramai.</span>
      ${next ? `<p>Rak berikutnya: <b>${next.name}</b></p><div class="row"><button class="btn" id="shc" ${S.cash < shelfCost() ? 'disabled' : ''}>Beli ${rp(shelfCost())}</button><button class="btn gold" id="shd" ${S.diamonds < 30 ? 'disabled' : ''}>atau 30 💎</button></div>` : '<p>✅ Rak sudah maksimal.</p>'}</div>`;
  } else if (tab === 'renov') {
    body = `<div class="grid">${D.themes.map(t => { const owned = S.ownedThemes.includes(t.id), active = S.theme === t.id;
      return `<div class="card"><div style="height:46px;border-radius:10px;background:repeating-conic-gradient(${t.floor1} 0 25%,${t.floor2} 0 50%) 0 0/24px 24px;border-top:14px solid ${t.wall}"></div><b>${t.name}</b>
        <div class="row">${active ? '✅ Dipakai' : owned ? `<button class="btn small" data-use="${t.id}">Pakai</button>` : `<button class="btn small" data-tc="${t.id}" ${S.cash < t.price ? 'disabled' : ''}>${rp(t.price)}</button>${t.diamonds ? `<button class="btn gold small" data-td="${t.id}" ${S.diamonds < t.diamonds ? 'disabled' : ''}>${t.diamonds} 💎</button>` : ''}`}</div></div>`; }).join('')}</div>`;
  } else {
    body = `<p class="muted">Kendaraan membuka <b>Pesanan Antar</b>: kirim produk dari stok ke rumah pelanggan + ongkir.</p><div class="grid3">${D.vehicles.map(v => { const owned = S.ownedVehicles.includes(v.id), active = S.vehicle === v.id;
      return `<div class="card center"><div style="font-size:50px">${v.emoji}</div><b>${v.name}</b><div class="muted">${v.orders} pesanan/hari · ${v.time} dtk · ongkir ${rp(v.fee)}</div>
        <div class="row center">${active ? '✅ Dipakai' : owned ? `<button class="btn small" data-vu="${v.id}">Pakai</button>` : `<button class="btn small" data-vc="${v.id}" ${S.cash < v.price ? 'disabled' : ''}>${rpShort(v.price)}</button>${v.diamonds ? `<button class="btn gold small" data-vd="${v.id}" ${S.diamonds < v.diamonds ? 'disabled' : ''}>${v.diamonds} 💎</button>` : ''}`}</div></div>`; }).join('')}</div>`;
  }
  modal(`<h2>🛠️ Upgrade Apotek</h2><div class="tabs"><button class="btn small ${tab === 'rak' ? '' : 'sec'}" data-t="rak">🗄️ Tambah Rak</button>
    <button class="btn small ${tab === 'renov' ? '' : 'sec'}" data-t="renov">🎨 Renovasi</button><button class="btn small ${tab === 'kend' ? '' : 'sec'}" data-t="kend">🛵 Kendaraan</button>
    <span class="pill dark">💰 ${rp(S.cash)} · 💎 ${S.diamonds}</span></div>${body}<div class="row end">${closeBtn()}</div>`);
  $$('[data-t]').forEach(b => b.onclick = () => openUpgrade(b.dataset.t));
  const on = (sel, fn) => { const e = $(sel); if (e) e.onclick = fn; };
  on('#shc', () => { if (S.cash >= shelfCost()) { S.cash -= shelfCost(); S.shelves++; SFX.ok(); save(); } openUpgrade('rak'); });
  on('#shd', () => { if (S.diamonds >= 30) { S.diamonds -= 30; S.shelves++; SFX.ok(); save(); } openUpgrade('rak'); });
  const T = id => D.themes.find(t => t.id === id), V = id => D.vehicles.find(v => v.id === id);
  $$('[data-use]').forEach(b => b.onclick = () => { S.theme = b.dataset.use; save(); openUpgrade('renov'); });
  $$('[data-tc]').forEach(b => b.onclick = () => { const t = T(b.dataset.tc); if (S.cash >= t.price) { S.cash -= t.price; S.ownedThemes.push(t.id); S.theme = t.id; SFX.ok(); save(); } openUpgrade('renov'); });
  $$('[data-td]').forEach(b => b.onclick = () => { const t = T(b.dataset.td); if (S.diamonds >= t.diamonds) { S.diamonds -= t.diamonds; S.ownedThemes.push(t.id); S.theme = t.id; SFX.ok(); save(); } openUpgrade('renov'); });
  $$('[data-vu]').forEach(b => b.onclick = () => { S.vehicle = b.dataset.vu; save(); openUpgrade('kend'); });
  const got = v => { S.ownedVehicles.push(v.id); S.vehicle = v.id; if (!delivery.orders.length) delivery.orders = makeOrders(); SFX.ok(); save(); };
  $$('[data-vc]').forEach(b => b.onclick = () => { const v = V(b.dataset.vc); if (S.cash >= v.price) { S.cash -= v.price; got(v); } openUpgrade('kend'); });
  $$('[data-vd]').forEach(b => b.onclick = () => { const v = V(b.dataset.vd); if (S.diamonds >= v.diamonds) { S.diamonds -= v.diamonds; got(v); } openUpgrade('kend'); });
  bindClose();
}

// ---------- PESANAN ANTAR ----------
const orderValue = o => Object.entries(o.items).reduce((s, [id, n]) => s + price(id) * n, 0);
function openDelivery() {
  const v = D.vehicles.find(v => v.id === S.vehicle);
  if (!v) { modal(`<h2>🛵 Pesanan Antar</h2><p>Belum punya kendaraan. Beli <b>Sepeda Kurir</b> di Upgrade → Kendaraan untuk membuka pesanan antar.</p><div class="row end"><button class="btn" id="go">Ke Upgrade</button>${closeBtn()}</div>`); $('#go').onclick = () => openUpgrade('kend'); bindClose(); return; }
  modal(`<h2>${v.emoji} Pesanan Antar</h2>${delivery.busy > 0 ? `<div class="demo">${v.emoji} Sedang mengantar ke ${delivery.current.name}… ${Math.ceil(delivery.busy)} dtk</div>` : ''}
    ${delivery.orders.map((o, i) => { const can = Object.entries(o.items).every(([id, n]) => qty(id) >= n);
      return `<div class="card row"><div style="flex:1"><b>📍 ${o.name}</b><br><span class="muted">${Object.entries(o.items).map(([id, n]) => prodById[id].name + ' ×' + n).join(', ')}</span></div>
      ${o.done ? '✅ Terkirim' : `<span class="price">${rp(Math.round(orderValue(o) * v.bonus) + v.fee)}</span> <button class="btn small" data-o="${i}" ${!can || delivery.busy > 0 ? 'disabled' : ''}>${can ? 'Kirim' : 'Stok kurang'}</button>`}</div>`; }).join('') || '<p>Belum ada pesanan hari ini.</p>'}
    <div class="row end">${closeBtn()}</div>`);
  $$('[data-o]').forEach(b => b.onclick = () => {
    const o = delivery.orders[+b.dataset.o]; let exp = 0;
    Object.entries(o.items).forEach(([id, n]) => exp += take(id, n));
    o.done = true; delivery.busy = v.time; delivery.current = o; delivery.reward = exp ? 0 : Math.round(orderValue(o) * v.bonus) + v.fee;
    if (exp) { changeRep(-8); float(640, 300, '⚠️ Pesanan berisi barang kedaluwarsa! Dikembalikan.', '#d84343'); SFX.err(); }
    closeModal();
  });
  bindClose();
}

// ---------- MISI ----------
function openMissions() {
  modal(`<h2>🎯 Misi Harian</h2>${day.missions.map(m => `<div class="card row"><div style="flex:1"><b>${m.done ? '✅' : '⬜'} ${m.text}</b><br><span class="muted">Progres ${Math.min(day[m.key], m.n)}/${m.n}</span></div><span class="price">${m.reward.cash ? rp(m.reward.cash) : m.reward.diamonds + ' 💎'}</span></div>`).join('')}
    <h3>Hari ini</h3><div class="card">${WEATHER[day.weather].icon} ${WEATHER[day.weather].name}<br>🏷️ Promo: <b>${catById[day.promoCat].name} diskon 15%</b><br>⏰ Jam sibuk sekitar 14:00–16:00 · 👑 Pelanggan VIP bayar +20%<br>🛍️ Upsell hari ini: ${day.upAccepted}/${day.upOffered} diterima (${rp(day.upRevenue)})</div>
    <div class="row end">${closeBtn()}</div>`);
  bindClose();
}

// ---------- TOKO PERMATA (SIMULASI) ----------
function openDiamond() {
  modal(`<h2>💎 Toko Permata</h2><div class="demo">⚠️ MODE DEMO — pembayaran belum aktif. Tidak ada uang sungguhan yang ditarik; permata diberikan gratis untuk uji coba.</div>
    <div class="grid">${D.diamondPackages.map(p => { const sold = p.once && S.starterBought;
      return `<div class="card row"><span style="font-size:38px">💎</span><div style="flex:1"><b>${p.label}</b> ${p.tag ? `<span class="muted">(${p.tag})</span>` : ''}<br><b>${p.diamonds} permata</b></div><button class="btn gold" data-p="${p.id}" ${sold ? 'disabled' : ''}>${sold ? 'Terbeli' : p.price}</button></div>`; }).join('')}</div>
    <h3>Tukar permata → modal</h3><div class="row"><button class="btn" id="ex" ${S.diamonds < 10 ? 'disabled' : ''}>10 💎 → Rp250.000</button><span class="muted">Permata gratis: naik level (+5), misi harian, hari sempurna (+3).</span></div>
    <div class="row end">${closeBtn()}</div>`);
  $$('[data-p]').forEach(b => b.onclick = async () => {
    const pkg = D.diamondPackages.find(p => p.id === b.dataset.p); b.disabled = true;
    try { const res = await window.Payment.purchase(pkg); // <-- satu-satunya hook pembayaran
      if (res && res.ok) { S.diamonds += res.diamonds; S.cash += res.cash || 0; if (pkg.once) S.starterBought = true; save(); SFX.level(); float(640, 300, `+${res.diamonds} 💎${res.demo ? ' (demo)' : ''}`, '#7b1fa2'); }
    } catch (e) { alert('Pembayaran gagal: ' + e.message); }
    openDiamond();
  });
  $('#ex').onclick = () => { if (S.diamonds >= 10) { S.diamonds -= 10; S.cash += 250000; save(); } openDiamond(); };
  bindClose();
}

// ---------- MENU / TUTORIAL / LAPORAN ----------
const starsTxt = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
function openMenu() {
  modal(`<h2>☰ Menu</h2>
    <div class="disc">Game ini hiburan/edukasi, bukan acuan medis. Semua merek obat & produk fiktif; harga hanya perkiraan untuk game. Untuk masalah kesehatan, tanyakan dokter atau apoteker.</div>
    <h3>Cara main</h3><ul>
    <li>🧺 Pelanggan mengambil barang di rak lalu antre di <b>Kasir</b> → ketuk kasir untuk bayar.</li>
    <li>📄💬 Resep/keluhan di <b>Meja Apoteker</b> → tarik produk ke keranjang, atur jumlah, pilih etiket, serahkan. Kasus bahaya → <b>Rujuk</b>.</li>
    <li>🛍️ Setelah melayani, boleh <b>menawarkan produk pendamping</b> yang relevan (mis. probiotik untuk antibiotik, vitamin C/zinc saat flu, vitamin D/kalsium untuk lansia).</li>
    <li>📦 Cek kedaluwarsa (FEFO). 🎯 Selesaikan misi harian. ⛶ Layar penuh di kanan atas.</li></ul>
    <h3>Ulasan terbaru · ⭐ ${avgRating().toFixed(1)} · 💳 ${S.members} member</h3>
    ${S.reviews.slice(0, 4).map(r => `<div class="card review"><span class="stars">${starsTxt(r.stars)}</span> <b>${r.name}</b>: ${r.text}</div>`).join('') || '<p class="muted">Belum ada ulasan.</p>'}
    <p class="muted">Versi ${GAME_VERSION} · Progres tersimpan otomatis di browser ini. Hari ke-${S.day}, total dilayani ${S.totalServed}.</p>
    <div class="row between"><div class="row"><button class="btn red" id="reset">Ulang dari awal</button><button class="btn sec" id="home">📲 Layar penuh / Layar Utama</button></div>${closeBtn()}</div>`);
  $('#reset').onclick = () => { if (confirm('Hapus semua progres?')) { localStorage.removeItem(SAVE_KEY); S = defaultState(); newDay(); closeModal(); } };
  $('#home').onclick = () => homeHint(true);
  bindClose();
}
function tutorial() {
  modal(`<h2>🏪 Selamat datang di Apotek Sehat Mart!</h2>${S.notice ? `<div class="demo">${S.notice}</div>` : ''}
    <p>Kamu mengelola <b>apotek supermarket</b>: obat bebas, vitamin, minuman di kulkas, makanan sehat, alkes, perawatan tubuh, ibu & bayi, sampai gantungan kunci.</p>
    <ul><li>Ketuk <b>Kasir</b> saat pelanggan antre bayar.</li>
    <li>Ketuk <b>Meja Apoteker</b> → <b>tarik produk ke keranjang</b>. Salah ambil = penalti!</li>
    <li>Kasus bahaya (bayi, ibu hamil, tanda bahaya) → <b>Rujuk ke dokter</b>.</li>
    <li>Tawarkan <b>produk pendamping</b> yang relevan untuk omset tambahan — jangan memaksa.</li></ul>
    <div class="disc">Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.</div>
    <div class="row end"><button class="btn sec" id="fs1">⛶ Layar penuh</button><button class="btn" id="st">Buka Apotek ▶</button></div>`);
  $('#fs1').onclick = () => toggleFullscreen();
  $('#st').onclick = () => { S.tutorialDone = true; S.notice = null; audio(); SFX.chime(); closeModal(); homeHint(false); };
}
function endDayReport() {
  day.reportShown = true;
  const ops = 60000 + S.shelves * 12000 + (S.vehicle ? 25000 : 0); S.cash -= ops;
  const perfect = day.rxBad + day.swBad === 0 && day.lost === 0 && day.expiredSold === 0 && day.served >= 5; if (perfect) S.diamonds += 3;
  const profit = day.income - day.spent - ops;
  modal(`<h2>🌙 Laporan Hari ${S.day} ${WEATHER[day.weather].icon}</h2>
    <div class="row top" style="gap:20px"><table class="rep" style="flex:1">
      <tr><td>Omset</td><td>${rp(day.income)}</td></tr><tr><td>…dari upsell pendamping</td><td>${rp(day.upRevenue)}</td></tr><tr><td>Belanja stok</td><td>${rp(-day.spent)}</td></tr>
      <tr><td>Operasional (listrik, gaji, sewa)</td><td>${rp(-ops)}</td></tr>
      <tr><td><b>Laba hari ini</b></td><td style="color:${profit >= 0 ? '#0b7a5a' : '#d84343'}">${rp(profit)}</td></tr><tr><td>Kas sekarang</td><td>${rp(S.cash)}</td></tr></table>
    <table class="rep" style="flex:1">
      <tr><td>Pelanggan dilayani / kabur</td><td>${day.served} / ${day.lost}</td></tr><tr><td>Resep tepat / salah</td><td>${day.rxOk} / ${day.rxBad}</td></tr>
      <tr><td>Swamedikasi tepat / salah</td><td>${day.swOk} / ${day.swBad}</td></tr><tr><td>Upsell diterima / ditawarkan</td><td>${day.upAccepted} / ${day.upOffered}</td></tr>
      <tr><td>Barang ED terjual</td><td style="color:${day.expiredSold ? '#d84343' : 'inherit'}">${day.expiredSold}</td></tr>
      <tr><td>Misi selesai · Rating</td><td>${day.missions.filter(m => m.done).length}/3 · ⭐${avgRating().toFixed(1)}</td></tr></table></div>
    ${day.todayReviews.slice(-2).map(r => `<div class="card review"><span class="stars">${starsTxt(r.stars)}</span> <b>${r.name}</b>: ${r.text}</div>`).join('')}
    ${perfect ? '<p class="demo">🌟 Hari sempurna! +3 💎</p>' : ''}
    <div class="row end"><button class="btn sec" id="stk">📦 Cek Stok</button><button class="btn" id="nx">Hari Berikutnya ▶</button></div>`, true);
  S.day++; save();
  $('#nx').onclick = () => { newDay(); closeModal(); SFX.chime(); };
  $('#stk').onclick = () => { newDay(); openStock(); };
}

// ---------- INPUT ----------
function toGame(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
cv.addEventListener('pointerdown', e => {
  audio(); if (paused) return;
  const p = toGame(e), inR = (x, y, w, h, pad = 0) => p.x >= x - pad && p.x <= x + w + pad && p.y >= y - pad && p.y <= y + h + pad;
  if (inR(KASIR.x, KASIR.y0 - KASIR.h, KASIR.w, KASIR.h + 35, 20) || (p.x > 860 && p.y > 525 && p.y < 654)) return checkout();
  if (inR(COUNTER.x, COUNTER.y0 - COUNTER.h, COUNTER.w, COUNTER.h + 33, 20) || (p.x > 905 && p.y > 240 && p.y < 400)) return openCounter();
  for (let i = 0; i < 10; i++) { const r = shelfRect(i); if (inR(r.x, r.y0 - r.h, r.w + SH.dx, r.h + SH.depth)) { if (i < S.shelves) openStock(shelfCat(i)); else openUpgrade('rak'); return; } }
  if (p.x > 955 && p.y < 150) openStock('keras');
});
$$('#toolbar button').forEach(b => b.onclick = () => { SFX.click(); ({ stok: () => openStock(), upgrade: () => openUpgrade(), antar: openDelivery, misi: openMissions, diamond: openDiamond, menu: openMenu })[b.dataset.act](); });
$('#h-mute').onclick = () => { S.muted = !S.muted; save(); if (!S.muted) SFX.click(); };
$('#h-fs').onclick = () => toggleFullscreen();

// ---------- GAMBAR 2.5D ----------
const theme = () => D.themes.find(t => t.id === S.theme) || D.themes[0];
const shade = A.shade;
function rr(g, x, y, w, h, r, fill, stroke, lw = 2) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
function poly(g, pts, fill, stroke) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); } }
function txt(g, t, x, y, size, color, align = 'center', weight = 800) { g.font = `${weight} ${size}px Nunito,"Segoe UI",Roboto,sans-serif`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y); }
function emoji(g, e, x, y, size) { g.font = `${size}px ${EMOJI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, x, y); }
// kotak 3D: depan (x..x+w, y1-h..y1), atas & samping kanan dengan miring SKEW
function box3d(g, x, y0, y1, w, h, front, top, side) {
  const dx = (y1 - y0) * SKEW;
  poly(g, [[x + 6, y1 + 2], [x + w + 6, y1 + 2], [x + w + dx + 16, y0 + 4], [x + dx + 10, y0 + 4]], 'rgba(0,0,0,.16)');
  poly(g, [[x + w, y1 - h], [x + w + dx, y0 - h], [x + w + dx, y0], [x + w, y1]], side);
  poly(g, [[x, y1 - h], [x + w, y1 - h], [x + w + dx, y0 - h], [x + dx, y0 - h]], top);
  g.fillStyle = front; g.fillRect(x, y1 - h, w, h);
}
// sprite cache (dirender ulang hanya bila tanda tangan berubah)
const spriteCache = new Map();
function sprite(key, sig, x, y, w, h, drawFn) {
  let s = spriteCache.get(key);
  if (!s || s.sig !== sig) {
    const c = s ? s.c : document.createElement('canvas'); c.width = Math.ceil(w * K); c.height = Math.ceil(h * K);
    const g = c.getContext('2d'); g.setTransform(K, 0, 0, K, -x * K, -y * K); g.clearRect(x, y, w, h); drawFn(g);
    s = { c, sig }; spriteCache.set(key, s);
  }
  ctx.drawImage(s.c, x, y, w, h);
}
let staticKey = '';
const staticCanvas = document.createElement('canvas');
function drawStatic() {
  const th = theme(), key = [S.theme, day.weather, day.promoCat, K].join('|');
  if (key !== staticKey) {
    staticKey = key; staticCanvas.width = cv.width; staticCanvas.height = cv.height;
    const g = staticCanvas.getContext('2d'); g.setTransform(K, 0, 0, K, 0, 0);
    // lantai keramik miring (perspektif kabinet)
    const tw = 64, td = 32, xs = y => (BOTTOM - y) * SKEW;
    for (let yb = BOTTOM, r = 0; yb > WALL_B; yb -= td, r++) {
      const yt = Math.max(WALL_B, yb - td);
      for (let k = -12; k < 24; k++) {
        const xb = k * tw + xs(yb), xt = k * tw + xs(yt);
        poly(g, [[xb, yb], [xb + tw, yb], [xt + tw, yt], [xt, yt]], (k + r) % 2 ? th.floor1 : th.floor2, 'rgba(0,0,0,.05)');
      }
    }
    const lg = g.createRadialGradient(520, 360, 60, 520, 360, 760); lg.addColorStop(0, 'rgba(255,255,255,.38)'); lg.addColorStop(1, 'rgba(0,0,0,.10)'); g.fillStyle = lg; g.fillRect(0, WALL_B, W, BOTTOM - WALL_B);
    const fg = g.createLinearGradient(0, WALL_B, 0, WALL_B + 40); fg.addColorStop(0, 'rgba(0,0,0,.14)'); fg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fg; g.fillRect(0, WALL_B, W, 40);
    // dinding belakang
    const wg = g.createLinearGradient(0, TOP, 0, WALL_B); wg.addColorStop(0, shade(th.wall, 1.05)); wg.addColorStop(1, shade(th.wall, 0.9)); g.fillStyle = wg; g.fillRect(0, TOP, W, WALL_B - TOP);
    g.fillStyle = shade(th.wall, 0.7); g.fillRect(0, WALL_B - 8, W, 8);
    for (let i = 0; i < 9; i++) { const lx = 60 + i * 140; const lgr = g.createRadialGradient(lx, TOP + 2, 2, lx, TOP + 2, 70); lgr.addColorStop(0, 'rgba(255,255,240,.55)'); lgr.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = lgr; g.fillRect(lx - 70, TOP, 140, 80); rr(g, lx - 18, TOP, 36, 5, 2, '#fffde7'); }
    [20, 118].forEach(x => { rr(g, x, TOP + 12, 84, 62, 6, '#eceff1'); const sky = day.weather === 'hujan' ? ['#78909c', '#b0bec5'] : day.weather === 'panas' ? ['#ffb74d', '#ffe0b2'] : ['#4fc3f7', '#b3e5fc']; const sg = g.createLinearGradient(0, TOP + 16, 0, TOP + 70); sg.addColorStop(0, sky[0]); sg.addColorStop(1, sky[1]); rr(g, x + 5, TOP + 17, 74, 52, 3, sg); g.fillStyle = '#eceff1'; g.fillRect(x + 40, TOP + 17, 4, 52); g.fillStyle = 'rgba(255,255,255,.35)'; poly(g, [[x + 10, TOP + 66], [x + 24, TOP + 20], [x + 32, TOP + 20], [x + 18, TOP + 66]]); });
    rr(g, 222, TOP + 8, 336, 46, 12, th.accent); rr(g, 222, TOP + 8, 336, 18, [12, 12, 0, 0], 'rgba(255,255,255,.15)'); txt(g, '✚ APOTEK SEHAT MART', 390, TOP + 31, 24, '#fff');
    rr(g, 222, TOP + 58, 336, 26, 8, '#e53935'); txt(g, `PROMO: ${catById[day.promoCat].name.toUpperCase()} DISKON 15%`, 390, TOP + 71, 13, '#fff');
    rr(g, 688, TOP + 10, 72, 76, 6, '#ffffff', '#cfd8dc'); txt(g, 'CUCI', 724, TOP + 28, 12, '#1565c0'); txt(g, 'TANGAN', 724, TOP + 43, 12, '#1565c0'); A.product(g, 'box', '#4db6ac', 724, TOP + 80, 22);
    rr(g, 772, TOP + 10, 124, 76, 6, '#fff8e1', '#ffcc80'); txt(g, 'MEMBER', 834, TOP + 28, 13, '#e65100'); txt(g, 'Kumpulkan poin', 834, TOP + 46, 11, '#6d4c41', 'center', 700); txt(g, 'tiap belanja!', 834, TOP + 62, 11, '#6d4c41', 'center', 700);
    // pintu otomatis (dinding kiri)
    rr(g, 0, 548, 26, 104, 3, '#78909c'); rr(g, 28, 572, 46, 76, 6, 'rgba(0,0,0,.08)'); txt(g, 'MASUK', 50, 646, 11, th.accent);
  }
  ctx.drawImage(staticCanvas, 0, 0, W, H);
}
function drawDynamicWall(now) {
  rr(ctx, 574, TOP + 14, 94, 42, 10, '#263238'); txt(ctx, clockText(), 621, TOP + 35, 20, '#69f0ae');
  if (day.weather === 'hujan') { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.4; [20, 118].forEach(x => { for (let i = 0; i < 8; i++) { const yy = (now / 6 + i * 23) % 46; ctx.beginPath(); ctx.moveTo(x + 10 + i * 9, TOP + 19 + yy); ctx.lineTo(x + 7 + i * 9, TOP + 25 + yy); ctx.stroke(); } }); }
  else if (day.weather === 'panas') { ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(80, TOP + 34, 10, 0, 7); ctx.fill(); }
  else { ctx.fillStyle = '#fff'; [[62, 40], [72, 36], [82, 40]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, TOP + y, 7, 0, 7); ctx.fill(); }); }
  // rak obat keras di belakang meja apoteker
  const keras = D.products.filter(p => p.cat === 'keras'), sig = keras.map(p => Math.min(4, Math.ceil(qty(p.id) / 3))).join('');
  sprite('keras', sig + S.theme, 950, TOP, 310, 100, g => {
    rr(g, 958, TOP + 6, 292, 86, 6, '#eceff1', '#90a4ae');
    for (let r = 0; r < 3; r++) { const by = TOP + 34 + r * 20; g.fillStyle = '#b0bec5'; g.fillRect(962, by, 284, 2);
      keras.forEach((p, k) => { const n = Math.min(4, Math.ceil(qty(p.id) / 3)); if ((k % 3) !== r) return; const bx = 966 + Math.floor(k / 3) * 46; for (let j = 0; j < n; j++) { const L = look(p.id); A.product(g, L[0] === 'bottle' || L[0] === 'tube' || L[0] === 'inhaler' ? L[0] : 'box', L[1], bx + 5 + j * 10, by, 16); } }); }
    g.fillStyle = 'rgba(180,220,255,.22)'; g.fillRect(960, TOP + 8, 288, 82); g.fillStyle = 'rgba(255,255,255,.4)'; poly(g, [[980, TOP + 88], [1010, TOP + 10], [1024, TOP + 10], [994, TOP + 88]]);
    rr(g, 1018, TOP + 76, 174, 16, 5, '#b71c1c'); txt(g, 'OBAT KERAS — DENGAN RESEP', 1105, TOP + 84, 10, '#fff');
  });
  // pintu otomatis
  const near = customers.some(c => c.x < 120 && c.y > 530); doorOpen += ((near ? 1 : 0) - doorOpen) * 0.12;
  const dh = 50 * (1 - doorOpen); rr(ctx, 3, 550, 20, dh, 2, 'rgba(178,235,242,.85)', '#607d8b', 1); rr(ctx, 3, 650 - dh, 20, dh, 2, 'rgba(178,235,242,.85)', '#607d8b', 1);
}
function drawShelf(g, i) {
  const r = shelfRect(i), cat = catById[shelfCat(i)], prods = D.products.filter(p => p.cat === cat.id);
  const { x, y0, y1, w, h } = r, dx = SH.depth * SKEW, ft = y1 - h;
  if (cat.chiller) {
    box3d(g, x, y0, y1, w, h, '#cfd8dc', '#eceff1', '#90a4ae');
    rr(g, x + 4, ft + 16, w - 8, h - 22, 3, '#0d2b3e');
    const tiers = 3, th = (h - 26) / tiers;
    for (let t = 0; t < tiers; t++) { const lip = ft + 18 + (t + 1) * th; g.fillStyle = '#b0bec5'; g.fillRect(x + 5, lip - 1, w - 10, 2);
      prods.forEach((p, k) => { const n = Math.min(3, Math.ceil(qty(p.id) / 4)); const L = look(p.id); for (let j = 0; j < n; j++) A.product(g, L[0], L[1], x + 12 + (k * 3 + j) * 9.6, lip - 1, th - 5); }); }
    const gl = g.createLinearGradient(x, ft, x + w, ft + h); gl.addColorStop(0, 'rgba(129,212,250,.35)'); gl.addColorStop(1, 'rgba(255,255,255,.1)'); g.fillStyle = gl; g.fillRect(x + 4, ft + 16, w - 8, h - 22);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w / 2, ft + 16); g.lineTo(x + w / 2, y1 - 6); g.stroke();
    g.fillStyle = '#eceff1'; g.fillRect(x + w / 2 - 6, ft + 40, 2, 20); g.fillRect(x + w / 2 + 4, ft + 40, 2, 20);
    rr(g, x, ft, w, 15, [3, 3, 0, 0], cat.color); txt(g, '❄ MINUMAN DINGIN', x + w / 2, ft + 8, 9, '#fff');
  } else {
    box3d(g, x, y0, y1, w, h, '#f4f6f7', '#fbfcfc', '#b8c4c9');
    const tiers = 3, th = (h - 20) / tiers, per = Math.ceil(prods.length / tiers), slotW = (w - 8) / per;
    for (let t = 0; t < tiers; t++) {
      const top = ft + 16 + t * th, lip = top + th - 3;
      g.fillStyle = '#dde4e7'; g.fillRect(x + 3, top, w - 6, th - 3);
      let list = prods.slice(t * per, (t + 1) * per); if (!list.length) list = prods.slice(0, per);
      list.forEach((p, k) => {
        const L = look(p.id), sz = L[0] === 'blister' ? th * 0.55 : L[0] === 'key' ? th * 0.8 : th - 6;
        const itemW = L[0] === 'blister' ? sz * 1.05 : L[0] === 'pet' ? sz * 0.46 : sz * 0.78;
        const cap = Math.max(1, Math.floor((slotW - 2) / itemW)), n = Math.min(cap, Math.ceil(cap * Math.min(1, qty(p.id) / 12)));
        const sx = x + 4 + k * slotW;
        for (let j = 0; j < cap; j++) {
          const cx = sx + itemW / 2 + 1 + j * itemW;
          if (j < n) { if (L[0] === 'blister') { for (let s = 0; s < 3; s++) A.product(g, 'blister', L[1], cx, lip - s * sz * 0.5, sz); } else A.product(g, L[0], L[1], cx, lip, sz); }
          else { g.strokeStyle = 'rgba(0,0,0,.12)'; g.setLineDash([2, 2]); g.strokeRect(cx - itemW / 2 + 1, lip - sz + 2, itemW - 2, sz - 2); g.setLineDash([]); }
        }
        if (expiredQty(p.id) > 0) { g.fillStyle = '#d84343'; g.beginPath(); g.arc(sx + 6, lip - sz + 4, 4.5, 0, 7); g.fill(); txt(g, '!', sx + 6, lip - sz + 4, 7, '#fff'); }
        rr(g, sx + 1, lip, Math.min(slotW - 2, 30), 8, 1, '#fff59d'); txt(g, rpTag(price(p.id)), sx + 1 + Math.min(slotW - 2, 30) / 2, lip + 4, 6.5, '#3e2723', 'center', 900);
      });
      g.fillStyle = '#90a4ae'; g.fillRect(x, lip, w, 2);
    }
    rr(g, x, ft, w, 15, [3, 3, 0, 0], cat.color); txt(g, cat.name.toUpperCase(), x + w / 2, ft + 8, cat.name.length > 16 ? 8 : 9.5, '#fff');
  }
  // label atas (top face) & talker promo
  const total = prods.reduce((s, p) => s + qty(p.id), 0);
  if (cat.id === day.promoCat) { rr(g, x + w - 8, ft + 22, 26, 16, 3, '#e53935'); txt(g, '-15%', x + w + 5, ft + 30, 8, '#fff'); poly(g, [[x + w - 8, ft + 38], [x + w - 2, ft + 38], [x + w - 8, ft + 44]], '#b71c1c'); }
  if (total === 0) { rr(g, x + 20, ft + 38, w - 40, 22, 6, 'rgba(216,67,67,.92)'); txt(g, 'KOSONG', x + w / 2, ft + 49, 12, '#fff'); }
  else if (total < 15) { rr(g, x + dx + 4, y0 - h - 10, 70, 14, 7, '#f5b301'); txt(g, `Stok menipis ${total}`, x + dx + 39, y0 - h - 3, 8, '#3b2a00'); }
}
function shelfSig(i) { const cat = shelfCat(i); return cat + D.products.filter(p => p.cat === cat).map(p => Math.min(12, qty(p.id)) + (expiredQty(p.id) ? 'e' : '')).join(',') + day.promoCat; }
function drawLocked(g, i) {
  const r = shelfRect(i), { x, y0, y1, w, h } = r, dx = SH.depth * SKEW, ft = y1 - h;
  g.setLineDash([6, 5]); g.strokeStyle = '#9fb3ab'; g.lineWidth = 1.5;
  poly(g, [[x, ft], [x + w, ft], [x + w + dx, y0 - h], [x + dx, y0 - h]], 'rgba(255,255,255,.35)', '#9fb3ab'); g.strokeRect(x, ft, w, h); poly(g, [[x + w, ft], [x + w + dx, y0 - h], [x + w + dx, y0], [x + w, y1]], 'rgba(0,0,0,.04)', '#9fb3ab'); g.setLineDash([]);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 1, ft + 1, w - 2, h - 2);
  const cx = x + w / 2, cy = ft + 36; g.strokeStyle = '#78909c'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy - 6, 7, Math.PI, 0); g.stroke(); rr(g, cx - 10, cy - 6, 20, 15, 3, '#78909c'); g.fillStyle = '#eceff1'; g.fillRect(cx - 1.5, cy - 1, 3, 6);
  const cat = catById[D.shelfOrder[i]];
  txt(g, cat.name, cx, ft + 64, 10, '#5d736c');
  txt(g, i === S.shelves ? rp(shelfCost()) : 'Terkunci', cx, ft + 80, i === S.shelves ? 11 : 10, i === S.shelves ? '#0b7a5a' : '#90a4ae');
}
function drawCounter(g) {
  const th = theme(), c = COUNTER;
  box3d(g, c.x, c.y0, c.y1, c.w, c.h, th.accent, '#fafafa', shade(th.accent, 0.7));
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(c.x, c.y1 - c.h, c.w, 10);
  txt(g, '℞  APOTEKER', c.x + c.w / 2, c.y1 - c.h / 2 + 4, 18, '#fff');
  A.product(g, 'box', '#ef9a9a', c.x + 40, c.y1 - c.h - 4, 16); A.product(g, 'bottle', '#90caf9', c.x + 60, c.y1 - c.h - 4, 16);
  rr(g, c.x + 220, c.y1 - c.h - 16, 34, 12, 2, '#cfd8dc'); txt(g, '📋', c.x + 120, c.y1 - c.h - 10, 12, '#000');
}
function drawKasir(g) {
  const c = KASIR;
  box3d(g, c.x, c.y0, c.y1, c.w, c.h, '#6d4c41', '#8d6e63', '#4e342e');
  const tt = c.y1 - c.h; // permukaan depan atas
  poly(g, [[c.x + 6, tt - 2], [c.x + 96, tt - 2], [c.x + 96 + 12, c.y0 - c.h + 2], [c.x + 6 + 12, c.y0 - c.h + 2]], '#3e2723');
  for (let k = 0; k < 6; k++) { g.fillStyle = '#5d4037'; g.fillRect(c.x + 10 + k * 15, tt - 12, 8, 9); }
  rr(g, c.x + 112, tt - 40, 48, 34, 4, '#263238'); rr(g, c.x + 116, tt - 36, 40, 25, 2, '#4fc3f7'); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(c.x + 118, tt - 34, 14, 3); g.fillStyle = '#263238'; g.fillRect(c.x + 132, tt - 6, 8, 5);
  rr(g, c.x + 206, tt - 22, 24, 22, 4, '#37474f'); rr(g, c.x + 209, tt - 19, 18, 7, 2, '#a5d6a7'); g.fillStyle = '#90a4ae'; for (let k = 0; k < 6; k++) g.fillRect(c.x + 210 + (k % 3) * 6, tt - 10 + Math.floor(k / 3) * 4, 4, 2);
  txt(g, 'KASIR', c.x + 170, c.y1 - 18, 18, '#fff');
  rr(g, c.x - 4, tt - 30, 92, 20, 6, '#ffeb3b'); txt(g, '🛒 KASIR 1', c.x + 42, tt - 20, 11, '#3e2723');
}
function drawCustomer(c) {
  const moving = c.path.length > 0;
  P.draw(ctx, c.look, c.x, c.y, c.phase, moving, { mood: c.state === 'leave' ? c.mood : null, reach: c.reach > 0, basket: c.type === 'shop' && c.items.length ? c.items.map(i => look(i.id)[1]) : null });
  const headY = c.y - 70 * c.look.scale;
  if (c.vip) emoji(ctx, '👑', c.x, headY - 6, 18);
  if (c.member && c.type === 'shop') { rr(ctx, c.x + 10, c.y - 36, 13, 9, 2, '#1565c0'); ctx.fillStyle = '#ffd54f'; ctx.fillRect(c.x + 12, c.y - 34, 4, 3); }
  if (c.state === 'leave') { if (c.mood === 'happy') { rr(ctx, c.x + 10, c.y - 30, 14, 16, 2, '#fff', '#0b7a5a', 1.5); } emoji(ctx, c.mood === 'happy' ? '😊' : c.mood === 'angry' ? '💢' : '😞', c.x + 18, headY, 16); return; }
  if ((c.state === 'kasir' || c.state === 'counter') && !moving) {
    const icon = c.type === 'shop' ? '🧺' : c.type === 'rx' ? '📄' : '💬', by = headY - 46;
    rr(ctx, c.x - 20, by, 40, 36, 10, '#fff', c.vip ? '#f5b301' : '#0b7a5a');
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(c.x - 5, by + 36); ctx.lineTo(c.x + 5, by + 36); ctx.lineTo(c.x, by + 42); ctx.fill();
    emoji(ctx, icon, c.x, by + 18, 20);
    const f = 1 - c.patience / c.maxPatience;
    rr(ctx, c.x - 20, by - 8, 40, 5, 3, 'rgba(0,0,0,.15)'); rr(ctx, c.x - 20, by - 8, 40 * Math.max(0, f), 5, 3, f > 0.5 ? '#43a047' : f > 0.25 ? '#f5b301' : '#d84343');
  }
}
function drawScene() {
  const list = [];
  for (let i = 0; i < 10; i++) { const r = shelfRect(i); list.push({ y: r.y1, f: () => { const pad = 24; if (i < S.shelves) sprite('s' + i, shelfSig(i) + S.theme, r.x - pad, r.y0 - r.h - pad, r.w + SH.dx + pad * 2 + 10, r.h + SH.depth + pad * 2, g => drawShelf(g, i)); else sprite('l' + i, 'L' + S.shelves + shelfCost(), r.x - 10, r.y0 - r.h - 10, r.w + SH.dx + 30, r.h + SH.depth + 20, g => drawLocked(g, i)); } }); }
  list.push({ y: 175, f: () => P.draw(ctx, staff.apoteker, COUNTER.x + 145, 175, 0, false) });
  list.push({ y: COUNTER.y1, f: () => sprite('counter', S.theme, COUNTER.x - 10, COUNTER.y0 - COUNTER.h - 30, COUNTER.w + 40, COUNTER.h + 50, drawCounter) });
  list.push({ y: 420, f: () => P.draw(ctx, staff.kasir, KASIR.x + 182, 420, 0, false) });
  list.push({ y: KASIR.y1, f: () => sprite('kasir', 'k', KASIR.x - 10, KASIR.y0 - KASIR.h - 40, KASIR.w + 40, KASIR.h + 60, drawKasir) });
  const v = D.vehicles.find(v => v.id === S.vehicle);
  if (v) list.push({ y: 640, f: () => {
    if (delivery.busy > 0) { rr(ctx, 1110, 612, 160, 36, 10, 'rgba(255,255,255,.88)'); txt(ctx, `${v.emoji} antar ${Math.ceil(delivery.busy)} dtk`, 1190, 630, 16, '#0b5a43'); }
    else { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(1236, 646, 26, 6, 0, 0, 7); ctx.fill(); emoji(ctx, v.emoji, 1235, 624, 42); const left = delivery.orders.filter(o => !o.done).length; if (left) { rr(ctx, 1250, 596, 24, 22, 11, '#d84343'); txt(ctx, String(left), 1262, 607, 13, '#fff'); } } } });
  customers.forEach(c => list.push({ y: c.y, f: () => drawCustomer(c) }));
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  for (const f of flies) { const t = f.t, x = f.x0 + (f.x1 - f.x0) * t, y = f.y0 + (f.y1 - f.y0) * t - Math.sin(t * Math.PI) * 30; const L = look(f.id); A.product(ctx, L[0], L[1], x, y, 16); }
}
function drawFloats(dt) {
  for (const f of floats) { f.t += dt; ctx.globalAlpha = Math.max(0, 1 - f.t / 1.8); ctx.font = '800 22px Nunito,sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.textAlign = 'center'; ctx.strokeText(f.text, f.x, f.y - f.t * 40); txt(ctx, f.text, f.x, f.y - f.t * 40, 22, f.color); }
  ctx.globalAlpha = 1; floats = floats.filter(f => f.t < 1.8);
}
function drawOverlay() {
  const kq = queueOf('kasir').filter(c => !c.path.length).length, cq = queueOf('counter').filter(c => !c.path.length).length;
  ctx.globalAlpha = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(performance.now() / 200));
  if (kq) txt(ctx, '👆 Ketuk untuk bayar', 1272, KASIR.y1 + 18, 15, '#b07d00', 'right');
  if (cq) txt(ctx, '👆 Ketuk untuk melayani', 1035, 362, 15, '#b07d00');
  ctx.globalAlpha = 1;
  if (isRush() && !day.ended) { rr(ctx, 350, 620, 300, 30, 15, '#ff7043'); txt(ctx, '⏰ JAM SIBUK! Pelanggan membludak', 500, 635, 14, '#fff'); }
  if (day.ended && !day.reportShown) { rr(ctx, 440, 300, 400, 60, 16, 'rgba(0,0,0,.65)'); txt(ctx, '🌙 Toko tutup… melayani sisa pelanggan', 640, 330, 19, '#fff'); }
}
let hudCache = '';
function updateHUD() {
  const vals = [`Hari ${S.day} · ${clockText()}`, rp(S.cash), `💎 ${S.diamonds}`, `Lv ${S.level}`, `⭐ ${avgRating().toFixed(1)}`, WEATHER[day.weather].icon, S.muted ? '🔇' : '🔊', (D.vehicles.find(v => v.id === S.vehicle) || { emoji: '🛵' }).emoji + ' Antar', `🎯 Misi ${day.missions.filter(m => m.done).length}/3`];
  $('#h-time').style.width = Math.min(100, day.t / day.len * 100) + '%';
  $('#h-xp').style.width = (S.xp / xpNeed(S.level) * 100) + '%';
  const k = vals.join('|'); if (k === hudCache) return; hudCache = k;
  ['#h-day', '#h-cash', '#h-dia', '#h-lvl', '#h-rep', '#h-weather', '#h-mute', '#b-antar', '#b-misi'].forEach((s, i) => $(s).textContent = vals[i]);
}

// ---------- LOOP ----------
function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
  if (!paused) {
    day.t += dt;
    if (!day.ended) {
      spawnT -= dt;
      if (spawnT <= 0) {
        const wasEmpty = !customers.some(c => c.x < 110); spawnCustomer(); if (wasEmpty) SFX.chime();
        const base = Math.max(2.4, 7.2 - S.rep / 25 - S.shelves * 0.18 - S.level * 0.1 - Math.min(1.2, S.members * 0.03));
        spawnT = base * (isRush() ? 0.45 : 1) * rnd(0.7, 1.3);
      }
      if (isRush() && !day.rushShown) { day.rushShown = true; SFX.chime(); }
      if (day.t >= day.len) day.ended = true;
    } else if (!day.reportShown && (!customers.length || day.t > day.len + 40)) { customers = []; endDayReport(); }
    if (delivery.busy > 0) { delivery.busy -= dt; if (delivery.busy <= 0) { delivery.busy = 0; if (delivery.reward) { earn(delivery.reward, 1190, 590); addXP(12); changeRep(1); day.delivered++; SFX.ding(); } } }
    updateCustomers(dt);
  }
  ctx.setTransform(K, 0, 0, K, 0, 0);
  drawStatic(); drawDynamicWall(now); drawScene(); drawOverlay(); drawFloats(paused ? 0 : dt); updateHUD();
  requestAnimationFrame(tick);
}

newDay(); fit();
if (!S.tutorialDone || S.notice) tutorial();
requestAnimationFrame(t => { lastT = t; tick(t); });
window.__game = { version: GAME_VERSION, get S() { return S; }, get day() { return day; }, get customers() { return customers; }, spawnCustomer, pickingModal, upsellModal, openDiamond, openUpgrade, openStock, openDelivery, openMissions, closeModal, qty, rp, get K() { return K; } };
})();

// Apotek Sehat Mart v2 — plain JS + Canvas, tanpa build step.
// Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.
(() => {
'use strict';
const GAME_VERSION = '2.0.0';
window.GAME_VERSION = GAME_VERSION;
const W = 1280, H = 720;
const D = window.GAME_DATA, P = window.People;
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const SAVE_KEY = 'apotekSehatMart_v2', OLD_KEY = 'apotekSehatMart_v1';
const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rp = n => (n < 0 ? '-Rp' : 'Rp') + String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const rpShort = n => n >= 1e6 ? 'Rp' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',') + ' jt' : rp(n);
const prodById = Object.fromEntries(D.products.map(p => [p.id, p]));
const catById = Object.fromEntries(D.categories.map(c => [c.id, c]));

// ---------- SUARA (WebAudio, tanpa file) ----------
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
function freshStock(day) {
  const st = {};
  D.products.forEach(p => { st[p.id] = [{ q: rint(4, 6), ed: day + rint(2, 4) }, { q: rint(5, 8), ed: day + rint(6, 12) }]; });
  return st;
}
function defaultState() {
  return { v: 2, cash: 1500000, diamonds: 20, xp: 0, level: 1, rep: 50, day: 1, shelves: 4,
    theme: 'standar', ownedThemes: ['standar'], vehicle: null, ownedVehicles: [],
    stock: freshStock(1), ratings: [], reviews: [], members: 0, muted: false,
    starterBought: false, tutorialDone: false, totalServed: 0, notice: null };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.v === 2) { const d = defaultState(); const m = Object.assign(d, s); D.products.forEach(p => { if (!Array.isArray(m.stock[p.id])) m.stock[p.id] = [{ q: 8, ed: m.day + 8 }]; }); return m; }
  } catch (e) {}
  // migrasi dari v1 (koin → Rupiah, stok direset)
  try {
    const o = JSON.parse(localStorage.getItem(OLD_KEY));
    if (o && o.stock) {
      const d = defaultState();
      d.level = o.level || 1; d.rep = o.rep ?? 50; d.day = o.day || 1; d.diamonds = o.diamonds || 20;
      d.shelves = Math.min(10, Math.max(4, o.shelves || 4));
      d.ownedThemes = (o.ownedThemes || ['standar']).filter(t => D.themes.some(x => x.id === t)); if (!d.ownedThemes.includes('standar')) d.ownedThemes.unshift('standar');
      d.theme = d.ownedThemes.includes(o.theme) ? o.theme : 'standar';
      d.ownedVehicles = (o.ownedVehicles || []).filter(v => D.vehicles.some(x => x.id === v)); d.vehicle = d.ownedVehicles.includes(o.vehicle) ? o.vehicle : null;
      d.cash = 1500000 + (d.level - 1) * 250000; d.stock = freshStock(d.day); d.tutorialDone = false;
      d.notice = 'Simpanan versi lama dipindahkan ke v2: level, hari, permata, rak, tema & kendaraan tetap. Uang kini dalam Rupiah dan stok diisi ulang.';
      localStorage.removeItem(OLD_KEY);
      return d;
    }
  } catch (e) {}
  return defaultState();
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
let S = load();

// ---------- STOK (batch + tanggal kedaluwarsa, FEFO) ----------
const qty = id => S.stock[id].reduce((s, b) => s + b.q, 0);
const expiredQty = id => S.stock[id].filter(b => b.ed < S.day).reduce((s, b) => s + b.q, 0);
const nextBatch = id => S.stock[id].filter(b => b.q > 0).sort((a, b) => a.ed - b.ed)[0];
function take(id, n) { // FEFO: ambil yang paling dulu kedaluwarsa. Kembalikan jumlah unit kedaluwarsa yang terambil.
  let exp = 0; const bs = S.stock[id].sort((a, b) => a.ed - b.ed);
  for (const b of bs) { if (n <= 0) break; const k = Math.min(n, b.q); b.q -= k; n -= k; if (b.ed < S.day) exp += k; }
  S.stock[id] = bs.filter(b => b.q > 0); return exp;
}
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

// ---------- SKALA LAYAR ----------
function fit() {
  const g = $('#game'), sc = Math.min(innerWidth / W, innerHeight / H);
  g.style.transform = `scale(${sc})`; g.style.left = ((innerWidth - W * sc) / 2) + 'px'; g.style.top = ((innerHeight - H * sc) / 2) + 'px';
  g.dataset.scale = sc;
}
addEventListener('resize', fit); fit();

// ---------- LAYOUT ----------
const TOP = 56, BOTTOM = 654;
const DOOR = { x: 46, y: 612 };
const AISLE = [312, 506];
const CORR_X = 905;
const KASIR = { x: 1000, y: 452, w: 240, h: 58 };
const COUNTER = { x: 960, y: 186, w: 290, h: 56 };
function shelfRect(i) { const row = i < 5 ? 0 : 1, col = i % 5; return { x: 80 + col * 162, y: row ? 392 : 196, w: 138, h: 92, row }; }
const shelfCat = i => D.shelfOrder[i];
const unlockedCats = () => [...new Set(D.shelfOrder.slice(0, S.shelves))];
const kasirQueuePos = i => ({ x: 1100 - i * 50, y: 606 });
const counterQueuePos = i => ({ x: 1110 - i * 50, y: 388 });

// ---------- HARI ----------
const WEATHER = { cerah: { icon: '☀️', name: 'Cerah' }, hujan: { icon: '🌧️', name: 'Musim hujan — flu meningkat' }, panas: { icon: '🥵', name: 'Panas terik — minuman laris' } };
const MISSIONS = [
  { key: 'served', text: n => `Layani ${n} pelanggan`, n: () => rint(10, 16), reward: { cash: 150000 } },
  { key: 'rxOk', text: n => `Resep tepat ${n}x`, n: () => rint(2, 3), reward: { diamonds: 2 } },
  { key: 'swOk', text: n => `Swamedikasi/rujukan tepat ${n}x`, n: () => rint(2, 4), reward: { cash: 120000 } },
  { key: 'referOk', text: () => 'Rujuk 1 kasus bahaya dengan benar', n: () => 1, reward: { diamonds: 2 } },
  { key: 'promoSold', text: n => `Jual ${n} produk promo`, n: () => rint(4, 7), reward: { cash: 100000 } },
  { key: 'newMembers', text: n => `Dapatkan ${n} member baru`, n: () => 2, reward: { cash: 100000 } },
  { key: 'expRemoved', text: () => 'Buang produk kedaluwarsa dari rak', n: () => 1, reward: { cash: 80000 } }
];
let day, customers, floats, paused = false, lastT = 0, spawnT = 2, nextId = 1, delivery, doorOpen = 0;
const staff = { apoteker: P.make('apoteker'), kasir: P.make('kasir') };
function newDay() {
  if (delivery && delivery.busy > 0) S.cash += delivery.reward;
  const w = S.day === 1 ? 'cerah' : pick(['cerah', 'cerah', 'hujan', 'hujan', 'panas']);
  const promoCat = pick(unlockedCats());
  const pool = shuffle(MISSIONS.filter(m => m.key !== 'expRemoved' || D.products.some(p => expiredQty(p.id) > 0)));
  day = { t: 0, len: 150, ended: false, reportShown: false, income: 0, spent: 0, served: 0, rxOk: 0, rxBad: 0, swOk: 0, swBad: 0, referOk: 0,
    lost: 0, repStart: S.rep, delivered: 0, promoSold: 0, newMembers: 0, expRemoved: 0, expiredSold: 0, weather: w, promoCat, rushShown: false, todayReviews: [],
    missions: pool.slice(0, 3).map(m => { const n = m.n(); return { key: m.key, n, text: m.text(n), reward: m.reward, done: false }; }) };
  customers = []; floats = []; spawnT = 1.5;
  delivery = { orders: makeOrders(), busy: 0, current: null };
}
function makeOrders() {
  const v = D.vehicles.find(v => v.id === S.vehicle); if (!v) return [];
  const names = ['Bu Ani (Perum Melati)', 'Pak Rahmat (Jl. Kenanga)', 'Kak Dina (Kos Mawar)', 'Klinik Sehati', 'Bu Siti (Gg. Anggrek)', 'Pak Eko (Ruko Baru)'];
  const cats = unlockedCats(); const out = [];
  for (let i = 0; i < v.orders; i++) {
    const items = {}; const n = rint(2, 4);
    for (let k = 0; k < n; k++) { const p = pick(D.products.filter(p => cats.includes(p.cat) && p.id !== 'tensi')); items[p.id] = (items[p.id] || 0) + 1; }
    out.push({ name: pick(names), items, done: false });
  }
  return out;
}
const isRush = () => day.t > 62 && day.t < 88;
function clockText() { const m = 8 * 60 + Math.min(1, day.t / day.len) * 13 * 60; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60 / 15) * 15).padStart(2, '0'); }

// ---------- PELANGGAN ----------
function spawnCustomer(force) {
  if (customers.length >= 10) return;
  let r = Math.random();
  const swRate = day.weather === 'hujan' ? 0.27 : 0.19;
  const type = force || (r < 1 - 0.2 - swRate ? 'shop' : r < 0.8 ? 'rx' : 'sw');
  const c = { id: nextId++, type, x: -30, y: DOOR.y, path: [], state: 'enter', patience: 0, maxPatience: 34, items: [], wait: 0, phase: Math.random() * 6, member: Math.random() < Math.min(0.6, 0.2 + S.members * 0.01) };
  if (type === 'shop') {
    c.look = P.random(); c.vip = Math.random() < 0.08; if (c.vip) { c.maxPatience = 20; }
    let s = Math.floor(Math.random() * S.shelves);
    const promoIdx = [...Array(S.shelves).keys()].filter(i => shelfCat(i) === day.promoCat);
    const drinkIdx = [...Array(S.shelves).keys()].filter(i => shelfCat(i) === 'minuman');
    if (promoIdx.length && Math.random() < 0.3) s = pick(promoIdx);
    if (day.weather === 'panas' && drinkIdx.length && Math.random() < 0.3) s = pick(drinkIdx);
    if (day.weather === 'hujan' && Math.random() < 0.25) s = 0;
    const sr = shelfRect(s); c.shelf = s;
    c.path = [{ x: DOOR.x, y: DOOR.y }, { x: DOOR.x, y: AISLE[sr.row] }, { x: sr.x + sr.w / 2 + rnd(-20, 20), y: AISLE[sr.row] }];
  } else {
    if (type === 'rx') { c.case = pick(D.prescriptions); c.look = P.random(); c.patient = pick(['Ny. Rahma, 42 th', 'Tn. Bagus, 51 th', 'Ny. Fitri, 30 th', 'Tn. Haris, 63 th', 'Ny. Ratna, 47 th', 'Tn. Yusuf, 39 th']); }
    else {
      const pool = D.complaints.flatMap(cs => Array(day.weather === 'hujan' && cs.tag === 'flu' ? 3 : day.weather === 'panas' && cs.tag === 'panas' ? 3 : 1).fill(cs));
      c.case = pick(pool); c.look = P.make(c.case.look);
    }
    c.path = [{ x: DOOR.x, y: DOOR.y }, { x: DOOR.x, y: AISLE[0] }, { x: CORR_X, y: AISLE[0] }];
    c.state = 'toCounter';
  }
  customers.push(c);
}
function pickItems(c) {
  const cats = [shelfCat(c.shelf), ...shuffle(unlockedCats()).slice(0, 1)];
  const n = c.vip ? rint(3, 5) : rint(1, 3), items = [];
  for (let k = 0; k < n; k++) {
    const pool = D.products.filter(p => cats.includes(p.cat) && qty(p.id) > 0 && (p.id !== 'tensi' || Math.random() < 0.12));
    if (!pool.length) break;
    const p = pick(pool); const exp = take(p.id, 1); items.push({ id: p.id, exp });
  }
  return items;
}
function leave(c, mood) {
  c.state = 'leave'; c.mood = mood;
  const pts = [];
  if (c.x > CORR_X - 10) pts.push({ x: CORR_X, y: c.y }, { x: CORR_X, y: 636 }); else pts.push({ x: DOOR.x, y: c.y });
  pts.push({ x: DOOR.x, y: 636 }, { x: -40, y: 636 });
  c.path = pts;
}
const queueOf = kind => customers.filter(c => c.state === kind).sort((a, b) => a.qAt - b.qAt);
function updateCustomers(dt) {
  for (const c of customers) {
    if (c.path.length) {
      c.phase += dt * 10;
      const p = c.path[0], dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy), sp = (c.look.cane ? 120 : 165) * dt;
      if (d <= sp) { c.x = p.x; c.y = p.y; c.path.shift(); } else { c.x += dx / d * sp; c.y += dy / d * sp; }
      continue;
    }
    if (c.state === 'enter') { c.state = 'browse'; c.wait = rnd(1.4, 2.4); }
    else if (c.state === 'browse') {
      c.wait -= dt;
      if (c.wait <= 0) {
        c.items = pickItems(c);
        if (!c.items.length) { float(c.x, c.y - 80, 'Stok habis! 😞', '#d84343'); changeRep(-2); rate(2, c); day.lost++; leave(c, 'sad'); }
        else { c.state = 'kasir'; c.qAt = performance.now() + Math.random(); c.path = [{ x: CORR_X, y: c.y }, { x: CORR_X, y: 606 }]; }
      }
    } else if (c.state === 'toCounter') { c.state = 'counter'; c.qAt = performance.now() + Math.random(); }
    if (c.state === 'kasir' || c.state === 'counter') {
      const q = queueOf(c.state), i = q.indexOf(c);
      const pos = c.state === 'kasir' ? kasirQueuePos(i) : counterQueuePos(i);
      if (Math.abs(pos.x - c.x) > 2 || Math.abs(pos.y - c.y) > 2) c.path = [pos];
      else { c.patience += dt; if (c.patience > c.maxPatience) { float(c.x, c.y - 90, 'Kelamaan! 😠', '#d84343'); changeRep(-3); rate(1, c, 'Ditinggal nunggu lama, kecewa.'); day.lost++; SFX.err(); leave(c, 'angry'); } }
    }
  }
  customers = customers.filter(c => !(c.state === 'leave' && !c.path.length));
}

// ---------- REWARD / STATUS ----------
function float(x, y, text, color = '#0b7a5a') { floats.push({ x, y, text, color, t: 0 }); }
function earn(n, x, y) { S.cash += n; day.income += n; if (x != null) float(x, y, '+' + rp(n), '#b07d00'); }
const xpNeed = l => Math.round(80 + l * 60);
function addXP(n) {
  S.xp += n;
  while (S.xp >= xpNeed(S.level)) { S.xp -= xpNeed(S.level); S.level++; S.diamonds += 5; S.cash += 100000; float(640, 330, `NAIK LEVEL ${S.level}! +5 💎 +Rp100.000`, '#7b1fa2'); SFX.level(); }
}
function changeRep(n) { S.rep = Math.max(0, Math.min(100, S.rep + n)); }
function rate(stars, c, text) {
  S.ratings.push(stars); if (S.ratings.length > 40) S.ratings.shift();
  if (Math.random() < 0.5 || stars <= 2) {
    const rv = { stars, text: text || pick(D.reviews[stars]), name: c && c.case && c.case.who ? c.case.who.split(',')[0] : pick(['Rina', 'Dodi', 'Sinta', 'Agus', 'Maya', 'Fajar', 'Lina', 'Hadi']), day: S.day };
    S.reviews.unshift(rv); S.reviews = S.reviews.slice(0, 30); day.todayReviews.push(rv);
  }
}
const avgRating = () => S.ratings.length ? S.ratings.reduce((a, b) => a + b, 0) / S.ratings.length : 4;
function checkMissions() {
  for (const m of day.missions) if (!m.done && day[m.key] >= m.n) {
    m.done = true;
    if (m.reward.cash) { S.cash += m.reward.cash; }
    if (m.reward.diamonds) S.diamonds += m.reward.diamonds;
    float(640, 300, `🎯 Misi selesai! ${m.reward.cash ? '+' + rp(m.reward.cash) : '+' + m.reward.diamonds + ' 💎'}`, '#6a1b9a'); SFX.level();
  }
}
const price = id => Math.round(prodById[id].sell * (prodById[id].cat === day.promoCat ? 0.85 : 1) / 100) * 100;

// ---------- KASIR ----------
function checkout() {
  const q = queueOf('kasir').filter(c => !c.path.length); if (!q.length) return;
  const c = q[0];
  const good = c.items.filter(i => !i.exp), bad = c.items.filter(i => i.exp);
  let total = good.reduce((s, i) => s + price(i.id), 0);
  if (c.vip) total = Math.round(total * 1.2 / 100) * 100;
  day.promoSold += good.filter(i => prodById[i.id].cat === day.promoCat).length;
  if (bad.length) {
    changeRep(-8); day.expiredSold += bad.length; rate(1, c, 'Dapat barang KEDALUWARSA! 😡'); SFX.err();
    float(c.x, c.y - 110, `⚠️ ${bad.length} barang KEDALUWARSA! Reputasi -8`, '#d84343');
  } else { changeRep(c.vip ? 2 : 1); rate(c.vip || avgRating() > 4 ? 5 : rint(4, 5), c); }
  if (total) { earn(total, c.x, c.y - 90); SFX.ding(); }
  if (c.member) float(c.x + 40, c.y - 60, `💳 +${Math.floor(total / 10000)} poin`, '#1565c0');
  else if (!bad.length && Math.random() < 0.18) { S.members++; day.newMembers++; float(c.x + 40, c.y - 60, '💳 Daftar member!', '#1565c0'); }
  addXP(3 + c.items.length + (c.vip ? 5 : 0)); day.served++; S.totalServed++; leave(c, bad.length ? 'angry' : 'happy'); checkMissions();
}

// ---------- AMBIL OBAT (DRAG KE KERANJANG) ----------
function openCounter() {
  const q = queueOf('counter').filter(c => !c.path.length); if (!q.length) return;
  pickingModal(q[0]);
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
    const ob = shuffle(pool.filter(p => p.cat === 'obat')).slice(0, 3), ot = shuffle(pool.filter(p => p.cat !== 'obat')).slice(0, 3);
    cards = shuffle([...need, ...ob, ...ot].map(p => typeof p === 'string' ? p : p.id)).slice(0, 8);
    if (cs.need === null) cards = shuffle([...ob, ...ot, ...shuffle(D.products.filter(p => p.cat === 'keras')).slice(0, 2)].map(p => p.id));
    need.forEach(id => { if (!cards.includes(id)) cards[Math.floor(Math.random() * cards.length)] = id; });
  }
  const basket = {}; let rule = -1;
  const ruleOpts = isRx ? shuffle([{ label: cs.rule, ok: true }, ...cs.wrong.map(w => ({ label: w, ok: false }))]) : [];
  const resepHtml = isRx ? `<div class="resep">dr. Sinta Lestari (fiktif)<br><b>R/ ${cs.r}</b><br><b>${cs.s}</b><br><span style="font-size:15px">Pro: ${c.patient}</span></div>
      <button class="btn sec small" id="abbr">📖 Kamus singkatan</button>`
    : `<div class="complaint"><b>${cs.who}</b><br>“${cs.text}”</div><div class="muted">Cek umur, kehamilan & tanda bahaya sebelum memberi obat bebas.</div>`;
  function cardHtml(id) {
    const p = prodById[id], q = qty(id) - (basket[id] || 0);
    return `<div class="pcard ${q <= 0 ? 'empty' : ''}" data-id="${id}"><div class="pbox" style="background:${catById[p.cat].box[D.products.indexOf(p) % 4]}">${p.emoji}</div>
      <div class="pname">${p.name}</div><div class="pgen">${p.gen} · ${p.unit}</div>
      <div class="pmeta"><span>${rp(price(id))}</span><span>Stok ${q}</span></div>${edLabel(id)}</div>`;
  }
  function basketHtml() {
    const ids = Object.keys(basket);
    if (!ids.length) return '<div class="drophint">⬇️ Tarik (drag) produk ke sini</div>';
    return ids.map(id => `<div class="bitem"><span>${prodById[id].emoji} ${prodById[id].name}</span>
      <span class="qty"><button data-m="${id}">−</button><b>${basket[id]}</b><button data-p="${id}">+</button><button data-x="${id}" class="x">✕</button></span></div>`).join('')
      + `<div class="btotal">Total: <b>${rp(ids.reduce((s, id) => s + price(id) * basket[id], 0))}</b></div>`;
  }
  function render() {
    modal(`<div class="pick">
      <div class="pleft"><h2>${isRx ? '📄 Resep' : '💬 Keluhan'}</h2>${resepHtml}
        ${isRx ? `<h3>Etiket aturan pakai</h3>${ruleOpts.map((o, i) => `<button class="opt small ${rule === i ? 'sel' : ''}" data-r="${i}">${o.label}</button>`).join('')}` : ''}
      </div>
      <div class="pmid"><h3>${isRx ? 'Rak obat resep (belakang meja)' : 'Ambil dari rak'}</h3><div class="pgrid">${cards.map(cardHtml).join('')}</div></div>
      <div class="pright"><h3>🧺 Keranjang</h3><div id="basket" class="basket">${basketHtml()}</div>
        <button class="btn" id="give" ${!Object.keys(basket).length || (isRx && rule < 0) ? 'disabled' : ''}>✅ Serahkan</button>
        ${isRx ? '<button class="btn sec small" id="cant">❌ Tidak bisa dilayani</button>' : '<button class="btn warn" id="refer">🏥 Rujuk ke dokter</button>'}
      </div></div>`, true);
    $$('.pcard').forEach(el => makeDraggable(el, id => { if (qty(id) - (basket[id] || 0) > 0) { basket[id] = (basket[id] || 0) + 1; SFX.pop(); render(); } else SFX.err(); }));
    $$('[data-p]').forEach(b => b.onclick = () => { const id = b.dataset.p; if (qty(id) - basket[id] > 0) basket[id]++; render(); });
    $$('[data-m]').forEach(b => b.onclick = () => { const id = b.dataset.m; if (--basket[id] <= 0) delete basket[id]; render(); });
    $$('[data-x]').forEach(b => b.onclick = () => { delete basket[b.dataset.x]; render(); });
    $$('[data-r]').forEach(b => b.onclick = () => { rule = +b.dataset.r; SFX.click(); render(); });
    if ($('#abbr')) $('#abbr').onclick = () => alertAbbr(render);
    $('#give').onclick = () => finish('give');
    if ($('#refer')) $('#refer').onclick = () => finish('refer');
    if ($('#cant')) $('#cant').onclick = () => finish('cant');
  }
  function finish(action) {
    let exp = 0, paid = 0;
    const given = Object.entries(basket);
    if (action === 'give') given.forEach(([id, n]) => { exp += take(id, n); paid += price(id) * n; });
    let rep = 0, xp = 2, msg, ok = false, detail = '';
    if (isRx) {
      if (action === 'cant') { rep = -2; msg = '😕 Pasien pulang tanpa obat.'; }
      else {
        const goodIds = given.filter(([id]) => cs.ok.includes(id)), wrongIds = given.filter(([id]) => !cs.ok.includes(id));
        const qOk = goodIds.length === 1 && goodIds[0][1] === cs.qty, rOk = ruleOpts[rule] && ruleOpts[rule].ok;
        if (wrongIds.length) { rep = -5; xp = 3; msg = `❌ Ada obat yang SALAH: ${wrongIds.map(([id]) => prodById[id].name).join(', ')}`; paid = Math.round(paid * 0.5); }
        else if (qOk && rOk) { rep = 3; xp = 20; ok = true; paid += 5000; msg = '🎉 Sempurna! Obat, jumlah & etiket benar (+jasa resep Rp5.000)'; if (goodIds[0][0].startsWith('g_')) msg += ' · Pasien hemat pakai generik 👍'; }
        else { rep = -1; xp = 8; msg = !qOk ? `⚠️ Jumlahnya kurang tepat (resep minta ${cs.qty} ${prodById[cs.ok[0]].unit.split(' ')[0]})` : '⚠️ Obat benar, tapi etiket salah.'; }
      }
      detail = `Benar: <b>${cs.ok.map(id => prodById[id].name).join(' / ')}</b> × ${cs.qty}, etiket “${cs.rule}”. <span class="muted">${prodById[cs.lasa].name} = obat mirip nama (LASA), hati-hati!</span>`;
      if (ok) day.rxOk++; else day.rxBad++;
    } else {
      if (cs.need === null) {
        if (action === 'refer') { ok = true; rep = 4; xp = 25; msg = '🏥 Tepat! Kasus ini harus dirujuk.'; day.referOk++; }
        else { rep = cs.redflag ? -8 : -4; xp = 3; msg = '❌ Seharusnya DIRUJUK ke dokter, bukan diberi produk!'; }
      } else if (action === 'refer') { rep = -1; xp = 5; msg = '🙂 Aman, tapi sebenarnya bisa swamedikasi dengan produk yang tepat.'; }
      else {
        const ids = given.map(([id]) => id);
        const slotsOk = cs.need.every(slot => slot.some(id => ids.includes(id)));
        const extra = ids.filter(id => !cs.need.flat().includes(id));
        if (slotsOk && !extra.length) { ok = true; rep = 2; xp = 15; msg = '🎉 Saran & produk tepat!'; }
        else if (slotsOk) { rep = 0; xp = 8; msg = `⚠️ Produk utama benar, tapi ada yang tidak perlu: ${extra.map(id => prodById[id].name).join(', ')}`; }
        else { rep = -3; xp = 3; msg = '❌ Produknya kurang tepat.'; paid = Math.round(paid * 0.5); }
      }
      detail = (cs.need ? `Yang tepat: <b>${cs.need.map(s => s.map(id => prodById[id].name).join(' / ')).join(' + ')}</b>. ` : '') + cs.explain;
      if (ok) day.swOk++; else day.swBad++;
    }
    if (exp) { rep -= 8; day.expiredSold += exp; msg += ` · ⚠️ ${exp} unit KEDALUWARSA ikut diserahkan! (-8 reputasi)`; }
    if (paid > 0) earn(paid, c.x, c.y - 90);
    addXP(xp); changeRep(rep); day.served++; S.totalServed++;
    rate(exp ? 1 : ok ? 5 : rep < -3 ? 1 : 3, c, exp ? 'Dapat barang KEDALUWARSA! 😡' : !ok && rep <= -5 ? 'Obatnya salah, bahaya!' : null);
    (ok && !exp ? SFX.ok : SFX.err)();
    leave(c, ok && !exp ? 'happy' : 'sad'); checkMissions();
    modal(`<h2>${msg}</h2><div class="card">${detail}</div>
      <p>${paid ? '+' + rp(paid) + ' · ' : ''}+${xp} XP · Reputasi ${rep >= 0 ? '+' : ''}${rep}</p>
      <div class="disc">Game ini hiburan/edukasi, bukan acuan medis.</div>
      <div class="row end"><button class="btn" id="ok">Lanjut</button></div>`);
    $('#ok').onclick = closeModal;
  }
  render();
}
function makeDraggable(el, onDrop) {
  el.addEventListener('pointerdown', e => {
    if (el.classList.contains('empty')) { SFX.err(); return; }
    e.preventDefault(); audio();
    const g = $('#game'), sc = +g.dataset.scale || 1, gr = g.getBoundingClientRect(), r = el.getBoundingClientRect();
    const ghost = el.cloneNode(true); ghost.classList.add('ghost');
    const offX = (e.clientX - r.left) / sc, offY = (e.clientY - r.top) / sc;
    const place = ev => { ghost.style.left = ((ev.clientX - gr.left) / sc - offX) + 'px'; ghost.style.top = ((ev.clientY - gr.top) / sc - offY) + 'px'; };
    ghost.style.width = (r.width / sc) + 'px'; place(e); g.appendChild(ghost); el.classList.add('dragging');
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    const basket = $('#basket');
    const over = ev => { const b = basket.getBoundingClientRect(); return ev.clientX >= b.left && ev.clientX <= b.right && ev.clientY >= b.top && ev.clientY <= b.bottom; };
    const move = ev => { place(ev); basket.classList.toggle('hot', over(ev)); };
    const up = ev => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); ghost.remove(); el.classList.remove('dragging'); basket.classList.remove('hot'); if (ev.type === 'pointerup' && over(ev)) onDrop(el.dataset.id); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}
function alertAbbr(back) {
  modal(`<h2>📖 Kamus Singkatan Resep</h2><div class="grid">${D.abbreviations.map(a => `<div class="card"><b>${a[0]}</b> = ${a[1]}</div>`).join('')}</div>
    <div class="row end"><button class="btn" id="bk">Kembali</button></div>`, true);
  $('#bk').onclick = back;
}

// ---------- MODAL ----------
function modal(html, wide) { paused = true; $('#mbox').className = 'box' + (wide ? ' wide' : ''); $('#mbox').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); paused = false; save(); }
const closeBtn = () => `<button class="btn sec" id="x">Tutup</button>`;
function bindClose() { const x = $('#x'); if (x) x.onclick = closeModal; }

// ---------- STOK ----------
function openStock(cat) {
  const cats = [...unlockedCats(), 'keras']; cat = cats.includes(cat) ? cat : cats[0];
  const prods = D.products.filter(p => p.cat === cat);
  const anyExp = D.products.some(p => expiredQty(p.id) > 0);
  modal(`<h2>📦 Stok, Kedaluwarsa & Restock</h2>
    <div class="tabs wrap">${cats.map(c => `<button class="btn small ${c === cat ? '' : 'sec'}" data-c="${c}">${catById[c].emoji} ${catById[c].name}${catExpired(c) ? ' ⚠️' : ''}</button>`).join('')}</div>
    <div class="grid">${prods.map(p => { const e = expiredQty(p.id); return `<div class="card row"><span style="font-size:30px">${p.emoji}</span>
      <div style="flex:1"><b>${p.name}</b> <span class="muted">${p.unit}</span><br><span class="muted">Stok <b>${qty(p.id)}</b> · Beli ${rp(p.buy)} · Jual <span class="price">${rp(p.sell)}</span></span><br>${edLabel(p.id)} ${e ? `<b style="color:#d84343">${e} unit kedaluwarsa</b>` : ''}</div>
      <div class="col">${e ? `<button class="btn red small" data-e="${p.id}">🗑️ Buang ED</button>` : ''}<button class="btn small" data-b="${p.id}" ${S.cash < p.buy * 10 ? 'disabled' : ''}>+10 (${rpShort(p.buy * 10)})</button></div></div>`; }).join('')}</div>
    <p class="muted">💰 Kas: <b>${rp(S.cash)}</b>. Prinsip <b>FEFO</b> (First Expired First Out): yang ED-nya paling dekat terjual duluan. Produk kedaluwarsa wajib dibuang; menjualnya = reputasi anjlok.</p>
    <div class="row between"><div class="row"><button class="btn gold" id="all">Isi kategori ini ke 15</button>${anyExp ? '<button class="btn red" id="expall">🗑️ Buang semua yang kedaluwarsa</button>' : ''}</div>${closeBtn()}</div>`, true);
  $$('[data-c]').forEach(b => b.onclick = () => openStock(b.dataset.c));
  $$('[data-b]').forEach(b => b.onclick = () => { buyStock(prodById[b.dataset.b], 10); openStock(cat); });
  $$('[data-e]').forEach(b => b.onclick = () => { if (removeExpired(b.dataset.e)) { day.expRemoved++; checkMissions(); SFX.click(); } openStock(cat); });
  $('#all').onclick = () => { prods.forEach(p => buyStock(p, Math.max(0, 15 - (qty(p.id) - expiredQty(p.id))))); openStock(cat); };
  if ($('#expall')) $('#expall').onclick = () => { let n = 0; D.products.forEach(p => n += removeExpired(p.id)); if (n) { day.expRemoved++; checkMissions(); } openStock(cat); };
  bindClose();
}
function buyStock(p, n) {
  const cost = p.buy * n; if (n <= 0 || S.cash < cost) return false;
  S.cash -= cost; day.spent += cost; addStock(p.id, n); return true;
}

// ---------- UPGRADE ----------
const shelfCost = () => 750000 + (S.shelves - 4) * 400000;
function openUpgrade(tab = 'rak') {
  let body = '';
  if (tab === 'rak') {
    const next = S.shelves < 10 ? catById[D.shelfOrder[S.shelves]] : null;
    body = `<div class="card"><b>Rak terpasang: ${S.shelves}/10</b><br><span class="muted">Rak baru membuka kategori produk & membuat pelanggan lebih ramai.</span>
      ${next ? `<p>Rak berikutnya: <b>${next.emoji} ${next.name}</b></p><div class="row"><button class="btn" id="shc" ${S.cash < shelfCost() ? 'disabled' : ''}>Beli ${rp(shelfCost())}</button>
      <button class="btn gold" id="shd" ${S.diamonds < 30 ? 'disabled' : ''}>atau 30 💎</button></div>` : '<p>✅ Rak sudah maksimal.</p>'}</div>`;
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
      return `<div class="card row"><div style="flex:1"><b>📍 ${o.name}</b><br><span class="muted">${Object.entries(o.items).map(([id, n]) => prodById[id].emoji + ' ' + prodById[id].name + ' ×' + n).join(', ')}</span></div>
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
  modal(`<h2>🎯 Misi Harian</h2>${day.missions.map(m => `<div class="card row"><div style="flex:1"><b>${m.done ? '✅' : '⬜'} ${m.text}</b><br><span class="muted">Progres ${Math.min(day[m.key], m.n)}/${m.n}</span></div>
    <span class="price">${m.reward.cash ? rp(m.reward.cash) : m.reward.diamonds + ' 💎'}</span></div>`).join('')}
    <h3>Hari ini</h3><div class="card">${WEATHER[day.weather].icon} ${WEATHER[day.weather].name}<br>🏷️ Promo: <b>${catById[day.promoCat].name} diskon 15%</b><br>⏰ Jam sibuk sekitar 14:00–16:00 · 👑 Pelanggan VIP bayar +20%</div>
    <div class="row end">${closeBtn()}</div>`);
  bindClose();
}

// ---------- TOKO PERMATA (SIMULASI) ----------
function openDiamond() {
  modal(`<h2>💎 Toko Permata</h2>
    <div class="demo">⚠️ MODE DEMO — pembayaran belum aktif. Tidak ada uang sungguhan yang ditarik; permata diberikan gratis untuk uji coba.</div>
    <div class="grid">${D.diamondPackages.map(p => { const sold = p.once && S.starterBought;
      return `<div class="card row"><span style="font-size:38px">💎</span><div style="flex:1"><b>${p.label}</b> ${p.tag ? `<span class="muted">(${p.tag})</span>` : ''}<br><b>${p.diamonds} permata</b></div>
      <button class="btn gold" data-p="${p.id}" ${sold ? 'disabled' : ''}>${sold ? 'Terbeli' : p.price}</button></div>`; }).join('')}</div>
    <h3>Tukar permata → modal</h3><div class="row"><button class="btn" id="ex" ${S.diamonds < 10 ? 'disabled' : ''}>10 💎 → Rp250.000</button>
    <span class="muted">Permata gratis: naik level (+5), misi harian, hari sempurna (+3).</span></div>
    <div class="row end">${closeBtn()}</div>`);
  $$('[data-p]').forEach(b => b.onclick = async () => {
    const pkg = D.diamondPackages.find(p => p.id === b.dataset.p); b.disabled = true;
    try {
      const res = await window.Payment.purchase(pkg); // <-- satu-satunya hook pembayaran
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
    <li>🧺 Pelanggan belanja sendiri di rak lalu antre di <b>Kasir</b> → ketuk kasir untuk bayar.</li>
    <li>📄💬 Pasien resep/keluhan antre di <b>Meja Apoteker</b> → ketuk, lalu <b>tarik produk ke keranjang</b>, atur jumlah, pilih etiket, serahkan. Kasus bahaya → <b>Rujuk</b>.</li>
    <li>📦 Cek tanggal kedaluwarsa (FEFO) & buang yang sudah ED. Restock pakai Rupiah.</li>
    <li>🎯 Selesaikan misi harian, manfaatkan promo, cuaca & jam sibuk.</li></ul>
    <h3>Ulasan terbaru · ⭐ ${avgRating().toFixed(1)} · 💳 ${S.members} member</h3>
    ${S.reviews.slice(0, 4).map(r => `<div class="card review"><span class="stars">${starsTxt(r.stars)}</span> <b>${r.name}</b>: ${r.text}</div>`).join('') || '<p class="muted">Belum ada ulasan.</p>'}
    <p class="muted">Versi ${GAME_VERSION} · Progres tersimpan otomatis di browser ini. Hari ke-${S.day}, total dilayani ${S.totalServed}.</p>
    <div class="row between"><button class="btn red" id="reset">Ulang dari awal</button>${closeBtn()}</div>`);
  $('#reset').onclick = () => { if (confirm('Hapus semua progres?')) { localStorage.removeItem(SAVE_KEY); S = defaultState(); newDay(); closeModal(); } };
  bindClose();
}
function tutorial() {
  modal(`<h2>🏪 Selamat datang di Apotek Sehat Mart!</h2>
    ${S.notice ? `<div class="demo">${S.notice}</div>` : ''}
    <p>Kamu mengelola <b>apotek supermarket</b>: obat bebas, vitamin, minuman di kulkas, makanan sehat, alkes, perawatan tubuh, perlengkapan ibu & bayi, sampai gantungan kunci bertema kesehatan.</p>
    <ul><li>Ketuk <b>Kasir</b> saat pelanggan antre bayar.</li>
    <li>Ketuk <b>Meja Apoteker</b> untuk resep & keluhan, lalu <b>tarik (drag) produk ke keranjang</b>. Salah ambil = penalti!</li>
    <li>Kasus berbahaya (bayi, ibu hamil, tanda bahaya) → <b>Rujuk ke dokter</b>.</li>
    <li>Rajin cek <b>tanggal kedaluwarsa</b> di menu Stok.</li></ul>
    <div class="disc">Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.</div>
    <div class="row end"><button class="btn" id="st">Buka Apotek ▶</button></div>`);
  $('#st').onclick = () => { S.tutorialDone = true; S.notice = null; audio(); SFX.chime(); closeModal(); };
}
function endDayReport() {
  day.reportShown = true;
  const ops = 60000 + S.shelves * 12000 + (S.vehicle ? 25000 : 0);
  S.cash -= ops;
  const perfect = day.rxBad + day.swBad === 0 && day.lost === 0 && day.expiredSold === 0 && day.served >= 5;
  if (perfect) S.diamonds += 3;
  const profit = day.income - day.spent - ops;
  modal(`<h2>🌙 Laporan Hari ${S.day} ${WEATHER[day.weather].icon}</h2>
    <div class="row top" style="gap:20px"><table class="rep" style="flex:1">
      <tr><td>Omset</td><td>${rp(day.income)}</td></tr><tr><td>Belanja stok</td><td>${rp(-day.spent)}</td></tr>
      <tr><td>Operasional (listrik, gaji, sewa)</td><td>${rp(-ops)}</td></tr>
      <tr><td><b>Laba hari ini</b></td><td style="color:${profit >= 0 ? '#0b7a5a' : '#d84343'}">${rp(profit)}</td></tr>
      <tr><td>Kas sekarang</td><td>${rp(S.cash)}</td></tr></table>
    <table class="rep" style="flex:1">
      <tr><td>Pelanggan dilayani / kabur</td><td>${day.served} / ${day.lost}</td></tr>
      <tr><td>Resep tepat / salah</td><td>${day.rxOk} / ${day.rxBad}</td></tr>
      <tr><td>Swamedikasi tepat / salah</td><td>${day.swOk} / ${day.swBad}</td></tr>
      <tr><td>Barang ED terjual</td><td style="color:${day.expiredSold ? '#d84343' : 'inherit'}">${day.expiredSold}</td></tr>
      <tr><td>Misi selesai</td><td>${day.missions.filter(m => m.done).length}/3</td></tr>
      <tr><td>Reputasi · Rating</td><td>${day.repStart}→${S.rep} · ⭐${avgRating().toFixed(1)}</td></tr></table></div>
    ${day.todayReviews.slice(-3).map(r => `<div class="card review"><span class="stars">${starsTxt(r.stars)}</span> <b>${r.name}</b>: ${r.text}</div>`).join('')}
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
  const p = toGame(e);
  const inR = (r, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
  if (inR(KASIR, 20) || (p.x > 860 && p.y > 525 && p.y < 654)) return checkout();
  if (inR(COUNTER, 20) || (p.x > 860 && p.y > 240 && p.y < 420)) return openCounter();
  const si = [...Array(S.shelves).keys()].find(i => inR(shelfRect(i)));
  if (si !== undefined) openStock(shelfCat(si));
  if (p.x > 955 && p.y < 150) openStock('keras');
});
$$('#toolbar button').forEach(b => b.onclick = () => { SFX.click(); ({ stok: () => openStock(), upgrade: () => openUpgrade(), antar: openDelivery, misi: openMissions, diamond: openDiamond, menu: openMenu })[b.dataset.act](); });
$('#h-mute').onclick = () => { S.muted = !S.muted; save(); if (!S.muted) SFX.click(); };

// ---------- GAMBAR ----------
const theme = () => D.themes.find(t => t.id === S.theme) || D.themes[0];
function rr(x, y, w, h, r, fill, stroke, lw = 2) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function emoji(e, x, y, size) { ctx.font = `${size}px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y); }
function text(t, x, y, size, color, align = 'center', weight = 800) { ctx.font = `${weight} ${size}px Nunito,"Segoe UI",Roboto,sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); }
function drawStore(now) {
  const th = theme();
  // lantai keramik terang
  for (let y = TOP; y < BOTTOM; y += 48) for (let x = 0; x < W; x += 48) { ctx.fillStyle = ((x + y) / 48) % 2 ? th.floor1 : th.floor2; ctx.fillRect(x, y, 48, 48); }
  ctx.strokeStyle = 'rgba(0,0,0,.05)'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, TOP); ctx.lineTo(x, BOTTOM); ctx.stroke(); }
  for (let y = TOP; y < BOTTOM; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // pantulan cahaya lampu
  const grd = ctx.createRadialGradient(480, 330, 40, 480, 330, 520); grd.addColorStop(0, 'rgba(255,255,255,.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = grd; ctx.fillRect(0, TOP, W, BOTTOM - TOP);
  // dinding belakang
  ctx.fillStyle = th.wall; ctx.fillRect(0, TOP, W, 92); ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, TOP + 88, W, 6);
  // jendela cuaca
  [[20, 'w1'], [120, 'w2']].forEach(([x]) => {
    rr(x, TOP + 12, 84, 56, 6, day.weather === 'hujan' ? '#90a4ae' : day.weather === 'panas' ? '#ffe082' : '#b3e5fc', '#ffffff', 4);
    if (day.weather === 'hujan') { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5; for (let i = 0; i < 8; i++) { const yy = (now / 6 + i * 23) % 50; ctx.beginPath(); ctx.moveTo(x + 8 + i * 9, TOP + 14 + yy); ctx.lineTo(x + 4 + i * 9, TOP + 22 + yy); ctx.stroke(); } }
    else emoji(day.weather === 'panas' ? '☀️' : '⛅', x + 60, TOP + 32, 22);
  });
  // papan nama
  rr(225, TOP + 8, 330, 46, 12, th.accent); text('✚ APOTEK SEHAT MART', 390, TOP + 31, 24, '#fff');
  // spanduk promo
  rr(225, TOP + 58, 330, 26, 8, '#e53935'); text(`🏷️ PROMO: ${catById[day.promoCat].name.toUpperCase()} DISKON 15%`, 390, TOP + 71, 13, '#fff');
  // jam
  rr(575, TOP + 14, 92, 40, 10, '#263238'); text(clockText(), 621, TOP + 34, 20, '#69f0ae');
  // poster kesehatan
  rr(690, TOP + 10, 70, 74, 6, '#ffffff', '#cfd8dc'); text('CUCI', 725, TOP + 30, 12, '#1565c0'); text('TANGAN', 725, TOP + 46, 12, '#1565c0'); emoji('🧼', 725, TOP + 67, 20);
  rr(775, TOP + 10, 120, 74, 6, '#fff8e1', '#ffcc80'); text('MEMBER', 835, TOP + 28, 13, '#e65100'); text('Kumpulkan', 835, TOP + 47, 11, '#6d4c41', 'center', 700); text('poin! 💳', 835, TOP + 63, 12, '#6d4c41');
  // rak obat keras (belakang meja apoteker)
  rr(958, TOP + 6, 292, 84, 8, '#eceff1', '#90a4ae');
  for (let r = 0; r < 3; r++) { ctx.fillStyle = '#b0bec5'; ctx.fillRect(964, TOP + 30 + r * 20, 280, 2); for (let k = 0; k < 16; k++) { const id = D.products.filter(p => p.cat === 'keras')[(k + r * 5) % 17].id; if (qty(id) > r * 3) rr(968 + k * 17, TOP + 16 + r * 20, 13, 14, 2, catById.keras.box[(k + r) % 4]); } }
  ctx.fillStyle = 'rgba(180,220,255,.25)'; ctx.fillRect(960, TOP + 8, 288, 80);
  rr(1020, TOP + 70, 170, 18, 5, '#b71c1c'); text('OBAT KERAS — DENGAN RESEP', 1105, TOP + 79, 10, '#fff');
  // pintu otomatis
  const near = customers.some(c => c.x < 110 && c.y > 540); doorOpen += ((near ? 1 : 0) - doorOpen) * 0.15;
  rr(0, 560, 22, 94, 3, '#90a4ae'); const dh = 40 * (1 - doorOpen);
  rr(2, 562, 18, dh, 2, 'rgba(178,235,242,.9)', '#607d8b', 1); rr(2, 652 - dh, 18, dh, 2, 'rgba(178,235,242,.9)', '#607d8b', 1);
  rr(24, 575, 40, 70, 6, 'rgba(0,0,0,.08)'); text('MASUK', 44, 646, 11, th.accent);
  // gondola
  for (let i = 0; i < S.shelves; i++) drawGondola(i);
  for (let i = S.shelves; i < 10; i++) { const r = shelfRect(i); ctx.setLineDash([6, 6]); rr(r.x, r.y, r.w, r.h, 10, null, '#a7bdb5'); ctx.setLineDash([]); text('+ rak', r.x + r.w / 2, r.y + r.h / 2, 15, '#a7bdb5'); }
  // meja apoteker
  P.draw(ctx, staff.apoteker, COUNTER.x + 145, COUNTER.y + 22, 0, false, { noLegs: true });
  rr(COUNTER.x, COUNTER.y, COUNTER.w, COUNTER.h, 10, '#fafafa', '#b0bec5');
  rr(COUNTER.x, COUNTER.y + 22, COUNTER.w, COUNTER.h - 22, 8, th.accent);
  text('℞  APOTEKER', COUNTER.x + COUNTER.w / 2, COUNTER.y + 40, 18, '#fff');
  emoji('📋', COUNTER.x + 30, COUNTER.y + 10, 18); emoji('⚖️', COUNTER.x + 260, COUNTER.y + 10, 18);
  // kasir
  P.draw(ctx, staff.kasir, KASIR.x + 182, KASIR.y + 16, 0, false, { noLegs: true });
  rr(KASIR.x, KASIR.y, KASIR.w, KASIR.h, 10, '#6d4c41');
  rr(KASIR.x + 6, KASIR.y + 6, 92, KASIR.h - 12, 6, '#3e2723'); ctx.fillStyle = '#5d4037'; for (let k = 0; k < 5; k++) ctx.fillRect(KASIR.x + 10 + k * 18, KASIR.y + 8, 9, KASIR.h - 16);
  rr(KASIR.x + 106, KASIR.y - 36, 46, 34, 4, '#263238'); rr(KASIR.x + 110, KASIR.y - 32, 38, 24, 2, '#4fc3f7'); ctx.fillStyle = '#263238'; ctx.fillRect(KASIR.x + 125, KASIR.y - 2, 8, 6);
  rr(KASIR.x + 210, KASIR.y - 14, 24, 30, 4, '#37474f'); rr(KASIR.x + 213, KASIR.y - 11, 18, 8, 2, '#a5d6a7'); text('EDC', KASIR.x + 222, KASIR.y + 8, 7, '#fff');
  text('KASIR', KASIR.x + 170, KASIR.y + 40, 18, '#fff');
  rr(KASIR.x - 4, KASIR.y - 30, 92, 22, 6, '#ffeb3b'); text('🛒 KASIR 1', KASIR.x + 42, KASIR.y - 19, 12, '#3e2723');
  // kendaraan
  const v = D.vehicles.find(v => v.id === S.vehicle);
  if (v) {
    if (delivery.busy > 0) { rr(1110, 612, 160, 36, 10, '#ffffffdd'); text(`${v.emoji} antar ${Math.ceil(delivery.busy)} dtk`, 1190, 630, 16, '#0b5a43'); }
    else { emoji(v.emoji, 1235, 628, 40); const left = delivery.orders.filter(o => !o.done).length; if (left) { rr(1250, 600, 24, 22, 11, '#d84343'); text(String(left), 1262, 611, 13, '#fff'); } }
  }
}
function drawGondola(i) {
  const r = shelfRect(i), cat = catById[shelfCat(i)];
  const prods = D.products.filter(p => p.cat === cat.id), total = prods.reduce((s, p) => s + qty(p.id), 0);
  // papan kategori menggantung
  ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(r.x + 30, r.y - 40); ctx.lineTo(r.x + 30, r.y - 26); ctx.moveTo(r.x + r.w - 30, r.y - 40); ctx.lineTo(r.x + r.w - 30, r.y - 26); ctx.stroke();
  rr(r.x + 6, r.y - 28, r.w - 12, 22, 6, cat.color); text(cat.name.toUpperCase(), r.x + r.w / 2, r.y - 17, cat.name.length > 14 ? 9 : 11, '#fff');
  // bayangan + badan gondola
  rr(r.x + 5, r.y + 8, r.w, r.h, 8, 'rgba(0,0,0,.15)');
  if (cat.chiller) {
    rr(r.x, r.y, r.w, r.h, 8, '#cfd8dc', '#78909c'); rr(r.x + 5, r.y + 5, r.w - 10, r.h - 18, 4, '#e1f5fe');
    for (let t = 0; t < 3; t++) { ctx.fillStyle = '#b0bec5'; ctx.fillRect(r.x + 6, r.y + 28 + t * 20, r.w - 12, 2);
      prods.forEach((p, k) => { const n = Math.min(3, Math.ceil(qty(p.id) / 5)); for (let j = 0; j < n; j++) rr(r.x + 10 + (k * 3 + j) * 10, r.y + 10 + t * 20, 7, 17, 3, cat.box[k]); }); }
    ctx.fillStyle = 'rgba(129,212,250,.25)'; ctx.fillRect(r.x + 5, r.y + 5, r.w - 10, r.h - 18);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x + r.w / 2, r.y + 5); ctx.lineTo(r.x + r.w / 2, r.y + r.h - 13); ctx.stroke();
    rr(r.x, r.y + r.h - 12, r.w, 12, 4, '#0277bd'); text('❄ KULKAS', r.x + r.w / 2, r.y + r.h - 6, 9, '#fff');
  } else {
    rr(r.x, r.y, r.w, r.h, 6, '#eceff1', '#b0bec5'); rr(r.x, r.y, r.w, 8, 4, '#cfd8dc');
    for (let t = 0; t < 3; t++) {
      const ty = r.y + 12 + t * 25;
      prods.forEach((p, k) => { const n = Math.min(4, Math.ceil(qty(p.id) / 4)); for (let j = 0; j < n; j++) { const bx = r.x + 6 + (k * 4 + j) * 8; if (bx < r.x + r.w - 10) { rr(bx, ty, 7, 18, 1.5, cat.box[k]); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(bx + 1, ty + 3, 5, 3); } } });
      ctx.fillStyle = '#90a4ae'; ctx.fillRect(r.x + 3, ty + 19, r.w - 6, 4);
      for (let k = 0; k < 4; k++) { ctx.fillStyle = '#ffee58'; ctx.fillRect(r.x + 8 + k * 32, ty + 19, 14, 4); }
    }
  }
  if (cat.id === day.promoCat) { rr(r.x - 6, r.y + 2, 46, 18, 5, '#e53935'); text('PROMO', r.x + 17, r.y + 11, 10, '#fff'); }
  if (total === 0) { rr(r.x + 22, r.y + 32, r.w - 44, 26, 8, '#d84343'); text('KOSONG', r.x + r.w / 2, r.y + 45, 14, '#fff'); }
  else if (catExpired(cat.id)) { const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 180); ctx.globalAlpha = pulse; rr(r.x + r.w - 40, r.y - 4, 46, 22, 10, '#d84343'); text('⚠ ED!', r.x + r.w - 17, r.y + 7, 11, '#fff'); ctx.globalAlpha = 1; }
  else if (total < 15) { rr(r.x + r.w - 36, r.y - 4, 42, 20, 10, '#f5b301'); text('⚠ ' + total, r.x + r.w - 15, r.y + 6, 11, '#3b2a00'); }
}
function drawCustomer(c, now) {
  const moving = c.path.length > 0;
  P.draw(ctx, c.look, c.x, c.y, c.phase, moving, { mood: c.state === 'leave' ? c.mood : null });
  const headY = c.y - 70 * c.look.scale;
  if (c.vip) emoji('👑', c.x, headY - 6, 18);
  if (c.member && c.type === 'shop') emoji('💳', c.x + 16, c.y - 30, 12);
  if (c.state === 'leave') { if (c.mood === 'happy' && c.items && c.items.length) emoji('🛍️', c.x + 16, c.y - 18, 16); emoji(c.mood === 'happy' ? '😊' : c.mood === 'angry' ? '💢' : '😞', c.x + 18, headY, 16); return; }
  const waiting = (c.state === 'kasir' || c.state === 'counter') && !moving;
  if (waiting) {
    const icon = c.type === 'shop' ? '🧺' : c.type === 'rx' ? '📄' : '💬';
    const by = headY - 46;
    rr(c.x - 20, by, 40, 36, 10, '#fff', c.vip ? '#f5b301' : '#0b7a5a');
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(c.x - 5, by + 36); ctx.lineTo(c.x + 5, by + 36); ctx.lineTo(c.x, by + 42); ctx.fill();
    emoji(icon, c.x, by + 18, 20);
    const f = 1 - c.patience / c.maxPatience;
    rr(c.x - 20, by - 8, 40, 5, 3, 'rgba(0,0,0,.15)'); rr(c.x - 20, by - 8, 40 * Math.max(0, f), 5, 3, f > 0.5 ? '#43a047' : f > 0.25 ? '#f5b301' : '#d84343');
  } else if (c.state === 'browse') emoji('🤔', c.x + 18, headY, 16);
}
function drawFloats(dt) {
  for (const f of floats) { f.t += dt; ctx.globalAlpha = Math.max(0, 1 - f.t / 1.8); ctx.font = '800 22px Nunito,sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.textAlign = 'center'; ctx.strokeText(f.text, f.x, f.y - f.t * 40); text(f.text, f.x, f.y - f.t * 40, 22, f.color); }
  ctx.globalAlpha = 1; floats = floats.filter(f => f.t < 1.8);
}
function drawOverlay() {
  const kq = queueOf('kasir').filter(c => !c.path.length).length, cq = queueOf('counter').filter(c => !c.path.length).length;
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 200);
  ctx.globalAlpha = 0.45 + 0.55 * pulse;
  if (kq) text('👆 Ketuk untuk bayar', 1272, KASIR.y + KASIR.h + 16, 15, '#b07d00', 'right');
  if (cq) text('👆 Ketuk untuk melayani', COUNTER.x + COUNTER.w / 2, COUNTER.y + COUNTER.h + 16, 15, '#b07d00');
  ctx.globalAlpha = 1;
  if (isRush() && !day.ended) { rr(350, 620, 300, 30, 15, '#ff7043'); text('⏰ JAM SIBUK! Pelanggan membludak', 500, 635, 14, '#fff'); }
  if (day.weather === 'hujan') { ctx.strokeStyle = 'rgba(100,150,200,.12)'; ctx.lineWidth = 1; }
  if (day.ended && !day.reportShown) { rr(440, 300, 400, 60, 16, 'rgba(0,0,0,.65)'); text('🌙 Toko tutup… melayani sisa pelanggan', 640, 330, 19, '#fff'); }
}
function updateHUD() {
  $('#h-day').textContent = `Hari ${S.day} · ${clockText()}`;
  $('#h-time').style.width = Math.min(100, day.t / day.len * 100) + '%';
  $('#h-cash').textContent = rp(S.cash);
  $('#h-dia').textContent = `💎 ${S.diamonds}`;
  $('#h-lvl').textContent = `Lv ${S.level}`;
  $('#h-xp').style.width = (S.xp / xpNeed(S.level) * 100) + '%';
  $('#h-rep').textContent = `⭐ ${avgRating().toFixed(1)}`;
  $('#h-weather').textContent = WEATHER[day.weather].icon;
  $('#h-mute').textContent = S.muted ? '🔇' : '🔊';
  $('#b-antar').textContent = (D.vehicles.find(v => v.id === S.vehicle) || { emoji: '🛵' }).emoji + ' Antar';
  const left = day.missions.filter(m => !m.done).length; $('#b-misi').textContent = `🎯 Misi ${3 - left}/3`;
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
  ctx.clearRect(0, 0, W, H);
  drawStore(now);
  customers.slice().sort((a, b) => a.y - b.y).forEach(c => drawCustomer(c, now));
  drawOverlay(); drawFloats(paused ? 0 : dt); updateHUD();
  requestAnimationFrame(tick);
}

newDay();
if (!S.tutorialDone || S.notice) tutorial();
requestAnimationFrame(t => { lastT = t; tick(t); });
window.__game = { version: GAME_VERSION, get S() { return S; }, get day() { return day; }, get customers() { return customers; }, spawnCustomer, pickingModal, openDiamond, openUpgrade, openStock, openDelivery, openMissions, closeModal, qty, rp };
})();

// Apotek Sehat Mart — MVP web game (plain JS + Canvas, tanpa build step)
// Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.
(() => {
'use strict';
const W = 1280, H = 720;
const D = window.GAME_DATA;
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const $ = s => document.querySelector(s);
const SAVE_KEY = 'apotekSehatMart_v1';
const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const prodById = Object.fromEntries(D.products.map(p => [p.id, p]));
const catById = Object.fromEntries(D.categories.map(c => [c.id, c]));

// ---------- SIMPAN / MUAT ----------
function defaultState() {
  const stock = {}; D.products.forEach(p => stock[p.id] = 10);
  return { coins: 400, diamonds: 20, xp: 0, level: 1, rep: 50, day: 1, shelves: 4,
    theme: 'standar', ownedThemes: ['standar'], vehicle: null, ownedVehicles: [],
    stock, starterBought: false, tutorialDone: false, totalServed: 0 };
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.stock) { const d = defaultState(); return Object.assign(d, s, { stock: Object.assign(d.stock, s.stock) }); }
  } catch (e) { /* abaikan */ }
  return defaultState();
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
let S = load();

// ---------- SKALA LAYAR ----------
function fit() {
  const g = $('#game');
  const sc = Math.min(innerWidth / W, innerHeight / H);
  g.style.transform = `scale(${sc})`;
  g.style.left = ((innerWidth - W * sc) / 2) + 'px';
  g.style.top = ((innerHeight - H * sc) / 2) + 'px';
}
addEventListener('resize', fit); fit();

// ---------- LAYOUT TOKO ----------
const TOP = 56, BOTTOM = 654;
const DOOR = { x: 40, y: 612 };
const AISLE = [300, 494];
const CORR_X = 905;
const KASIR = { x: 1010, y: 440, w: 230, h: 64 };
const COUNTER = { x: 990, y: 150, w: 250, h: 70 };
function shelfRect(i) { const row = i < 5 ? 0 : 1, col = i % 5; return { x: 80 + col * 165, y: row ? 384 : 190, w: 130, h: 72, row }; }
function shelfCat(i) { return D.shelfOrder[i]; }
function unlockedCats() { return [...new Set(D.shelfOrder.slice(0, S.shelves))]; }
function kasirQueuePos(i) { return { x: 1100 - i * 52, y: 600 }; }
function counterQueuePos(i) { return { x: 1110 - i * 52, y: 322 }; }

// ---------- STATUS HARI ----------
let day, customers, floats, paused = false, lastT = 0, spawnT = 2, nextId = 1, delivery;
function newDay() {
  if (delivery && delivery.busy > 0) { S.coins += delivery.reward; }
  day = { t: 0, len: 120, ended: false, reportShown: false, income: 0, spent: 0, served: 0, rxOk: 0, rxBad: 0, swOk: 0, swBad: 0, lost: 0, repStart: S.rep, xpStart: S.xp, levelStart: S.level, delivered: 0 };
  customers = []; floats = []; spawnT = 1.5;
  delivery = { orders: makeOrders(), busy: 0, current: null };
}
function makeOrders() {
  const v = D.vehicles.find(v => v.id === S.vehicle); if (!v) return [];
  const names = ['Bu Ani (Perum Melati)', 'Pak Rahmat (Jl. Kenanga)', 'Kak Dina (Kos Mawar)', 'Klinik Sehati', 'Bu Siti (Gg. Anggrek)', 'Pak Eko (Ruko Baru)'];
  const cats = unlockedCats(); const out = [];
  for (let i = 0; i < v.orders; i++) {
    const items = {}; const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) { const p = pick(D.products.filter(p => cats.includes(p.cat))); items[p.id] = (items[p.id] || 0) + 1; }
    out.push({ name: pick(names), items, done: false });
  }
  return out;
}

// ---------- PELANGGAN ----------
const FACES = ['👩', '👨', '🧑', '👵', '👴', '🧕', '👱‍♀️', '🧔'];
const COLORS = ['#ff8a65', '#4fc3f7', '#aed581', '#ba68c8', '#ffd54f', '#f06292', '#7986cb', '#4db6ac'];
function spawnCustomer() {
  if (customers.length >= 9) return;
  const r = Math.random();
  const type = r < 0.58 ? 'shop' : r < 0.79 ? 'rx' : 'sw';
  const c = { id: nextId++, type, x: -30, y: DOOR.y, path: [], state: 'enter', face: pick(FACES), color: pick(COLORS),
    patience: 0, maxPatience: 32, items: [], wait: 0, bob: Math.random() * 6 };
  if (type === 'shop') {
    const s = Math.floor(Math.random() * S.shelves); const sr = shelfRect(s);
    c.shelf = s; c.path = [{ x: DOOR.x, y: DOOR.y }, { x: DOOR.x, y: AISLE[sr.row] }, { x: sr.x + sr.w / 2, y: AISLE[sr.row] }];
  } else {
    if (type === 'rx') c.case = pick(D.prescriptions);
    else { c.case = pick(D.complaints); c.face = c.case.face; }
    c.path = [{ x: DOOR.x, y: DOOR.y }, { x: DOOR.x, y: AISLE[0] }, { x: CORR_X, y: AISLE[0] }];
    c.state = 'toCounter';
  }
  customers.push(c);
}
function pickItems(c) {
  const cats = [shelfCat(c.shelf), ...shuffle(unlockedCats()).slice(0, 1)];
  const n = 1 + Math.floor(Math.random() * 3), items = [];
  for (let k = 0; k < n; k++) {
    const pool = D.products.filter(p => cats.includes(p.cat) && S.stock[p.id] > 0 && (p.id !== 'tensi' || Math.random() < 0.15));
    if (!pool.length) break;
    const p = pick(pool); S.stock[p.id]--; items.push(p.id);
  }
  return items;
}
function leave(c, mood) {
  c.state = 'leave'; c.mood = mood;
  const pts = [];
  if (c.x > CORR_X - 10) pts.push({ x: CORR_X, y: c.y }, { x: CORR_X, y: 630 });
  else pts.push({ x: DOOR.x, y: c.y });
  pts.push({ x: DOOR.x, y: 630 }, { x: -40, y: 630 });
  c.path = pts;
}
function queueOf(kind) { return customers.filter(c => c.state === kind).sort((a, b) => a.qAt - b.qAt); }

function updateCustomers(dt) {
  for (const c of customers) {
    c.bob += dt * 8;
    if (c.path.length) {
      const p = c.path[0], dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy), sp = 170 * dt;
      if (d <= sp) { c.x = p.x; c.y = p.y; c.path.shift(); } else { c.x += dx / d * sp; c.y += dy / d * sp; }
      continue;
    }
    // sampai tujuan
    if (c.state === 'enter') { c.state = 'browse'; c.wait = rnd(1.2, 2.2); }
    else if (c.state === 'browse') {
      c.wait -= dt;
      if (c.wait <= 0) {
        c.items = pickItems(c);
        if (!c.items.length) { float(c.x, c.y - 50, 'Stok kosong! 😞', '#d84343'); S.rep = Math.max(0, S.rep - 2); day.lost++; leave(c, 'sad'); }
        else { c.state = 'kasir'; c.qAt = performance.now() + Math.random(); c.path = [{ x: CORR_X, y: c.y }, { x: CORR_X, y: 600 }]; }
      }
    } else if (c.state === 'toCounter') { c.state = 'counter'; c.qAt = performance.now() + Math.random(); }
    if (c.state === 'kasir' || c.state === 'counter') {
      const q = queueOf(c.state), i = q.indexOf(c);
      const pos = c.state === 'kasir' ? kasirQueuePos(i) : counterQueuePos(i);
      if (Math.abs(pos.x - c.x) > 2 || Math.abs(pos.y - c.y) > 2) c.path = [pos];
      else { c.patience += dt; if (c.patience > c.maxPatience) { float(c.x, c.y - 50, 'Kelamaan! 😠', '#d84343'); S.rep = Math.max(0, S.rep - 3); day.lost++; if (c.items) c.items.forEach(id => S.stock[id]++); leave(c, 'angry'); } }
    }
  }
  customers = customers.filter(c => !(c.state === 'leave' && !c.path.length));
}

// ---------- AKSI ----------
function float(x, y, text, color = '#0b7a5a') { floats.push({ x, y, text, color, t: 0 }); }
function addCoins(n, x, y) { S.coins += n; day.income += n; if (x != null) float(x, y, '+' + n + ' 🪙', '#b07d00'); }
function addXP(n) {
  S.xp += n;
  while (S.xp >= xpNeed(S.level)) {
    S.xp -= xpNeed(S.level); S.level++; S.diamonds += 5; S.coins += 100;
    float(640, 360, `NAIK LEVEL ${S.level}! +5 💎 +100 🪙`, '#7b1fa2');
  }
}
function xpNeed(l) { return Math.round(80 + l * 60); }
function changeRep(n) { S.rep = Math.max(0, Math.min(100, S.rep + n)); }

function checkout() {
  const q = queueOf('kasir'); if (!q.length) return;
  const c = q[0]; const total = c.items.reduce((s, id) => s + prodById[id].sell, 0);
  addCoins(total, c.x, c.y - 60); addXP(3 + c.items.length); changeRep(1);
  day.served++; S.totalServed++; leave(c, 'happy');
}

function openCounter() {
  const q = queueOf('counter'); if (!q.length) return;
  const c = q[0];
  if (c.type === 'rx') openRx(c); else openSw(c);
}

function openRx(c) {
  const rx = c.case;
  const drugOpts = shuffle([
    { label: rx.brand, ok: true },
    { label: rx.generic + ' (generik, dgn persetujuan pasien)', ok: true, generic: true },
    { label: rx.lasa, ok: false },
    { label: pick(D.prescriptions.filter(p => p !== rx)).brand, ok: false }
  ]);
  const ruleOpts = shuffle([{ label: rx.rule, ok: true }, ...rx.wrong.map(w => ({ label: w, ok: false }))]);
  let selD = -1, selR = -1;
  const pasien = pick(['Ny. Rahma, 42 th', 'Tn. Bagus, 51 th', 'An. Kiki, 8 th', 'Ny. Fitri, 30 th', 'Tn. Haris, 63 th']);
  function render() {
    modal(`<h2>📄 Pelayanan Resep</h2>
      <div class="row" style="align-items:flex-start">
        <div style="flex:1">
          <div class="resep">dr. Sinta Lestari (fiktif) — SIP 00/000<br>
          <b>R/ ${rx.r}</b><br><b>${rx.s}</b><br>
          <span style="font-size:16px">Pro: ${pasien}</span></div>
          <button class="btn sec" style="margin-top:10px;font-size:16px" id="abbr">📖 Kamus singkatan</button>
        </div>
        <div style="flex:1.3">
          <h3>1. Ambil obat yang benar</h3>
          ${drugOpts.map((o, i) => `<button class="opt ${selD === i ? 'sel' : ''}" data-d="${i}">${o.label}</button>`).join('')}
          <h3>2. Tulis etiket aturan pakai</h3>
          ${ruleOpts.map((o, i) => `<button class="opt ${selR === i ? 'sel' : ''}" data-r="${i}">${o.label}</button>`).join('')}
        </div>
      </div>
      <div class="row" style="margin-top:12px;justify-content:flex-end">
        <button class="btn" id="go" ${selD < 0 || selR < 0 ? 'disabled' : ''}>✅ Serahkan ke pasien</button>
      </div>`);
    document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { selD = +b.dataset.d; render(); });
    document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { selR = +b.dataset.r; render(); });
    $('#abbr').onclick = () => alertAbbr(render);
    $('#go').onclick = () => {
      const dOk = drugOpts[selD].ok, rOk = ruleOpts[selR].ok;
      let coins = 0, xp = 0, rep = 0, msg;
      if (dOk && rOk) { coins = rx.price + (drugOpts[selD].generic ? 0 : 5); xp = 20; rep = 3; msg = '🎉 Sempurna! Obat & etiket benar.' + (drugOpts[selD].generic ? ' Pasien hemat dengan generik 👍' : ''); day.rxOk++; }
      else if (dOk || rOk) { coins = Math.round(rx.price / 3); xp = 6; rep = -2; msg = dOk ? '⚠️ Obat benar, tapi etiket salah.' : '⚠️ Etiket benar, tapi obatnya salah!'; day.rxBad++; }
      else { xp = 2; rep = -5; msg = '❌ Obat dan etiket salah. Bahaya untuk pasien!'; day.rxBad++; }
      if (coins) addCoins(coins, c.x, c.y - 60); addXP(xp); changeRep(rep);
      day.served++; S.totalServed++; leave(c, rep > 0 ? 'happy' : 'sad');
      modal(`<h2>${msg}</h2>
        <div class="card">Jawaban benar: <b>${rx.brand}</b> (atau <b>${rx.generic}</b>) — etiket: <b>${rx.rule}</b>.
        <div class="muted" style="margin-top:6px">${rx.lasa} adalah obat "mirip nama" (LASA). Selalu baca resep dengan teliti.</div></div>
        <p>${coins ? '+' + coins + ' 🪙 · ' : ''}+${xp} XP · Reputasi ${rep >= 0 ? '+' : ''}${rep}</p>
        <div class="row" style="justify-content:flex-end"><button class="btn" id="ok">Lanjut</button></div>`);
      $('#ok').onclick = closeModal;
    };
  }
  render();
}
function alertAbbr(back) {
  modal(`<h2>📖 Kamus Singkatan Resep</h2><div class="grid">${D.abbreviations.map(a => `<div class="card"><b>${a[0]}</b> = ${a[1]}</div>`).join('')}</div>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" id="bk">Kembali</button></div>`);
  $('#bk').onclick = back;
}

function openSw(c) {
  const cs = c.case;
  const opts = shuffle(cs.options.map((l, i) => ({ label: l, ok: i === cs.answer })));
  opts.push({ label: '🏥 Rujuk ke dokter / jangan beri obat sendiri', ok: cs.answer === -1, refer: true });
  modal(`<h2>💬 Keluhan Pasien</h2>
    <div class="card" style="font-size:21px"><span style="font-size:40px">${cs.face}</span> <b>${cs.who}:</b> “${cs.text}”</div>
    <h3>Apa saranmu?</h3>
    ${opts.map((o, i) => `<button class="opt ${o.refer ? 'refer' : ''}" data-o="${i}">${o.label}</button>`).join('')}
    <div class="muted">Tips: cek umur, kehamilan, dan tanda bahaya sebelum memberi obat bebas.</div>`);
  document.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    const o = opts[+b.dataset.o];
    let coins = 0, xp, rep, msg;
    if (o.ok) {
      if (o.refer) { xp = 25; rep = 4; msg = '🏥 Tepat! Kasus ini harus dirujuk.'; addCoins(5, c.x, c.y - 60); coins = 5; }
      else { coins = cs.price; xp = 15; rep = 2; msg = '🎉 Saran tepat!'; addCoins(coins, c.x, c.y - 60); }
      day.swOk++;
    } else {
      xp = 3; rep = cs.answer === -1 && cs.redflag ? -8 : -3; day.swBad++;
      msg = cs.answer === -1 ? '❌ Seharusnya dirujuk ke dokter!' : '❌ Kurang tepat.';
    }
    addXP(xp); changeRep(rep); day.served++; S.totalServed++; leave(c, rep > 0 ? 'happy' : 'sad');
    modal(`<h2>${msg}</h2><div class="card">${cs.explain}</div>
      <p>${coins ? '+' + coins + ' 🪙 · ' : ''}+${xp} XP · Reputasi ${rep >= 0 ? '+' : ''}${rep}</p>
      <div class="disc">Game ini hiburan/edukasi, bukan acuan medis.</div>
      <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" id="ok">Lanjut</button></div>`);
    $('#ok').onclick = closeModal;
  });
}

// ---------- MODAL ----------
function modal(html) { paused = true; $('#mbox').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); paused = false; save(); }
function closeBtn() { return `<button class="btn sec" id="x">Tutup</button>`; }
function bindClose() { const x = $('#x'); if (x) x.onclick = closeModal; }

// ---------- STOK ----------
function openStock(cat) {
  const cats = unlockedCats(); cat = cat && cats.includes(cat) ? cat : cats[0];
  const prods = D.products.filter(p => p.cat === cat);
  modal(`<h2>📦 Stok & Restock</h2>
    <div class="tabs" style="flex-wrap:wrap">${cats.map(c => `<button class="btn ${c === cat ? '' : 'sec'}" data-c="${c}">${catById[c].emoji} ${catById[c].name}</button>`).join('')}</div>
    <div class="grid">${prods.map(p => `<div class="card row"><span style="font-size:34px">${p.emoji}</span>
      <div style="flex:1"><b>${p.name}</b><br><span class="muted">Stok: <b>${S.stock[p.id]}</b> · Modal ${p.buy} · Jual <span class="price">${p.sell}</span></span></div>
      <button class="btn" data-b="${p.id}" ${S.coins < p.buy * 10 ? 'disabled' : ''}>+10 (${p.buy * 10}🪙)</button></div>`).join('')}</div>
    <p class="muted">🪙 Koinmu: <b>${S.coins}</b>. Rak kosong = pelanggan pergi & reputasi turun.</p>
    <div class="row" style="justify-content:space-between"><button class="btn gold" id="all">Isi semua kategori ini ke 20</button>${closeBtn()}</div>`);
  document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => openStock(b.dataset.c));
  document.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const p = prodById[b.dataset.b]; buyStock(p, 10); openStock(cat); });
  $('#all').onclick = () => { prods.forEach(p => { const need = Math.max(0, 20 - S.stock[p.id]); buyStock(p, need); }); openStock(cat); };
  bindClose();
}
function buyStock(p, n) {
  const cost = p.buy * n; if (n <= 0 || S.coins < cost) return false;
  S.coins -= cost; day.spent += cost; S.stock[p.id] += n; return true;
}

// ---------- UPGRADE ----------
function shelfCost() { return 300 + (S.shelves - 4) * 350; }
function payWith(item) { // coba bayar pakai koin dulu; diamond sebagai alternatif
  return { coins: item.coins, diamonds: item.diamonds };
}
function openUpgrade(tab = 'rak') {
  let body = '';
  if (tab === 'rak') {
    const next = S.shelves < 10 ? catById[D.shelfOrder[S.shelves]] : null;
    body = `<div class="card"><b>Rak terpasang: ${S.shelves}/10</b><br>
      <span class="muted">Rak baru menambah kategori produk & pelanggan lebih ramai.</span>
      ${next ? `<p>Rak berikutnya: <b>${next.emoji} ${next.name}</b></p>
      <div class="row"><button class="btn" id="shc" ${S.coins < shelfCost() ? 'disabled' : ''}>Beli ${shelfCost()} 🪙</button>
      <button class="btn gold" id="shd" ${S.diamonds < 30 ? 'disabled' : ''}>Beli 30 💎</button></div>` : '<p>✅ Rak sudah maksimal.</p>'}</div>`;
  } else if (tab === 'renov') {
    body = `<div class="grid">${D.themes.map(t => {
      const owned = S.ownedThemes.includes(t.id), active = S.theme === t.id;
      return `<div class="card"><div style="height:46px;border-radius:10px;background:repeating-linear-gradient(45deg,${t.floor1} 0 14px,${t.floor2} 14px 28px);border-top:14px solid ${t.wall}"></div>
        <b>${t.name}</b><div class="row" style="margin-top:6px">${active ? '✅ Dipakai' : owned ? `<button class="btn" data-use="${t.id}">Pakai</button>` :
        `${t.coins ? `<button class="btn" data-tc="${t.id}" ${S.coins < t.coins ? 'disabled' : ''}>${t.coins} 🪙</button>` : ''}
         ${t.diamonds ? `<button class="btn gold" data-td="${t.id}" ${S.diamonds < t.diamonds ? 'disabled' : ''}>${t.diamonds} 💎</button>` : ''}`}</div></div>`;
    }).join('')}</div>`;
  } else {
    body = `<p class="muted">Kendaraan membuka <b>Pesanan Antar</b>: kirim produk dari stok ke rumah pelanggan dengan bonus ongkir.</p>
      <div class="grid3">${D.vehicles.map(v => {
      const owned = S.ownedVehicles.includes(v.id), active = S.vehicle === v.id;
      return `<div class="card" style="text-align:center"><div style="font-size:54px">${v.emoji}</div><b>${v.name}</b>
        <div class="muted">${v.orders} pesanan/hari · ${v.time} dtk/antar · bonus x${v.bonus}</div>
        <div class="row" style="justify-content:center;margin-top:6px">${active ? '✅ Dipakai' : owned ? `<button class="btn" data-vu="${v.id}">Pakai</button>` :
        `<button class="btn" data-vc="${v.id}" ${S.coins < v.coins ? 'disabled' : ''}>${v.coins} 🪙</button>
         ${v.diamonds ? `<button class="btn gold" data-vd="${v.id}" ${S.diamonds < v.diamonds ? 'disabled' : ''}>${v.diamonds} 💎</button>` : ''}`}</div></div>`;
    }).join('')}</div>`;
  }
  modal(`<h2>🛠️ Upgrade Apotek</h2>
    <div class="tabs"><button class="btn ${tab === 'rak' ? '' : 'sec'}" data-t="rak">🗄️ Tambah Rak</button>
    <button class="btn ${tab === 'renov' ? '' : 'sec'}" data-t="renov">🎨 Renovasi</button>
    <button class="btn ${tab === 'kend' ? '' : 'sec'}" data-t="kend">🛵 Kendaraan</button>
    <span style="margin-left:auto" class="pill" >🪙 ${S.coins} · 💎 ${S.diamonds}</span></div>
    ${body}<div class="row" style="justify-content:flex-end;margin-top:12px">${closeBtn()}</div>`);
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => openUpgrade(b.dataset.t));
  const on = (sel, fn) => { const e = $(sel); if (e) e.onclick = fn; };
  on('#shc', () => { if (S.coins >= shelfCost()) { S.coins -= shelfCost(); S.shelves++; save(); openUpgrade('rak'); } });
  on('#shd', () => { if (S.diamonds >= 30) { S.diamonds -= 30; S.shelves++; save(); openUpgrade('rak'); } });
  const T = id => D.themes.find(t => t.id === id), V = id => D.vehicles.find(v => v.id === id);
  document.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { S.theme = b.dataset.use; save(); openUpgrade('renov'); });
  document.querySelectorAll('[data-tc]').forEach(b => b.onclick = () => { const t = T(b.dataset.tc); if (S.coins >= t.coins) { S.coins -= t.coins; S.ownedThemes.push(t.id); S.theme = t.id; save(); } openUpgrade('renov'); });
  document.querySelectorAll('[data-td]').forEach(b => b.onclick = () => { const t = T(b.dataset.td); if (S.diamonds >= t.diamonds) { S.diamonds -= t.diamonds; S.ownedThemes.push(t.id); S.theme = t.id; save(); } openUpgrade('renov'); });
  document.querySelectorAll('[data-vu]').forEach(b => b.onclick = () => { S.vehicle = b.dataset.vu; save(); openUpgrade('kend'); });
  const gotVehicle = v => { S.ownedVehicles.push(v.id); S.vehicle = v.id; if (!delivery.orders.length) delivery.orders = makeOrders(); save(); };
  document.querySelectorAll('[data-vc]').forEach(b => b.onclick = () => { const v = V(b.dataset.vc); if (S.coins >= v.coins) { S.coins -= v.coins; gotVehicle(v); } openUpgrade('kend'); });
  document.querySelectorAll('[data-vd]').forEach(b => b.onclick = () => { const v = V(b.dataset.vd); if (S.diamonds >= v.diamonds) { S.diamonds -= v.diamonds; gotVehicle(v); } openUpgrade('kend'); });
  bindClose();
}

// ---------- PESANAN ANTAR ----------
function orderValue(o) { return Object.entries(o.items).reduce((s, [id, n]) => s + prodById[id].sell * n, 0); }
function openDelivery() {
  const v = D.vehicles.find(v => v.id === S.vehicle);
  if (!v) { modal(`<h2>🛵 Pesanan Antar</h2><p>Belum punya kendaraan. Beli <b>Sepeda Kurir</b> di menu Upgrade → Kendaraan untuk membuka pesanan antar.</p><div class="row" style="justify-content:flex-end"><button class="btn" id="go">Ke Upgrade</button>${closeBtn()}</div>`); $('#go').onclick = () => openUpgrade('kend'); bindClose(); return; }
  modal(`<h2>${v.emoji} Pesanan Antar</h2>
    ${delivery.busy > 0 ? `<div class="demo">${v.emoji} Sedang mengantar ke ${delivery.current.name}… ${Math.ceil(delivery.busy)} dtk</div>` : ''}
    ${delivery.orders.map((o, i) => {
      const can = Object.entries(o.items).every(([id, n]) => S.stock[id] >= n);
      return `<div class="card row" style="margin:6px 0"><div style="flex:1"><b>📍 ${o.name}</b><br><span class="muted">${Object.entries(o.items).map(([id, n]) => prodById[id].emoji + ' ' + prodById[id].name + ' x' + n).join(', ')}</span></div>
      ${o.done ? '✅ Terkirim' : `<span class="price">${Math.round(orderValue(o) * v.bonus)} 🪙</span> <button class="btn" data-o="${i}" ${!can || delivery.busy > 0 ? 'disabled' : ''}>${can ? 'Kirim' : 'Stok kurang'}</button>`}</div>`;
    }).join('') || '<p>Belum ada pesanan hari ini.</p>'}
    <div class="row" style="justify-content:flex-end;margin-top:10px">${closeBtn()}</div>`);
  document.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    const o = delivery.orders[+b.dataset.o];
    Object.entries(o.items).forEach(([id, n]) => S.stock[id] -= n);
    o.done = true; delivery.busy = v.time; delivery.current = o; delivery.reward = Math.round(orderValue(o) * v.bonus);
    closeModal();
  });
  bindClose();
}

// ---------- TOKO PERMATA (SIMULASI) ----------
function openDiamond() {
  modal(`<h2>💎 Toko Permata</h2>
    <div class="demo">⚠️ MODE DEMO — pembayaran belum aktif. Tidak ada uang sungguhan yang ditarik; permata diberikan gratis untuk uji coba.</div>
    <div class="grid" style="margin-top:10px">${D.diamondPackages.map(p => {
      const sold = p.once && S.starterBought;
      return `<div class="card row"><span style="font-size:40px">💎</span><div style="flex:1"><b>${p.label}</b> ${p.tag ? `<span class="muted">(${p.tag})</span>` : ''}<br><b>${p.diamonds} permata</b></div>
      <button class="btn gold" data-p="${p.id}" ${sold ? 'disabled' : ''}>${sold ? 'Terbeli' : p.price}</button></div>`;
    }).join('')}</div>
    <h3>Tukar permata → koin</h3>
    <div class="row"><button class="btn" id="ex" ${S.diamonds < 10 ? 'disabled' : ''}>10 💎 → 600 🪙</button>
    <span class="muted">Permata juga didapat gratis dari naik level (+5) & hari sempurna (+3).</span></div>
    <div class="row" style="justify-content:flex-end;margin-top:10px">${closeBtn()}</div>`);
  document.querySelectorAll('[data-p]').forEach(b => b.onclick = async () => {
    const pkg = D.diamondPackages.find(p => p.id === b.dataset.p);
    b.disabled = true;
    try {
      const res = await window.Payment.purchase(pkg); // <-- satu-satunya hook pembayaran
      if (res && res.ok) { S.diamonds += res.diamonds; S.coins += res.coins || 0; if (pkg.once) S.starterBought = true; save(); float(640, 300, `+${res.diamonds} 💎${res.demo ? ' (demo)' : ''}`, '#7b1fa2'); }
    } catch (e) { alert('Pembayaran gagal: ' + e.message); }
    openDiamond();
  });
  $('#ex').onclick = () => { if (S.diamonds >= 10) { S.diamonds -= 10; S.coins += 600; save(); } openDiamond(); };
  bindClose();
}

// ---------- MENU / TUTORIAL / LAPORAN ----------
function openMenu() {
  modal(`<h2>☰ Menu</h2>
    <div class="disc">Game ini hiburan/edukasi, bukan acuan medis. Semua merek obat & produk adalah fiktif. Untuk masalah kesehatan, tanyakan dokter atau apoteker.</div>
    <h3>Cara main</h3>
    <ul><li>🧺 Pelanggan belanja di rak lalu antre di <b>Kasir</b> → ketuk kasir/pelanggan untuk bayar.</li>
    <li>📄 Pelanggan resep & 💬 keluhan antre di <b>Meja Apoteker</b> → ketuk untuk melayani.</li>
    <li>📦 Isi stok rak pakai koin. 🛠️ Tambah rak, renovasi, beli kendaraan untuk pesanan antar.</li>
    <li>⭐ Reputasi tinggi = pelanggan makin ramai. Jangan biarkan antrean menunggu terlalu lama!</li></ul>
    <p class="muted">Progres tersimpan otomatis di browser ini (localStorage). Hari ke-${S.day}, total dilayani ${S.totalServed}.</p>
    <div class="row" style="justify-content:space-between"><button class="btn red" id="reset">Ulang dari awal</button>${closeBtn()}</div>`);
  $('#reset').onclick = () => { if (confirm('Hapus semua progres?')) { localStorage.removeItem(SAVE_KEY); S = defaultState(); newDay(); closeModal(); } };
  bindClose();
}
function tutorial() {
  modal(`<h2>🏪 Selamat datang di Apotek Sehat Mart!</h2>
    <p>Kamu mengelola <b>apotek supermarket</b>: obat bebas, vitamin, makanan & minuman sehat, alat kesehatan, perlengkapan bayi, sampai gantungan kunci lucu bertema kesehatan.</p>
    <ul><li>Ketuk <b>Kasir</b> saat ada pelanggan antre bayar.</li>
    <li>Ketuk pelanggan di <b>Meja Apoteker</b> untuk membaca resep atau mendengar keluhan.</li>
    <li>Kasus berbahaya (bayi, ibu hamil, tanda bahaya) → <b>rujuk ke dokter</b>.</li></ul>
    <div class="disc">Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.</div>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" id="st">Buka Apotek ▶</button></div>`);
  $('#st').onclick = () => { S.tutorialDone = true; closeModal(); };
}
function endDayReport() {
  day.reportShown = true;
  const ops = 40 + S.shelves * 15 + (S.vehicle ? 30 : 0);
  S.coins = Math.max(0, S.coins - ops);
  const perfect = day.rxBad + day.swBad === 0 && day.lost === 0 && day.served >= 5;
  if (perfect) S.diamonds += 3;
  const profit = day.income - day.spent - ops;
  modal(`<h2>🌙 Laporan Hari ${S.day}</h2>
    <div class="row" style="align-items:flex-start;gap:20px"><table class="rep" style="flex:1">
      <tr><td>Pendapatan</td><td>${day.income} 🪙</td></tr>
      <tr><td>Belanja stok</td><td>-${day.spent} 🪙</td></tr>
      <tr><td>Operasional (listrik, gaji, sewa)</td><td>-${ops} 🪙</td></tr>
      <tr><td><b>Laba hari ini</b></td><td style="color:${profit >= 0 ? '#0b7a5a' : '#d84343'}">${profit} 🪙</td></tr></table>
    <table class="rep" style="flex:1">
      <tr><td>Pelanggan dilayani</td><td>${day.served}</td></tr>
      <tr><td>Resep benar / salah</td><td>${day.rxOk} / ${day.rxBad}</td></tr>
      <tr><td>Swamedikasi benar / salah</td><td>${day.swOk} / ${day.swBad}</td></tr>
      <tr><td>Pelanggan kabur</td><td>${day.lost}</td></tr>
      <tr><td>Pesanan antar</td><td>${day.delivered}</td></tr>
      <tr><td>Reputasi</td><td>${day.repStart} → ${S.rep}</td></tr></table></div>
    ${perfect ? '<p class="demo">🌟 Hari sempurna! +3 💎</p>' : ''}
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn sec" id="stk">📦 Stok</button><button class="btn" id="nx">Hari Berikutnya ▶</button></div>`);
  S.day++; save();
  $('#nx').onclick = () => { newDay(); closeModal(); };
  $('#stk').onclick = () => { newDay(); paused = true; openStock(); };
}

// ---------- INPUT ----------
function toGame(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
cv.addEventListener('pointerdown', e => {
  if (paused) return;
  const p = toGame(e);
  const inR = (r, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
  if (inR(KASIR, 20) || (p.x > 860 && p.y > 510 && p.y < 650)) return checkout();
  if (inR(COUNTER, 20) || (p.x > 860 && p.y > 230 && p.y < 370)) return openCounter();
  const shelfIdx = [...Array(S.shelves).keys()].find(i => inR(shelfRect(i)));
  if (shelfIdx !== undefined) openStock(shelfCat(shelfIdx));
});
document.querySelectorAll('#toolbar button').forEach(b => b.onclick = () => {
  ({ stok: () => openStock(), upgrade: () => openUpgrade(), antar: openDelivery, diamond: openDiamond, menu: openMenu })[b.dataset.act]();
});

// ---------- GAMBAR ----------
function theme() { return D.themes.find(t => t.id === S.theme) || D.themes[0]; }
function rr(x, y, w, h, r, fill, stroke) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); } }
function emoji(e, x, y, size) { ctx.font = `${size}px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y); }
function text(t, x, y, size, color, align = 'center', weight = 800) { ctx.font = `${weight} ${size}px Nunito,"Segoe UI",Roboto,sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); }

function drawStore() {
  const th = theme();
  // lantai
  for (let y = TOP; y < BOTTOM; y += 40) for (let x = 0; x < W; x += 40) { ctx.fillStyle = ((x + y) / 40) % 2 ? th.floor1 : th.floor2; ctx.fillRect(x, y, 40, 40); }
  // dinding
  ctx.fillStyle = th.wall; ctx.fillRect(0, TOP, W, 84);
  ctx.fillStyle = '#00000014'; ctx.fillRect(0, TOP + 80, W, 6);
  rr(330, TOP + 12, 420, 54, 14, th.accent);
  text('➕ APOTEK SEHAT MART', 540, TOP + 39, 28, '#fff');
  emoji('🪴', 40, TOP + 50, 40); emoji('🪴', 860, TOP + 50, 40);
  [120, 220, 780].forEach(x => { rr(x, TOP + 16, 70, 44, 6, '#e8f7ff', '#ffffff'); ctx.fillStyle = '#ffffff88'; ctx.fillRect(x + 8, TOP + 20, 10, 36); });
  // pintu
  rr(0, 572, 18, 80, 4, th.accent); text('MASUK', 60, 645, 13, th.accent);
  // rak
  for (let i = 0; i < S.shelves; i++) drawShelf(i);
  for (let i = S.shelves; i < 10; i++) { const r = shelfRect(i); ctx.setLineDash([6, 6]); rr(r.x, r.y, r.w, r.h, 10, null, '#9db5ad'); ctx.setLineDash([]); text('+ rak', r.x + r.w / 2, r.y + r.h / 2, 16, '#9db5ad'); }
  // meja apoteker
  rr(COUNTER.x, COUNTER.y - 66, COUNTER.w, 60, 10, '#ffffff', '#cfe2db');
  ['💊', '🧪', '📋', '⚖️'].forEach((e, i) => emoji(e, COUNTER.x + 34 + i * 60, COUNTER.y - 36, 28));
  emoji('🧑‍⚕️', COUNTER.x + 125, COUNTER.y - 4, 44);
  rr(COUNTER.x, COUNTER.y + 16, COUNTER.w, COUNTER.h - 16, 12, th.accent);
  text('MEJA APOTEKER', COUNTER.x + COUNTER.w / 2, COUNTER.y + 43, 18, '#fff');
  // kasir
  emoji('🧑‍💼', KASIR.x + 160, KASIR.y - 18, 42);
  rr(KASIR.x, KASIR.y, KASIR.w, KASIR.h, 12, '#5d4037');
  rr(KASIR.x + 14, KASIR.y + 8, 60, 34, 6, '#263238'); text('🧾', KASIR.x + 44, KASIR.y + 25, 20, '#fff');
  text('KASIR', KASIR.x + 150, KASIR.y + 40, 20, '#fff');
  // kendaraan parkir
  const v = D.vehicles.find(v => v.id === S.vehicle);
  if (v) {
    if (delivery.busy > 0) { rr(1120, 590, 150, 46, 10, '#ffffffcc'); text(`${v.emoji} antar ${Math.ceil(delivery.busy)}s`, 1195, 613, 18, '#0b5a43'); }
    else { emoji(v.emoji, 1220, 612, 46); const left = delivery.orders.filter(o => !o.done).length; if (left) { rr(1236, 584, 28, 24, 12, '#d84343'); text(String(left), 1250, 596, 15, '#fff'); } }
  }
}
function drawShelf(i) {
  const r = shelfRect(i), cat = catById[shelfCat(i)];
  rr(r.x + 4, r.y + 6, r.w, r.h, 10, '#00000022');
  rr(r.x, r.y, r.w, r.h, 10, '#8d6e63');
  rr(r.x + 5, r.y + 5, r.w - 10, r.h - 26, 6, cat.color);
  const prods = D.products.filter(p => p.cat === cat.id);
  const total = prods.reduce((s, p) => s + S.stock[p.id], 0);
  prods.forEach((p, k) => { ctx.globalAlpha = S.stock[p.id] > 0 ? 1 : 0.25; emoji(p.emoji, r.x + 22 + k * 29, r.y + 28, 22); });
  ctx.globalAlpha = 1;
  text(cat.name, r.x + r.w / 2, r.y + r.h - 11, 12, '#fff');
  if (total === 0) { rr(r.x + 20, r.y + 14, r.w - 40, 26, 8, '#d84343'); text('KOSONG', r.x + r.w / 2, r.y + 27, 15, '#fff'); }
  else if (total < 12) { rr(r.x + r.w - 34, r.y - 10, 40, 22, 10, '#f5b301'); text('⚠ ' + total, r.x + r.w - 14, r.y + 1, 12, '#3b2a00'); }
}
function drawCustomer(c) {
  const y = c.y + Math.sin(c.bob) * (c.path.length ? 2.5 : 0.8);
  ctx.fillStyle = '#0000001f'; ctx.beginPath(); ctx.ellipse(c.x, c.y + 22, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  rr(c.x - 15, y - 2, 30, 26, 10, c.color);
  emoji(c.face, c.x, y - 16, 34);
  if (c.state === 'leave') { emoji(c.mood === 'happy' ? '😊' : c.mood === 'angry' ? '💢' : '😞', c.x + 20, y - 36, 20); if (c.items && c.items.length && c.mood === 'happy') emoji('🛍️', c.x + 18, y + 8, 18); return; }
  const waiting = (c.state === 'kasir' || c.state === 'counter') && !c.path.length;
  if (waiting) {
    const icon = c.type === 'shop' ? '🧺' : c.type === 'rx' ? '📄' : '💬';
    rr(c.x - 22, y - 78, 44, 40, 12, '#fff', '#0b7a5a');
    emoji(icon, c.x, y - 58, 24);
    const f = 1 - c.patience / c.maxPatience;
    rr(c.x - 22, y - 34, 44, 6, 3, '#00000022'); rr(c.x - 22, y - 34, 44 * Math.max(0, f), 6, 3, f > 0.5 ? '#43a047' : f > 0.25 ? '#f5b301' : '#d84343');
  } else if (c.state === 'browse') emoji('🤔', c.x + 18, y - 36, 18);
}
function drawFloats(dt) {
  for (const f of floats) { f.t += dt; ctx.globalAlpha = Math.max(0, 1 - f.t / 1.6); text(f.text, f.x, f.y - f.t * 40, 22, f.color); }
  ctx.globalAlpha = 1; floats = floats.filter(f => f.t < 1.6);
}
function drawHints() {
  const kq = queueOf('kasir').filter(c => !c.path.length).length, cq = queueOf('counter').filter(c => !c.path.length).length;
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 200);
  if (kq) { ctx.globalAlpha = 0.4 + 0.6 * pulse; text('👆 Ketuk untuk bayar', KASIR.x + 60, KASIR.y - 22, 16, '#b07d00'); }
  if (cq) { ctx.globalAlpha = 0.4 + 0.6 * pulse; text('👆 Ketuk untuk melayani', COUNTER.x + COUNTER.w / 2, COUNTER.y + COUNTER.h + 14, 16, '#b07d00'); }
  ctx.globalAlpha = 1;
  if (day.ended && !day.reportShown) { rr(440, 300, 400, 60, 16, '#000000aa'); text('🌙 Toko tutup… melayani sisa pelanggan', 640, 330, 20, '#fff'); }
}
function updateHUD() {
  $('#h-day').textContent = `Hari ${S.day}`;
  $('#h-time').style.width = Math.min(100, day.t / day.len * 100) + '%';
  $('#h-coins').textContent = `🪙 ${S.coins}`;
  $('#h-dia').textContent = `💎 ${S.diamonds}`;
  $('#h-lvl').textContent = `Lv ${S.level}`;
  $('#h-xp').style.width = (S.xp / xpNeed(S.level) * 100) + '%';
  const st = Math.max(1, Math.round(S.rep / 20));
  $('#h-rep').textContent = '⭐'.repeat(st) + '☆'.repeat(5 - st);
  $('#b-antar').textContent = (D.vehicles.find(v => v.id === S.vehicle) || { emoji: '🛵' }).emoji + ' Antar';
}

// ---------- LOOP ----------
function tick(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
  if (!paused) {
    day.t += dt;
    if (!day.ended) {
      spawnT -= dt;
      if (spawnT <= 0) { spawnCustomer(); spawnT = Math.max(2.6, 7.5 - S.rep / 25 - S.shelves * 0.18 - S.level * 0.1) * rnd(0.7, 1.3); }
      if (day.t >= day.len) day.ended = true;
    } else if (!day.reportShown && (!customers.length || day.t > day.len + 40)) {
      customers = []; endDayReport();
    }
    if (delivery.busy > 0) { delivery.busy -= dt; if (delivery.busy <= 0) { delivery.busy = 0; addCoins(delivery.reward, 1190, 580); addXP(12); changeRep(1); day.delivered++; } }
    updateCustomers(dt);
  }
  ctx.clearRect(0, 0, W, H);
  drawStore();
  customers.slice().sort((a, b) => a.y - b.y).forEach(drawCustomer);
  drawHints(); drawFloats(paused ? 0 : dt); updateHUD();
  requestAnimationFrame(tick);
}

newDay();
if (!S.tutorialDone) tutorial();
requestAnimationFrame(t => { lastT = t; tick(t); });
window.__game = { get S() { return S; }, get day() { return day; }, get customers() { return customers; }, spawnCustomer, openRx, openSw, openDiamond, openUpgrade, openStock, openDelivery, closeModal };
})();

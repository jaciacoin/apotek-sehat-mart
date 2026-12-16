// Apotek Sehat Mart v5.2 — 2.5D canvas + akun Firebase (+failover), plain JS, tanpa build step.
// Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.
(() => {
'use strict';
const GAME_VERSION = '5.14.1';
window.GAME_VERSION = GAME_VERSION;
const W = 1280, H = 720;
const D = window.GAME_DATA, P = window.People, A = window.Art;
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY_GUEST = 'apotekSehatMart_v4_guest', KEY_USER = uid => 'apotekSehatMart_v4_u_' + uid;
const LEGACY_KEYS = ['apotekSehatMart_v3', 'apotekSehatMart_v2', 'apotekSehatMart_v1'];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wibDate = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); // YYYY-MM-DD (WIB)
const monthKey = () => wibDate().slice(0, 7);
const prevDate = k => { const d = new Date(k + 'T12:00:00+07:00'); d.setDate(d.getDate() - 1); return wibDate(d); };
const fmtDate = ts => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ts));
const monthName = m => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(m + '-15T00:00:00Z'));
const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rp = n => (n < 0 ? '-Rp' : 'Rp') + String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const rpShort = n => n >= 1e12 ? 'Rp' + (n / 1e12).toFixed(n >= 1e13 ? 0 : 1).replace('.', ',') + ' T' : n >= 1e9 ? 'Rp' + (n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace('.', ',') + ' M' : n >= 1e6 ? 'Rp' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',') + ' jt' : rp(n);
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
const batchesFor = (p, day) => (p.own || p.cat === 'premium' || p.cat === 'inovasi') ? [] : batches(day); // Koleksi Premium mulai kosong (beli sendiri)
function freshStock(day) { const st = {}; D.products.forEach(p => st[p.id] = batchesFor(p, day)); return st; }
// ================= v5.2: CABANG, KANTOR PUSAT (KELOLA OMSET), EVENT & TENDER =================
const STORE_KEYS = ['stock', 'shelves', 'shelfCats', 'theme', 'ownedThemes', 'vehicle', 'ownedVehicles', 'spg', 'merch', 'orders', 'clean', 'interior', 'impulse', 'mp', 'kas'];
const locMemo = {};
const baseId = id => String(id || '').split('_')[0];
const locById = id => { if (locMemo[id]) return locMemo[id]; const [b, n] = String(id).split('_'), l = D.locations.find(x => x.id === b); if (!l) return undefined; return (locMemo[id] = n ? Object.assign({}, l, { id, base: b, n: +n, name: `${l.name} #${n}`, short: `${l.short} ${n}` }) : l); };
const blankSt = () => ({ dO: 0, dP: 0, mO: 0, mP: 0, mKey: 0, tO: 0, tP: 0, days: 0 });
const newBr = (mgr, day0, inv) => ({ open: true, mgr, up: { fas: 0, stok: 0, tim: 0 }, own: false, st: blankSt(), openedDay: day0, invested: inv || 0 });
function defaultHQ() {
  return { cur: 'pusat', stores: {}, br: { pusat: newBr(null, 1, 0) }, slotsBought: 0, lastTs: Date.now(), morale: 70, train: 0,
    inv: { pos: {}, px: {}, hist: {} }, biz: {}, csrAt: {}, rnd: { done: [], cur: null }, loans: {}, assets: {}, life: [], pl: { m: 1, cur: { rev: {}, exp: {} }, prev: null },
    evt: { pending: null, lastDay: 0, log: [] }, fx: { traffic: [], cost: [], patience: [], slow: [], market: [] }, tenders: [], tenderLast: 0, tenderDone: 0,
    weekly: { wk: 0, goals: [], base: {}, cnt: { tender: 0, csr: 0, branchDay: 0 } }, neg: 0, startDay: 0, bizLog: [] };
}
function sanitizeHQ(h) {
  const d0 = defaultHQ(); h = Object.assign(d0, h && typeof h === 'object' ? h : {});
  h.inv = Object.assign({ pos: {}, px: {}, hist: {} }, h.inv || {}); h.fx = Object.assign({ traffic: [], cost: [], patience: [], slow: [], market: [] }, h.fx || {});
  h.evt = Object.assign({ pending: null, lastDay: 0, log: [] }, h.evt || {}); h.rnd = Object.assign({ done: [], cur: null }, h.rnd || {});
  h.rnd.done = h.rnd.done.filter(id => D.rnd.some(r => r.id === id)); if (h.rnd.cur && !D.rnd.some(r => r.id === h.rnd.cur.id)) h.rnd.cur = null;
  h.weekly = Object.assign({ wk: 0, goals: [], base: {}, cnt: { tender: 0, csr: 0, branchDay: 0 } }, h.weekly || {}); h.pl = Object.assign({ m: 1, cur: { rev: {}, exp: {} }, prev: null }, h.pl || {});
  D.invest.forEach(i => { if (!(h.inv.px[i.id] > 0)) h.inv.px[i.id] = i.start; if (!Array.isArray(h.inv.hist[i.id]) || !h.inv.hist[i.id].length) h.inv.hist[i.id] = [h.inv.px[i.id]]; });
  Object.keys(h.br).forEach(id => { if (!locById(id)) delete h.br[id]; }); h.lux = Array.isArray(h.lux) ? h.lux.filter(id => D.luxury.some(x => x.id === id)) : [];
  if (!h.br.pusat) h.br.pusat = newBr(null, 1, 0);
  Object.values(h.br).forEach(b => { b.up = Object.assign({ fas: 0, stok: 0, tim: 0 }, b.up || {}); b.st = Object.assign(blankSt(), b.st || {}); Object.keys(b.up).forEach(k => { b.up[k] = Math.max(0, Math.min(D.brMaxLv, b.up[k] | 0)); }); if (b.mgr && !D.managers.some(m => m.id === b.mgr.tier)) b.mgr = null; });
  if (!h.br[h.cur]) h.cur = 'pusat';
  Object.keys(h.stores).forEach(id => { if (!h.br[id] || id === h.cur) delete h.stores[id]; });
  ['tenders', 'life'].forEach(k => { if (!Array.isArray(h[k])) h[k] = []; });
  h.life = h.life.filter(id => D.lifestyle.some(x => x.id === id)); h.morale = Math.max(0, Math.min(100, +h.morale || 0)); h.train = Math.max(0, Math.min(5, h.train | 0));
  return h;
}
function syncRnd(m) { // produk R&D hanya terdaftar bila risetnya selesai
  const done = new Set((m && m.hq && m.hq.rnd && m.hq.rnd.done) || []);
  for (let i = D.products.length - 1; i >= 0; i--) if (D.products[i].rnd) { delete prodById[D.products[i].id]; D.products.splice(i, 1); }
  D.rndProducts.forEach(p => { if (done.has(p.rnd)) { const q = Object.assign({}, p); D.looks[q.id] = q.look; delete q.look; D.products.push(q); prodById[q.id] = q; } });
}
function ensureAllStocks(m) {
  const fix = st => { D.products.forEach(p => { if (st && !Array.isArray(st[p.id])) st[p.id] = batchesFor(p, m.day); }); };
  fix(m.stock); Object.values((m.hq && m.hq.stores) || {}).forEach(s => fix(s.stock));
}
const HQ = () => S.hq;
const curLoc = () => locById(HQ().cur) || locById('pusat');
const curBr = () => HQ().br[HQ().cur];
const brLv = (k, id) => { const b = HQ().br[id || HQ().cur]; return b ? b.up[k] : 0; };
const hasPass = () => !!S.branchPass;
const gameMonth = (d = S.day) => Math.floor((d - 1) / 30) + 1;
function plAdd(kind, key, amt) {
  const H = HQ(), m = gameMonth(); if (H.pl.m !== m) { H.pl.prev = H.pl.cur; H.pl.cur = { rev: {}, exp: {} }; H.pl.m = m; }
  H.pl.cur[kind][key] = (H.pl.cur[kind][key] || 0) + Math.round(amt);
}
function brRecord(id, o, p) {
  const b = HQ().br[id]; if (!b) return; const st = b.st, m = gameMonth(); if (st.mKey !== m) { st.mKey = m; st.mO = 0; st.mP = 0; }
  st.dO = Math.round(o); st.dP = Math.round(p); st.mO += st.dO; st.mP += st.dP; st.tO += st.dO; st.tP += st.dP; st.days++;
}
const fxSum = k => HQ().fx[k].reduce((a, f) => a + (f.left > 0 ? f.v : 0), 0);
function fxAdd(k, v, left, tag) { const arr = HQ().fx[k]; const i = arr.findIndex(f => f.tag === tag && tag); if (i >= 0) arr[i] = { v, left, tag }; else arr.push({ v, left, tag }); }
const mktBonus = () => Math.max(-0.3, Math.min(D.marketingCap, fxSum('traffic')));
const salesBonus = () => petSales() + eliksirB('sales') + intMod('sales') + luxBonus('sales') + (bizLv('label') * (D.biz.find(b => b.id === 'label').sales)) + HQ().train * 0.02;
const bizLv = id => (HQ().biz[id] || 0);
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const hqRent = () => { const b = curBr(); return b && b.own ? 0 : curLoc().rent; };
const locTrafficMult = () => { const l = curLoc(), season = l.season && l.season.months.includes(new Date().getMonth() + 1) ? l.season.mult : 1; return Math.max(0.7, Math.min(1.7, l.foot / 55)) * (1 + 0.08 * brLv('fas')) * season; };

// ---------- biaya & slot cabang ----------
const branchesOpen = () => Object.keys(HQ().br).filter(id => id !== 'pusat');
const branchSlots = () => Infinity; // v5.3: tanpa batas cabang (biaya kas makin naik)
const locMinLevel = l => Math.max(6, l.minLevel - (hasPass() ? D.branchRules.passLevelDiscount : 0));
function locCost(l) {
  const open = branchesOpen().map(locById).filter(Boolean);
  if (l.dia) return Math.round(l.dia * (1 + 0.25 * open.filter(x => x.dia).length));
  return Math.round(l.cost * (1 + D.branchRules.costStep * open.filter(x => x.cost).length) / 100000) * 100000;
}
const upCost = (k, lv) => Math.round(D.brUpgrades.find(u => u.id === k).base * (1 + 0.9 * lv) / 50000) * 50000;
const buildingPrice = l => l.rent * D.branchRules.buyoutMonths;
function openBranchNow(id, dia) {
  const l = locById(id), H = HQ(), cost = dia ? 0 : locCost(l);
  H.br[id] = newBr({ tier: 'junior', name: uniqueName(baseId(id), 'Apt.') }, S.day, dia ? Math.round(locCost(l) * D.diamond.exchangeValue * 0.5) : cashCost(cost));
  H.stores[id] = newStore(); ensureAllStocks(S); ensureCrew(id); H.br[id].visited = false; setGoal(id, H.goalWk || Math.floor((S.day - 1) / 7) + 1); H.cer = id; brbarKey = '';
  float(640, 300, `🏬 ${storeName(id)} dibuka!`, '#1565c0'); SFX.level(); checkAch();
}
function newStore() { const st = { stock: freshStock(S.day), shelves: 4, shelfCats: D.shelfOrder.slice(), theme: 'standar', ownedThemes: ['standar'], vehicle: null, ownedVehicles: [], spg: [], merch: [], orders: [], clean: 100, interior: [], impulse: false, mp: newMp(), kas: newKas() }; return st; }
function switchStoreOld52(id) {
  const H = HQ(); if (id === H.cur || !H.br[id]) return false;
  if (!(day.ended || day.t < 12)) { float(640, 300, '🗺️ Pindah cabang hanya bisa di awal hari / saat tutup toko', '#e65100'); SFX.err(); return false; }
  H.stores[H.cur] = {}; STORE_KEYS.forEach(k => { H.stores[H.cur][k] = S[k]; });
  const st = H.stores[id] || newStore(); delete H.stores[id]; STORE_KEYS.forEach(k => { S[k] = st[k]; });
  H.cur = id; ensureAllStocks(S); staticKey = ''; spriteCache.clear(); newDay(); save(); SFX.chime();
  float(640, 300, `📍 Sekarang di ${curLoc().name}`, '#1565c0'); return true;
}

// ---------- simulasi pasif ----------
function storeSim(id) {
  const H = HQ(), loc = locById(id), b = H.br[id], mgr = b.mgr && D.managers.find(m => m.id === b.mgr.tier);
  const season = loc.season && loc.season.months.includes(new Date().getMonth() + 1) ? loc.season.mult : 1, st = H.stores[id];
  const shelfF = id === 'pusat' && st ? 0.7 + 0.04 * st.shelves + 0.05 * st.merch.length + 0.04 * st.spg.length : 1;
  const cust = loc.foot * (1 + 0.08 * b.up.fas) * (1 + mktBonus()) * season * shelfF * rnd(0.88, 1.12);
  const basket = loc.basket * (1 + 0.08 * b.up.stok);
  const eff = (mgr ? mgr.skill : 0.5) * (1 + 0.05 * b.up.tim) * (0.9 + 0.2 * H.morale / 100) * (1 + (vipOn() ? D.vip.branchBonus : 0));
  const rev = Math.round(cust * basket * eff), gross = rev * D.branchRules.marginAuto, rent = b.own ? 0 : loc.rent, sal = mgr ? mgr.salary : 0;
  return { rev, gross, rent, sal, profit: Math.round(gross - rent - sal), cust: Math.round(cust), noMgr: !mgr };
}
function bizDaily(def) {
  const lv = bizLv(def.id); if (!lv) return null;
  const rf = def.rep ? 0.7 + S.rep / 100 * 0.6 : 1;
  const inc = def.inc * D.bizMult[lv - 1] * rf * rnd(0.75, 1.25), up = def.upkeep * (1 + 0.3 * (lv - 1));
  const incident = def.risk && Math.random() < def.risk;
  return { inc: Math.round(inc), up: Math.round(up), incident, net: Math.round(inc - up - (incident ? up * 4 : 0)) };
}
function investTick(shock) {
  const H = HQ(), mk = fxSum('market');
  D.invest.forEach(i => {
    let px = H.inv.px[i.id]; px *= Math.exp(i.mu - 0.5 * i.sd * i.sd + i.sd * gauss() + (i.riskN >= 3 ? mk : 0) + (shock && i.riskN >= 3 ? shock : 0));
    px = Math.max(i.id === 'aptk' ? 1 : i.start * 0.05, px); H.inv.px[i.id] = px; H.inv.hist[i.id].push(px); if (H.inv.hist[i.id].length > 24) H.inv.hist[i.id].shift();
  });
}
const invValue = () => D.invest.reduce((a, i) => a + ((HQ().inv.pos[i.id] || { u: 0 }).u * HQ().inv.px[i.id]), 0);
function passiveDay(rep, offline) {
  const H = HQ();
  Object.keys(H.br).forEach(id => {
    const f = offline ? (id === H.cur ? 0 : 1) : 1 - Math.min(1, (day && day.man && day.man[id]) || (id === H.cur ? 1 : 0)); if (f < 0.02 || !H.br[id].open) return; const r = passOnline(scaleSim(storeSim(id), f));
    S.cash += r.profit; brRecordDay(id, r.rev, r.profit, offline ? 'off' + (H.offN = (H.offN || 0) + 1) : S.day); plAdd('rev', 'Cabang (otomatis)', r.rev); plAdd('exp', 'HPP cabang', r.rev - r.gross); plAdd('exp', 'Sewa & gaji cabang', r.rent + r.sal);
    rep.lines.push(`${locById(id).icon} ${esc(storeName(id))}${f < 0.98 ? ` (otomatis ${Math.round(f * 100)}% hari)` : ''}: omset ${rpShort(r.rev)}${r.on ? ` (🛒 online ${rpShort(r.on)})` : ''} · laba ${r.profit >= 0 ? '' : '−'}${rpShort(Math.abs(r.profit))}${r.noMgr ? ' ⚠️ tanpa manajer' : ''}`); rep.passive += r.profit;
    if (r.profit > 0) H.weekly.cnt.branchDay++;
  });
  D.biz.forEach(def => { const r = bizDaily(def); if (!r) return; S.cash += r.net; plAdd('rev', 'Bisnis sampingan', r.inc); plAdd('exp', 'Operasional bisnis', r.up + (r.incident ? r.up * 4 : 0)); rep.passive += r.net;
    rep.lines.push(`${def.icon} ${def.name}: ${r.net >= 0 ? '+' : '−'}${rpShort(Math.abs(r.net))}${r.incident ? ' ⚠️ insiden!' : ''}`); });
  const before = invValue(); investTick(offline ? 0 : 0); const after = invValue(); if (before > 0) rep.lines.push(`📈 Portofolio investasi: ${after >= before ? '+' : '−'}${rpShort(Math.abs(after - before))} (nilai ${rpShort(after)})`);
  Object.keys(H.loans).forEach(id => { const L = D.loans.find(x => x.id === id), pr = H.loans[id]; if (!L || !(pr > 0)) return; const i = Math.round(pr * L.rate * (vipOn() ? 1 - D.loanRules.primeDiscount : 1)); S.cash -= i; plAdd('exp', 'Bunga pinjaman', i); rep.lines.push(`🏦 Bunga ${L.name}: −${rpShort(i)}`); });
  Object.keys(H.assets).forEach(id => { H.assets[id].v = Math.round(H.assets[id].v * (1 + D.assetRules.appreciation)); });
  if (H.rnd.cur) { H.rnd.cur.left--; if (H.rnd.cur.left <= 0) { const r = D.rnd.find(x => x.id === H.rnd.cur.id); H.rnd.done.push(r.id); H.rnd.cur = null; syncRnd(S); ensureAllStocks(S); rep.lines.push(`🔬 Riset selesai: <b>${r.name}</b> → produk baru di kategori Inovasi (Upgrade → Atur Rak)`); } }
  ['traffic', 'cost', 'patience', 'slow', 'market'].forEach(k => { H.fx[k].forEach(f => f.left--); H.fx[k] = H.fx[k].filter(f => f.left > 0); });
  H.morale = Math.max(0, H.morale - 3);
}
function hqCatchUp() {
  const H = HQ(), el = Date.now() - (H.lastTs || Date.now()), n = Math.max(0, Math.min(6, Math.floor(el / 600000)));
  if (!n || (Object.keys(H.br).length < 2 && !D.biz.some(b => bizLv(b.id)) && invValue() <= 0)) return null;
  const rep = { lines: [], passive: 0 }; const cash0 = S.cash; for (let i = 0; i < n; i++) passiveDay(rep, true);
  return { n, gain: S.cash - cash0, lines: rep.lines.slice(-8) };
}
function offlineModal(o, next) {
  modal(`<h2>🌙 Selama kamu pergi…</h2><div class="card center"><div style="font-size:42px">🏛️</div>Cabang & bisnismu terus berjalan <b>${o.n} hari</b> (setiap ±10 menit offline = 1 hari, maks 6).<br><b class="price">${o.gain >= 0 ? '+' : '−'}${rp(Math.abs(o.gain))}</b> bersih.</div><div class="muted" style="font-size:13px">${o.lines.join('<br>')}</div><div class="row end"><button class="btn" id="ok">Lanjut</button></div>`);
  $('#ok').onclick = () => { closeModal(); next(); };
}

// ---------- akhir hari & awal hari ----------
function hqEndDay(ops, wages) {
  const H = HQ(), rep = { lines: [], passive: 0 }, prof = day.income - day.spent - ops - wages;
  { const ids = Object.keys(Object.assign({ [H.cur]: 1 }, day.man || {}, day.incBy || {})), rt = rentToday();
    ids.forEach(id => { const inc = (day.incBy || {})[id] || 0, sp = (day.spentBy || {})[id] || 0, r = rentOf(id) * Math.min(1, ((day.man || {})[id]) || 0), extra = id === H.cur ? ops - rt + wages : 0, p = inc - sp - r - extra; brRecordDay(id, inc, p); if (p > 0 && id !== 'pusat' && inc > 0) H.weekly.cnt.branchDay++; }); }
  plAdd('rev', 'Penjualan toko', day.income); plAdd('exp', 'Stok toko', day.spent); plAdd('exp', 'Operasional & sewa', ops); plAdd('exp', 'Gaji', wages);
  if (H.evt.pending) { const e = EVENTS.find(x => x.id === H.evt.pending); if (e) { const c = e.ch.slice().reverse().find(c => !c.cost && !c.dia) || e.ch[e.ch.length - 1], res = c.cost || c.dia ? 'Tidak diputuskan — event berlalu.' : c.fn(); H.evt.log.unshift({ day: S.day, icon: e.icon, title: e.title, pick: c.label + ' (otomatis)', res }); H.evt.log = H.evt.log.slice(0, 8); rep.lines.push(`${e.icon} Event “${e.title}” diputuskan otomatis: ${c.label}`); } H.evt.pending = null; }
  if (H.tOffer) { rep.lines.push(`📦 Tawaran tender ${esc(H.tOffer.client)} kedaluwarsa (tidak diambil)`); H.tOffer = null; }
  { const rd = [S.interior || [], ...Object.values(H.stores).map(st => st.interior || [])].flat().reduce((a, id) => a + ((D.interior.find(x => x.id === id) || { bonus: {} }).bonus.repDay || 0), 0) + luxBonus('repDay'); if (rd > 0) changeRep(Math.min(2, rd)); }
  passiveDay(rep, false);
  // tender
  H.tenders = H.tenders.filter(t => { if (S.day > t.due) { changeRep(-D.tenderRules.repFail); rep.lines.push(`📦 Tender ${esc(t.client)} GAGAL (lewat tenggat) · reputasi −${D.tenderRules.repFail}`); return false; } return true; });
  if (!H.fx.slow.length) {} 
  // neg cash
  if (S.cash < 0) { H.neg++; if (H.neg >= D.loanRules.negDaysLimit) { H.neg = 0; changeRep(-D.loanRules.penaltyRep); rep.lines.push(`📞 Penagih utang datang! Kas negatif ${D.loanRules.negDaysLimit} hari → reputasi −${D.loanRules.penaltyRep}`); } else rep.lines.push(`⚠️ Kas negatif (${H.neg}/${D.loanRules.negDaysLimit} hari)`); } else H.neg = 0;
  // tujuan mingguan
  H.weekly.goals.forEach(g => { if (!g.done && weeklyProg(g) >= g.n) { g.done = true; S.cash += g.reward.cash || 0; if (g.reward.xp) addXP(g.reward.xp); if (g.reward.rep) changeRep(g.reward.rep); plAdd('rev', 'Hadiah tujuan mingguan', g.reward.cash || 0); rep.lines.push(`🎯 Tujuan mingguan selesai: ${g.text} → +${rp(g.reward.cash || 0)}`); SFX.level(); } });
  checkBranchGoals(rep.lines); rollBranchGoals(S.day + 1).forEach(l => rep.lines.push(l));
  const net = invValue();
  ipoDaily(rep.lines);
  const html = rep.lines.length ? `<div class="card hqrep"><b>🏛️ Kantor Pusat — ringkasan pasif hari ini</b> <span class="muted">(${rp(rep.passive)} dari cabang/bisnis)</span><div class="muted" style="font-size:13px;margin-top:4px">${rep.lines.join('<br>')}</div></div>` : '';
  return { html, passive: rep.passive };
}
function weeklyProg(g) {
  const H = HQ(), b = H.weekly.base;
  if (g.key === 'omset') return S.stats.totalOmset - (b.omset || 0); if (g.key === 'served') return S.totalServed - (b.served || 0);
  if (g.key === 'rxOk') return S.stats.rxOk - (b.rxOk || 0); if (g.key === 'upRel') return S.stats.upRel - (b.upRel || 0);
  return H.weekly.cnt[g.key] || 0;
}
function rollWeekly() {
  const H = HQ(), wk = Math.floor((S.day - 1) / 7) + 1; if (H.weekly.wk === wk) return;
  const pool = D.weeklyPool.filter(g => !g.needBranch || branchesOpen().length), picks = shuffle(pool).slice(0, 3);
  H.weekly = { wk, base: { omset: S.stats.totalOmset, served: S.totalServed, rxOk: S.stats.rxOk, upRel: S.stats.upRel }, cnt: { tender: 0, csr: 0, branchDay: 0 }, goals: picks.map(g => { const n = g.n(S.level); return { key: g.key, n, text: g.text(n), reward: g.reward(n), done: false }; }) };
}
function hqStartDay() {
  const H = HQ(); if (H.startDay === S.day) return; H.startDay = S.day; rollWeekly(); rollBranchGoals(S.day).forEach(l => float(640, 260, l.replace(/<[^>]+>/g, ''), '#7b1fa2'));
  if (S.day >= 4 && H.tenders.length < D.tenderRules.maxActive && S.day - H.tenderLast >= 4 && Math.random() < 0.5) { H.tenderLast = S.day; return tenderOffer(); }
  if (S.day >= 3 && !H.evt.pending && S.day - H.evt.lastDay >= 2 && Math.random() < 0.45) { const e = pickEvent(); if (e) { H.evt.pending = e.id; H.evt.lastDay = S.day; showEvent(); } }
}

// ---------- EVENT ACAK ----------
const hasExpired = () => D.products.some(p => expiredQty(p.id) > 0);
const EVENTS_FIX = { bpom: { label: '⚡ Perbaiki langsung pakai 💎', dia: 6, desc: 'Tim audit kilat: buang ED, bersihkan, catat suhu → pasti lolos, reputasi +4', fn: () => { fixIssues(); changeRep(4); return 'Semua beres dalam sekejap. Lolos dengan pujian! Reputasi +4.'; } }, pajak: { label: '⚡ Rapikan laporan pakai 💎', dia: 4, desc: 'Konsultan kilat — pasti aman', fn: () => 'Laporan rapi seketika, tidak ada temuan.' } };
const EVENTS = [
  { id: 'flu', icon: '🤧', title: 'Wabah Flu di Kota!', text: 'Puskesmas melaporkan lonjakan flu & batuk-pilek. Warga mencari obat bebas dan vitamin.', w: 3, ch: [
    { label: 'Siapkan stok darurat + promo vitamin', cost: 4000000, desc: 'Pengunjung +30% selama 5 hari', fn: () => { fxAdd('traffic', 0.30, 5, 'flu'); return 'Promo vitamin jalan! Pengunjung +30% 5 hari. Pastikan stok obat bebas cukup.'; } },
    { label: 'Bagi masker gratis (CSR)', cost: 1500000, desc: 'Reputasi +3, pengunjung +18% 4 hari', fn: () => { S.rep = Math.min(100, S.rep + 3); fxAdd('traffic', 0.18, 4, 'flu'); return 'Warga senang. Reputasi +3, pengunjung +18% 4 hari.'; } },
    { label: 'Jalan seperti biasa', desc: 'Pengunjung +10% 5 hari (stok bisa cepat habis)', fn: () => { fxAdd('traffic', 0.10, 5, 'flu'); return 'Pengunjung +10% 5 hari.'; } }] },
  { id: 'bpom', icon: '📋', title: 'Inspeksi BPOM Mendadak', text: 'Petugas BPOM akan memeriksa apotek besok: kedaluwarsa, penyimpanan & kebersihan.', w: 2, ch: [
    { label: 'Rapikan & audit semuanya dulu', cost: 1000000, desc: 'Pasti lolos: reputasi +4', fn: () => { D.products.forEach(p => removeExpired(p.id)); S.clean = 100; changeRep(4); return 'Semua barang ED dibuang, toko dibersihkan. Lolos dengan pujian! Reputasi +4.'; } },
    { label: 'Hadapi apa adanya', desc: 'Lolos jika tak ada barang ED & kebersihan ≥60; jika tidak: denda Rp5 jt, reputasi −8', fn: () => { if (!hasExpired() && S.clean >= 60) { changeRep(4); return 'Lolos tanpa temuan! Reputasi +4.'; } S.cash -= 5000000; plAdd('exp', 'Denda & event', 5000000); changeRep(-8); return 'Ditemukan barang ED / toko kurang bersih. Denda Rp5.000.000 & reputasi −8.'; } }] },
  { id: 'saingan', icon: '🏪', title: 'Pesaing Buka di Seberang Jalan', text: 'Apotek baru dengan promo besar-besaran membuka pintu tepat di dekatmu.', w: 2, ch: [
    { label: 'Perang harga: diskon & flyer', cost: 3000000, desc: 'Pengunjung +20% 4 hari', fn: () => { fxAdd('traffic', 0.20, 4, 'saingan'); return 'Flyer disebar! Pengunjung +20% 4 hari.'; } },
    { label: 'Tingkatkan pelayanan & ramah', cost: 5000000, desc: 'Reputasi +3, pelanggan lebih sabar 7 hari, moral +10', fn: () => { changeRep(3); fxAdd('patience', 0.10, 7, 'saingan'); HQ().morale = Math.min(100, HQ().morale + 10); return 'Pelayanan prima! Reputasi +3, antre lebih sabar 7 hari.'; } },
    { label: 'Abaikan saja', desc: 'Pengunjung −12% 6 hari', fn: () => { fxAdd('traffic', -0.12, 6, 'saingan'); return 'Sebagian pelanggan pindah. Pengunjung −12% 6 hari.'; } }] },
  { id: 'supplier', icon: '🚚', title: 'Supplier Terlambat', text: 'Distributor utama kehabisan armada. Pengiriman stok tertunda.', w: 2, ch: [
    { label: 'Pakai supplier alternatif', desc: 'Biaya stok +25% selama 4 hari', fn: () => { fxAdd('cost', 0.25, 4, 'sup'); return 'Supplier alternatif lebih mahal (+25% biaya stok 4 hari), tapi tepat waktu.'; } },
    { label: 'Tunggu saja', desc: 'Pengiriman tunai 2,5× lebih lama 3 hari', fn: () => { fxAdd('slow', 1.5, 3, 'sup'); return 'Pengiriman restock tunai jadi 2,5× lebih lama selama 3 hari. 💎 tetap instan.'; } },
    { label: 'Beli darurat di apotek tetangga', cost: 3000000, desc: '+6 unit untuk 8 produk acak', fn: () => { shuffle(D.products.filter(p => unlockedCats().includes(p.cat))).slice(0, 8).forEach(p => addStock(p.id, 6)); return 'Stok darurat masuk: +6 unit untuk 8 produk.'; } }] },
  { id: 'viral', icon: '📱', title: 'Ulasanmu Viral!', text: 'Sebuah video tentang apotekmu menyebar cepat di media sosial. Reaksinya…', w: 2, ch: [
    { label: 'Manfaatkan: bikin promo kilat', cost: 2000000, desc: 'Pengunjung +25% 3 hari (jika positif) / redam isu (jika negatif)', fn: () => { if (Math.random() < 0.65) { fxAdd('traffic', 0.25, 3, 'viral'); return 'Videonya POSITIF! Antrean mengular. Pengunjung +25% 3 hari. 😍'; } changeRep(-2); return 'Ternyata videonya kritik soal antrean. Promo meredam: reputasi hanya −2.'; } },
    { label: 'Balas dengan ramah & minta maaf bila perlu', desc: 'Reputasi +2 (aman)', fn: () => { changeRep(2); return 'Balasan sopanmu dipuji netizen. Reputasi +2.'; } },
    { label: 'Abaikan', desc: 'Tak ada efek, tak ada peluang', fn: () => 'Viral lewat begitu saja.' }] },
  { id: 'libur', icon: '🏖️', title: 'Libur Panjang!', text: 'Warga berbondong-bondong belanja kebutuhan kesehatan sebelum liburan.', w: 2, ch: [
    { label: 'Karyawan lembur', desc: 'Pengunjung +25% 4 hari, moral −12', fn: () => { fxAdd('traffic', 0.25, 4, 'libur'); HQ().morale = Math.max(0, HQ().morale - 12); return 'Lembur! Pengunjung +25% 4 hari, moral −12.'; } },
    { label: 'Buka normal', desc: 'Pengunjung +8% 4 hari', fn: () => { fxAdd('traffic', 0.08, 4, 'libur'); return 'Pengunjung +8% 4 hari.'; } },
    { label: 'Tutup lebih awal agar tim libur', desc: 'Moral +12, pengunjung −8% 3 hari', fn: () => { HQ().morale = Math.min(100, HQ().morale + 12); fxAdd('traffic', -0.08, 3, 'libur'); return 'Tim bahagia (moral +12). Pengunjung −8% 3 hari.'; } }] },
  { id: 'pajak', icon: '🧾', title: 'Pemeriksaan Pajak', text: 'Kantor pajak meminta laporan keuangan tahun ini.', w: 1, ch: [
    { label: 'Sewa konsultan pajak', cost: 2000000, desc: 'Aman', fn: () => 'Laporan rapi, tidak ada temuan.' },
    { label: 'Urus sendiri', desc: '50%: aman · 50%: denda Rp6 jt', fn: () => { if (Math.random() < 0.5) return 'Beruntung, tidak ada temuan.'; S.cash -= 6000000; plAdd('exp', 'Denda & event', 6000000); return 'Ada kekurangan laporan. Denda Rp6.000.000.'; } }] },
  { id: 'pasar', icon: '📉', title: 'Gejolak Pasar Saham', text: 'Bursa bergejolak. Saham farmasi anjlok ±15% hari ini (fiktif).', w: 2, need: () => true, ch: [
    { label: 'Tenang, tahan investasi', desc: 'Tidak melakukan apa-apa', fn: () => { investTick(-0.12); fxAdd('market', 0.01, 3, 'pasar'); return 'Pasar turun, tapi kamu tahan. Rebound pelan 3 hari.'; } },
    { label: 'Jual semua saham & koin (amankan kas)', desc: 'Cairkan sebelum turun (biaya 1%)', fn: () => { const v = sellRisky(); investTick(-0.12); return `Terjual aman: kas +${rp(v)}.`; } },
    { label: 'Beli saat murah (Rp5 jt di MDKJ)', cost: 5000000, desc: 'Berisiko!', fn: () => { investTick(-0.12); const px = HQ().inv.px.mdkj, u = 5000000 * 0.99 / px, p = HQ().inv.pos.mdkj || { u: 0, cost: 0 }; p.u += u; p.cost += 5000000; HQ().inv.pos.mdkj = p; fxAdd('market', 0.012, 4, 'pasar'); return 'Kamu membeli MDKJ di harga diskon. Semoga rebound!'; } }] }
];
EVENTS.forEach(e => { if (EVENTS_FIX[e.id]) e.ch.splice(1, 0, EVENTS_FIX[e.id]); });
function fixIssues() { D.products.forEach(p => removeExpired(p.id)); S.clean = 100; day.dirt = []; S.tempDay = S.day; staticKey = ''; }
function inspIssues() { const expN = D.products.reduce((a, p) => a + expiredQty(p.id), 0); return [expN ? `🗑️ ${expN} unit kedaluwarsa di rak` : '', S.clean < 60 ? `🧽 Kebersihan ${Math.round(S.clean)}% (min 60%)` : '', S.tempDay !== S.day ? '🌡️ Suhu hari ini belum dicatat' : ''].filter(Boolean); }
const fixCost = n => ({ cash: 150000 * n + 100000, dia: 2 * n + 1 });
function runInspection() {
  day.inspDone = true; const iss = inspIssues(); if (!iss.length) return runInspectionJudge();
  const fc = fixCost(iss.length), dd = diaDisc(fc.dia);
  modal(`<h2>📋 Petugas inspeksi sudah di pintu!</h2><div class="card"><b>Temuan yang akan diperiksa:</b><ul style="margin:6px 0">${iss.map(t => `<li>${t}</li>`).join('')}</ul><span class="muted">Jika dibiarkan: denda ${rp(100000 * iss.length)} & reputasi −${3 * iss.length}.</span></div>
    <div class="card prem"><b>⚡ Perbaiki langsung</b> — tim kilat membuang barang ED, membersihkan lantai & mencatat suhu sebelum petugas masuk → <b>pasti lulus</b> (+Rp300.000, reputasi +5).</div>
    <div class="row end"><button class="btn sec" id="face">Hadapi apa adanya</button><button class="btn" id="fixc" ${S.cash < fc.cash ? 'disabled' : ''}>⚡ Perbaiki ${rp(fc.cash)}</button><button class="btn gold" id="fixd" ${S.diamonds < dd ? 'disabled' : ''}>⚡ Perbaiki 💎 ${dd}</button></div>`);
  $('#face').onclick = runInspectionJudge;
  $('#fixc').onclick = () => { if (S.cash < fc.cash) return SFX.err(); S.cash -= fc.cash; plAdd('exp', 'Denda & event', fc.cash); fixIssues(); SFX.ok(); runInspectionJudge(); };
  $('#fixd').onclick = () => { if (S.diamonds < dd) return SFX.err(); S.diamonds -= dd; S.stats.diaSpent += dd; fixIssues(); SFX.ok(); cloudSave(true); runInspectionJudge(); };
}
function sellRisky() { const H = HQ(); let tot = 0; D.invest.filter(i => i.riskN >= 3).forEach(i => { const p = H.inv.pos[i.id]; if (!p || !p.u) return; const v = Math.round(p.u * H.inv.px[i.id] * (1 - D.investRules.fee)); tot += v; plAdd(v - p.cost >= 0 ? 'rev' : 'exp', 'Investasi (realisasi)', Math.abs(v - p.cost)); S.cash += v; delete H.inv.pos[i.id]; }); return tot; }
function pickEvent() { const pool = EVENTS.filter(e => !e.need || e.need()); const bag = pool.flatMap(e => Array(e.w).fill(e)); return pick(bag); }
function showEvent() {
  const H = HQ(), e = EVENTS.find(x => x.id === H.evt.pending); if (!e) { H.evt.pending = null; return; }
  modal(`<h2>${e.icon} ${e.title}</h2><div class="card">${e.text}</div><div class="grid">${e.ch.map((c, i) => `<button class="opt evc" data-ev="${i}" ${(c.cost && S.cash < c.cost) || (c.dia && S.diamonds < diaDisc(c.dia)) ? 'disabled' : ''}><b>${c.label}</b>${c.cost ? ` <span class="price">${rp(c.cost)}</span>` : ''}${c.dia ? ` <span class="price">💎 ${diaDisc(c.dia)}</span>` : ''}<br><span class="muted">${c.desc}</span></button>`).join('')}</div><div class="muted" style="font-size:13px">Pilihan ini memengaruhi beberapa hari ke depan. <b>⏳ Nanti</b> = putuskan kapan saja hari ini lewat 🏛️ Cabang & HQ → Event; bila belum diputuskan saat tutup toko, otomatis dipilih opsi tanpa biaya.</div><div class="row end"><button class="btn sec" id="later">⏳ Nanti</button></div>`);
  $('#later').onclick = () => { closeModal(); float(640, 300, '⏳ Event menunggu di 🏛️ Cabang & HQ', '#e65100'); };
  $$('[data-ev]').forEach(b => b.onclick = () => { const c = e.ch[+b.dataset.ev]; if (c.cost) { if (S.cash < c.cost) return SFX.err(); S.cash -= c.cost; plAdd('exp', 'Denda & event', c.cost); } if (c.dia) { const dd = diaDisc(c.dia); if (S.diamonds < dd) return SFX.err(); S.diamonds -= dd; S.stats.diaSpent += dd; cloudSave(true); }
    const res = c.fn(); H.evt.pending = null; H.evt.log.unshift({ day: S.day, icon: e.icon, title: e.title, pick: c.label, res }); H.evt.log = H.evt.log.slice(0, 8); SFX.ok(); save();
    modal(`<h2>${e.icon} ${e.title}</h2><div class="card"><b>Kamu memilih:</b> ${c.label}<br>${res}</div><div class="row end"><button class="btn" id="x">Lanjut</button></div>`); bindClose(); });
}
// ---------- TENDER ----------
function tenderOffer() {
  const H = HQ(), pool = D.products.filter(p => ['obat', 'vitamin', 'perawatan', 'alkes', 'minuman', 'makanan', 'bayi', 'sanitasi'].includes(p.cat) && p.sell <= 160000 && unlockedCats().includes(p.cat));
  if (pool.length < 3) return; const items = {}; shuffle(pool).slice(0, 3).forEach(p => items[p.id] = rint(10, 28));
  const val = Object.entries(items).reduce((a, [id, n]) => a + prodById[id].sell * n, 0), t = { id: 't' + S.day + rint(10, 99), client: pick(D.tenderClients), items, due: S.day + D.tenderRules.daysLimit, reward: Math.round(val * D.tenderRules.markup / 10000) * 10000 };
  modal(`<h2>📦 Tender Baru!</h2><div class="card"><b>${esc(t.client)}</b> membuka tender pengadaan:<ul>${Object.entries(items).map(([id, n]) => `<li>${prodById[id].name} × <b>${n}</b></li>`).join('')}</ul>Tenggat: <b>hari ${t.due}</b> (${D.tenderRules.daysLimit} hari) · Hadiah <b class="price">${rp(t.reward)}</b> (×${D.tenderRules.markup} harga jual) + reputasi +${D.tenderRules.repWin}. Gagal = reputasi −${D.tenderRules.repFail}.</div>
    <div class="row end"><button class="btn sec" id="no">Tolak</button><button class="btn sec" id="later">⏳ Nanti</button><button class="btn gold" id="yes">Ambil tender</button></div>`);
  $('#yes').onclick = () => { H.tenders.push(t); SFX.ok(); save(); closeModal(); }; $('#no').onclick = closeModal; $('#later').onclick = () => { H.tOffer = t; save(); closeModal(); float(640, 300, '⏳ Tawaran tender disimpan di 🏛️ HQ → Event (berlaku sampai tutup toko)', '#e65100'); };
}
function tenderCan(t) { return Object.entries(t.items).every(([id, n]) => qty(id) - expiredQty(id) >= n); }

// ---------- NET WORTH ----------
function netWorth() {
  const H = HQ(), parts = {};
  parts.Kas = S.cash; parts.Investasi = Math.round(invValue());
  parts['Bisnis sampingan'] = D.biz.reduce((a, d) => { const lv = bizLv(d.id); return a + (lv ? Math.round((d.cost || d.dia * D.diamond.exchangeValue) * (1 + 0.5 * (lv - 1)) * D.bizSellBack) : 0); }, 0);
  parts.Gedung = Object.values(H.assets).reduce((a, x) => a + x.v, 0);
  parts['Gaya hidup'] = Math.round(H.life.reduce((a, id) => { const x = D.lifestyle.find(l => l.id === id); return a + (x.price || x.dia * D.diamond.exchangeValue) * D.lifeValue; }, 0));
  parts['Aset mewah'] = Math.round((H.lux || []).reduce((a, id) => { const x = D.luxury.find(l => l.id === id); return a + (x ? x.cash * D.luxValue : 0); }, 0));
  parts.Cabang = Math.round(Object.entries(H.br).reduce((a, [id, b]) => a + b.invested * 0.6, 0));
  if (H.ipo && H.ipo.listed) { parts['Saham milikmu (pasar)'] = Math.round(H.ipo.own * H.ipo.px * D.ipo.shares); delete parts.Cabang; }
  const stockOf = st => D.products.reduce((a, p) => a + ((st[p.id] || []).reduce((s, b) => s + b.q, 0)) * p.buy, 0);
  parts.Stok = Math.round(stockOf(S.stock) + Object.values(H.stores).reduce((a, s) => a + stockOf(s.stock), 0));
  parts['Pinjaman'] = -Object.values(H.loans).reduce((a, v) => a + v, 0);
  return { total: Object.values(parts).reduce((a, v) => a + v, 0), parts };
}
const prestige = () => HQ().life.reduce((a, id) => a + D.lifestyle.find(l => l.id === id).pres, 0) + (HQ().lux || []).reduce((a, id) => a + (D.luxury.find(x => x.id === id) || { pres: 0 }).pres, 0);
const prestigeTitle = () => { const p = prestige(); return D.prestigeTitles.filter(t => p >= t[0]).pop()[1]; };

// ---------- UI: KANTOR PUSAT ----------
let hqTab = 'ringkas', hqSel = null, hqDue = false;
const spark = (arr, w = 120, h = 36) => { const mn = Math.min(...arr), mx = Math.max(...arr), sp = (mx - mn) || 1; const pts = arr.map((v, i) => `${(i / (arr.length - 1 || 1) * w).toFixed(1)},${(h - 2 - (v - mn) / sp * (h - 4)).toFixed(1)}`).join(' '); return `<svg width="${w}" height="${h}" class="spark"><polyline fill="none" stroke="${arr[arr.length - 1] >= arr[0] ? '#2e7d32' : '#c62828'}" stroke-width="2" points="${pts}"/></svg>`; };
const pct = v => (v >= 0 ? '+' : '−') + Math.abs(v * 100).toFixed(1) + '%';
const sgn = n => (n >= 0 ? '' : '−') + rpShort(Math.abs(n));
function plTable(pl, title) {
  if (!pl) return `<div class="muted">${title}: belum ada data.</div>`;
  const rev = Object.entries(pl.rev), exp = Object.entries(pl.exp), R = rev.reduce((a, [, v]) => a + v, 0), E = exp.reduce((a, [, v]) => a + v, 0);
  return `<table class="rep small"><tr><th colspan="2">${title}</th></tr>${rev.map(([k, v]) => `<tr><td>＋ ${k}</td><td>${rp(v)}</td></tr>`).join('')}${exp.map(([k, v]) => `<tr><td class="muted">－ ${k}</td><td>${rp(-v)}</td></tr>`).join('')}<tr><td><b>Laba bersih</b></td><td style="color:${R - E >= 0 ? '#0b7a5a' : '#d84343'}"><b>${rp(R - E)}</b></td></tr></table>`;
}
function hqMap() {
  const H = HQ(), land = 'M70 118 Q120 78 230 86 Q330 70 420 92 Q520 96 600 118 L640 142 Q560 150 470 142 Q380 160 280 148 Q170 156 90 144 Z';
  const pins = D.locations.map(l => { const b = H.br[l.id], st = b ? 'own' : l.premium ? 'prem' : S.level >= locMinLevel(l) ? 'avail' : 'lock', col = { own: '#0b7a5a', prem: '#7b1fa2', avail: '#f5b301', lock: '#9e9e9e' }[st];
    return `<g class="pin" data-bp="${l.id}" style="cursor:pointer"><circle cx="${l.x}" cy="${l.y}" r="${l.id === H.cur ? 15 : 12}" fill="${col}" stroke="#fff" stroke-width="3"/><text x="${l.x}" y="${l.y + 5}" text-anchor="middle" font-size="13">${l.icon}</text><text x="${l.x}" y="${l.y + 28}" text-anchor="middle" font-size="11" font-weight="800" fill="#37474f">${l.short}${l.id === H.cur ? ' ◀ kamu' : ''}</text></g>`; }).join('');
  return `<svg viewBox="0 0 700 180" class="brmap"><rect width="700" height="180" rx="14" fill="#e3f2fd"/><path d="${land}" fill="#c8e6c9" stroke="#81c784" stroke-width="3"/><path d="M548 120 Q575 108 612 118 Q624 130 600 138 Q568 142 548 130 Z" fill="#c8e6c9" stroke="#81c784" stroke-width="3"/>${pins}</svg>
    <div class="muted" style="font-size:12px">● hijau = sudah dibuka · kuning = bisa dibuka · ungu = lokasi PREMIUM 💎 · abu = terkunci level.</div>`;
}
function hqBranchCards(pays) {
  const H = HQ();
  return D.locations.map(l => {
    const b = H.br[l.id], sel = hqSel === l.id, lvReq = locMinLevel(l);
    const traits = `🏠 sewa ${rp(l.rent)}/hr · 🚶 pejalan ${l.foot} · 🛒 belanja ${rpShort(l.basket)} · ${l.mix.rx > 0.02 ? '📄 resep ↑ ' : l.mix.rx < -0.02 ? '📄 resep ↓ ' : ''}${l.mix.sw > 0.02 ? '💬 keluhan ↑ ' : ''}<br><span class="muted">Permintaan: ${l.demand.length ? l.demand.map(c => (catById[c] || { name: c }).name.replace(' 💎', '')).join(', ') : 'campuran'}</span>`;
    let status = '';
    if (b) {
      const st = b.st, sim = l.id !== H.cur ? storeSim(l.id) : null, mg = b.mgr && D.managers.find(m => m.id === b.mgr.tier);
      status = `<div>Omset hari ini <b>${rpShort(storeOmset(l.id).today)}</b> · bulan ini <b>${rpShort(storeOmset(l.id).month)}</b> · total ${rpShort(st.tO)}<br>Laba hari ini <b style="color:${st.dP >= 0 ? '#0b7a5a' : '#d84343'}">${sgn(st.dP)}</b> · bulan ini <b style="color:${st.mP >= 0 ? '#0b7a5a' : '#d84343'}">${sgn(st.mP)}</b> · total ${sgn(st.tP)}</div>
        <div class="muted">👤 ${mg ? esc(b.mgr.name) + ' (' + mg.name.replace('Apoteker Manajer ', '') + ')' : l.id === H.cur ? 'kamu yang jaga (tanpa manajer — pasang manajer agar tetap untung saat ditinggal)' : '<b style="color:#d84343">Tanpa manajer (performa 50%)</b>'}${b.own ? ' · 🏢 gedung milik sendiri' : ''}${sim ? ` · perkiraan pasif ±${sgn(sim.profit)}/hari` : ' · <b>sedang kamu mainkan</b>'}</div>
        <div class="row" style="margin-top:6px"><button class="btn small ${sel ? '' : 'sec'}" data-a="sel" data-v="${l.id}">⚙️ Kelola</button>${l.id === H.cur ? '<span class="ptag ok">📍 SEDANG DIMAINKAN</span>' : `<button class="btn small gold" data-a="play" data-v="${l.id}">🎮 Main di sini</button><span class="muted" style="font-size:12px">(otomatis bila ditinggal)</span>`}</div>`;
    } else if (S.level < lvReq) status = `<span class="muted">🔒 Buka di Level ${lvReq}${hasPass() ? '' : ' (Paket Pionir 400💎: −4 level)'}</span>`;
        else { const c = locCost(l); if (l.dia) { pays['open_' + l.id] = { dia: c, ok: () => openBranchNow(l.id, true) }; status = `<span class="ptag">💎 PREMIUM</span> ${diaBtn('open_' + l.id, c)}`; } else { pays['open_' + l.id] = { cost: c, ok: () => openBranchNow(l.id, false) }; status = payBtns('open_' + l.id, c); } }
    return `<div class="card brc ${l.premium ? 'prem' : ''} ${sel ? 'sel' : ''}"><div class="row between"><b>${l.icon} ${b ? esc(storeName(l.id)) : l.name}</b>${l.premium ? '<span class="ptag">💎 PREMIUM</span>' : ''}</div><div class="muted" style="font-size:13px">${l.desc}</div><div style="font-size:13px;margin:4px 0">${traits}</div>${status}${b ? goalLine(l.id) : ''}${extraBranches(l, pays)}</div>`;
  }).join('');
}
function hqBranchDetail(pays) {
  const H = HQ(), id = hqSel, l = id && locById(id), b = l && H.br[id]; if (!b) return '';
  const ups = D.brUpgrades.map(u => { const lv = b.up[u.id], c = lv < D.brMaxLv ? upCost(u.id, lv) : 0; if (c) pays['up_' + u.id] = { cost: c, ok: () => { b.up[u.id]++; b.invested += cashCost(c); } };
    return `<div class="card row"><span style="font-size:28px">${u.icon}</span><div style="flex:1"><b>${u.name}</b> <span class="muted">Lv ${lv}/${D.brMaxLv}</span><br><span class="muted" style="font-size:13px">${u.desc}</span></div>${c ? payBtns('up_' + u.id, c) : '<span class="price">✅ Maks</span>'}</div>`; }).join('');
  const mg = b.mgr, opts = D.managers.map(m => { const cur = mg && mg.tier === m.id; pays['mg_' + m.id] = m.dia ? { dia: m.dia, ok: () => { b.mgr = { tier: m.id, name: uniqueName(baseId(id), 'Apt.') }; } } : { cost: m.hire, ok: () => { b.mgr = { tier: m.id, name: uniqueName(baseId(id), 'Apt.') }; } };
    return `<div class="card row ${m.dia ? 'prem' : ''}"><div style="flex:1"><b>${m.name}</b> ${m.dia ? '<span class="ptag">💎 EKSKLUSIF</span>' : ''} ${cur ? '<span class="ptag ok">BERTUGAS</span>' : ''}<br><span class="muted" style="font-size:13px">Performa ×${m.skill} · ${m.salary ? 'gaji ' + rp(m.salary) + '/hari' : 'tanpa gaji'} · ${m.desc}</span></div>${cur ? '' : m.dia ? diaBtn('mg_' + m.id, m.dia) : payBtns('mg_' + m.id, m.hire)}</div>`; }).join('');
  let bld = ''; if (id !== 'pusat' || true) { const pr = buildingPrice(l); pays['own_' + id] = { cost: pr, ok: () => { H.assets[id] = { v: pr }; b.own = true; b.invested += cashCost(pr); } };
    bld = b.own ? `<div class="card row"><div style="flex:1">🏢 <b>Gedung milik sendiri</b> — tidak bayar sewa ${rp(l.rent)}/hari. Nilai ${rp(H.assets[id] ? H.assets[id].v : 0)}.</div><button class="btn sec small" data-a="sellBld" data-v="${id}">Jual gedung (${Math.round(D.branchRules.sellBuilding * 100)}%)</button></div>`
      : `<div class="card row"><div style="flex:1">🏢 <b>Beli gedung</b> — berhenti bayar sewa ${rp(l.rent)}/hari; gedung naik nilai tiap hari & masuk kekayaan.</div>${payBtns('own_' + id, pr)}</div>`; }
  const sim = id !== H.cur ? storeSim(id) : null;
  return `<div class="card prem"><h3 style="margin:0 0 6px">⚙️ Kelola ${l.icon} ${l.name}</h3>${sim ? `<div class="muted">Simulasi 1 hari (otomatis): ±${sim.cust} pelanggan · omset ${rpShort(sim.rev)} · sewa ${rpShort(sim.rent)} · gaji ${rpShort(sim.sal)} → <b>laba ±${sgn(sim.profit)}</b></div>` : ''}
    ${id !== 'pusat' ? `<div class="row"><input id="rnm" maxlength="28" placeholder="${esc(storeName(id))}" style="flex:1"><button class="btn sec small" data-a="rename" data-v="${id}">✏️ Ganti nama</button></div>` : ''}${crewCards(id)}<h4 style="margin:8px 0 2px">Upgrade cabang</h4>${ups}<h4 style="margin:8px 0 2px">Manajer</h4>${opts}${bld}</div>`;
}
function openHQ(tab = 'ringkas', sel = null) {
  { const tk = ({ invest: 'keuangan', uang: 'keuangan', bisnis: 'usaha', program: 'usaha' })[tab] || tab; if (LV56['hq_' + tk] && !unlocked56('hq_' + tk)) tab = 'ringkas'; }
  const H = HQ(); hqTab = tab; if (sel !== undefined && sel !== null) hqSel = sel; else if (tab !== 'cabang') hqSel = null;
  const pays = {}; let body = '';
  if (H.cer) { const cid = H.cer; H.cer = null; save(); return ceremony(cid); }
  const tabs = [['ringkas', '📊 Ringkasan'], ['cabang', '🗺️ Cabang'], ['keuangan', '💰 Keuangan'], ['usaha', '🏭 Usaha & Program'], ['event', '🎪 Event & Tender'], ['ipo', '📈 IPO & Saham']].filter(([k]) => unlocked56('hq_' + k));
  const TABMAP = { invest: 'keuangan', uang: 'keuangan', bisnis: 'usaha', program: 'usaha' }, tabHi = TABMAP[tab] || tab;
  const subs = tab === 'keuangan' ? ['invest', 'uang'] : tab === 'usaha' ? ['bisnis', 'program'] : [tab];
  const TABINFO = { ipo: 'Bawa perusahaan apotekmu IPO di bursa fiktif setelah mencapai target. Harga saham harian mengikuti kinerja.', ringkas: 'Kekayaan bersih (aset) & omset per toko — dua angka terpisah.', cabang: 'Buka cabang tanpa batas (biaya kas makin naik), pasang manajer, upgrade. Pindah toko kapan saja.', keuangan: 'Investasi uang menganggur, pinjaman & aset.', usaha: 'Bisnis sampingan, marketing, CSR, pelatihan & R&D.', event: 'Event acak, tender & tujuan mingguan.' };
  body += `<div class="muted" style="font-size:13px;margin:-4px 0 6px">${TABINFO[tabHi] || ''}</div>`;
  const nw = netWorth(), rep = pays;
  for (const tb of subs) {
  if (subs.length > 1) body += `<h3 style="margin:10px 0 4px">${{ invest: '📈 Investasi', uang: '🏦 Pinjaman & Aset', bisnis: '🏭 Bisnis sampingan', program: '📣 Program' }[tb]}</h3>`;
  if (tb === 'ringkas') {
    const parts = Object.entries(nw.parts).filter(([, v]) => v);
    body += `<div class="row top" style="gap:14px"><div class="card center" style="flex:1"><div class="muted">Kekayaan bersih pemilik</div><div style="font-size:34px;font-weight:900;color:#0b7a5a">${rp(nw.total)}</div><span class="ptag">${prestigeTitle()}</span> <span class="muted">· prestise ${prestige()}</span>
        <div class="muted" style="font-size:12px;text-align:left;margin-top:6px">${parts.map(([k, v]) => `${k}: <b>${sgn(v)}</b>`).join(' · ')}</div></div>
      <div class="card" style="flex:1"><b>🧑‍🤝‍🧑 Moral karyawan</b> ${H.morale}/100<div class="hbar wide"><div style="width:${H.morale}%"></div></div><span class="muted" style="font-size:12px">Memengaruhi kesabaran pelanggan & performa cabang (moral turun 3/hari).</span>
        <div style="margin-top:6px"><b>📣 Efek aktif</b>: ${[...H.fx.traffic.map(f => `🚶${pct(f.v)} ${f.left}h`), ...H.fx.patience.map(f => `😌${pct(f.v)} ${f.left}h`), ...H.fx.cost.map(f => `💸${pct(f.v)} ${f.left}h`), ...H.fx.slow.map(f => `🐌 ${f.left}h`)].join(' · ') || '<span class="muted">tidak ada</span>'}</div></div></div>
      ${omsetTable()}
      <div class="row top" style="gap:14px">${plTable(H.pl.cur, `📒 Laba-rugi bulan game ke-${H.pl.m} (30 hari)`)}${plTable(H.pl.prev, '📒 Bulan sebelumnya')}</div>
      <p class="muted" style="font-size:13px">💡 Ide: cabang & bisnis menghasilkan kas pasif tiap hari; investasi menumbuhkan uang menganggur (dengan risiko); program marketing/CSR/R&D memperkuat toko. Lokasi, slot & fitur eksklusif <b>💎</b> jauh lebih hemat daripada kas.</p>`;
  } else if (tb === 'ipo') {
    body += ipoHTML();
  } else if (tb === 'cabang') {
    body += `${hqMap()}<div class="row"><span class="pill dark" style="margin-left:0">🏬 ${branchesOpen().length} cabang dibuka · tanpa batas</span><span class="muted" style="font-size:13px">Tiap cabang baru (kas) makin mahal ±${Math.round(D.branchRules.costStep * 100)}%. Lokasi sama bisa dibuka lagi (cabang #2, #3…). Lokasi PREMIUM tetap 💎.</span></div>
      ${hqSel ? hqBranchDetail(pays) : ''}<div class="grid">${hqBranchCards(pays)}</div>
      <div class="muted" style="font-size:13px">Cabang yang tidak kamu mainkan berjalan <b>otomatis</b> tiap hari game (dan ±1 hari per 10 menit saat offline, maks 6). Pindah toko <b>kapan saja</b> lewat tombol 📍 di kiri atas — tanpa jeda; stok, rak, interior & kru tiap cabang terpisah.</div>`;
  } else if (tb === 'invest') {
    const cap = i => (i.id === 'depo' ? D.investRules.depoCap : D.investRules.capBase + D.investRules.capPerLevel * S.level);
    body += `<div class="demo">⚠️ Pasar FIKTIF & hanya permainan — bukan saran investasi. Harga berubah tiap hari game. Biaya jual/beli ${D.investRules.fee * 100}%. Batas per instrumen mengikuti levelmu.</div><div class="grid">${D.invest.map(i => {
      const px = H.inv.px[i.id], hist = H.inv.hist[i.id], chg = hist.length > 1 ? px / hist[hist.length - 2] - 1 : 0, pos = H.inv.pos[i.id] || { u: 0, cost: 0 }, val = pos.u * px, gain = val - pos.cost;
      return `<div class="card"><div class="row between"><b>${i.icon} ${i.name}</b><span class="ptag ${i.riskN <= 2 ? 'ok' : ''}">${i.risk}</span></div><div class="muted" style="font-size:13px">${i.desc}</div>
        <div class="row between"><div>Harga <b>${rp(px)}</b> <span style="color:${chg >= 0 ? '#2e7d32' : '#c62828'}">${pct(chg)}</span></div>${spark(hist)}</div>
        <div style="font-size:13px">Punya: <b>${rpShort(val)}</b>${pos.u ? ` · modal ${rpShort(pos.cost)} · <b style="color:${gain >= 0 ? '#2e7d32' : '#c62828'}">${gain >= 0 ? 'untung' : 'rugi'} ${rpShort(Math.abs(gain))}</b>` : ''} <span class="muted">(batas ${rpShort(cap(i))})</span></div>
        <div class="row"><button class="btn small" data-a="invBuy" data-v="${i.id}|1000000" ${S.cash < 1000000 ? 'disabled' : ''}>Beli 1jt</button><button class="btn small" data-a="invBuy" data-v="${i.id}|5000000" ${S.cash < 5000000 ? 'disabled' : ''}>5jt</button><button class="btn small" data-a="invBuy" data-v="${i.id}|20000000" ${S.cash < 20000000 ? 'disabled' : ''}>20jt</button>
        <button class="btn small sec" data-a="invSell" data-v="${i.id}|0.5" ${pos.u ? '' : 'disabled'}>Jual ½</button><button class="btn small sec" data-a="invSell" data-v="${i.id}|1" ${pos.u ? '' : 'disabled'}>Jual semua</button></div></div>`; }).join('')}</div>`;
  } else if (tb === 'bisnis') {
    body += `<p class="muted">Bisnis sampingan menghasilkan kas pasif tiap hari (acak ±25%), tapi punya biaya operasional & risiko insiden. Naikkan level untuk pendapatan lebih besar.</p><div class="grid">${D.biz.map(d => {
      const lv = bizLv(d.id), locked = S.level < d.minLevel, price = d.cost || 0, upc = d.cost ? Math.round(d.cost * D.bizUpMult * (lv) / 100000) * 100000 : 0;
      const next = lv < 3 ? (lv ? (d.cost ? upc : d.dia * 2) : (d.cost || d.dia)) : 0, key = lv ? 'bu_' + d.id : 'bb_' + d.id;
      if (next) pays[key] = d.cost ? { cost: next, ok: () => { H.biz[d.id] = lv + 1; } } : { dia: lv ? Math.round(d.dia * 0.8) : d.dia, ok: () => { H.biz[d.id] = lv + 1; } };
      const est = lv ? d.inc * D.bizMult[lv - 1] * (d.rep ? 0.7 + S.rep / 100 * 0.6 : 1) - d.upkeep * (1 + 0.3 * (lv - 1)) : d.inc * 1 - d.upkeep;
      return `<div class="card ${d.exclusive ? 'prem' : ''}"><div class="row between"><b>${d.icon} ${d.name}</b>${d.exclusive ? '<span class="ptag">💎 EKSKLUSIF</span>' : ''}${lv ? `<span class="ptag ok">Lv ${lv}/3</span>` : ''}</div><div class="muted" style="font-size:13px">${d.desc}</div>
        <div style="font-size:13px">${d.inc ? `Pendapatan ±${rpShort(d.inc * D.bizMult[Math.max(0, lv - 1)])}/hr · ` : ''}biaya ${rpShort(d.upkeep)}/hr${d.risk ? ` · risiko insiden ${Math.round(d.risk * 100)}%/hr` : ''}${d.inc && !lv ? ` → bersih ±${rpShort(est)}/hr` : ''}${lv && d.inc ? ` → bersih ±${rpShort(est)}/hr` : ''}</div>
        <div class="row">${locked ? `<span class="muted">🔒 Level ${d.minLevel}</span>` : next ? (d.cost ? payBtns(key, next, lv ? '⬆️ ' : 'Beli ') : diaBtn(key, lv ? Math.round(d.dia * 0.8) : d.dia)) : '<span class="price">✅ Level maksimal</span>'}${lv ? `<button class="btn sec small" data-a="bizSell" data-v="${d.id}">Jual (${Math.round(D.bizSellBack * 100)}%)</button>` : ''}</div></div>`; }).join('')}</div>`;
  } else if (tb === 'program') {
    const lab = bizLv('lab') > 0, cur = H.rnd.cur;
    body += `<h3>📣 Marketing</h3><div class="grid">${D.marketing.map(m => { const on = H.fx.traffic.find(f => f.tag === 'mkt_' + m.id); return `<div class="card row"><span style="font-size:30px">${m.icon}</span><div style="flex:1"><b>${m.name}</b> ${on ? `<span class="ptag ok">aktif ${on.left} hari</span>` : ''}<br><span class="muted" style="font-size:13px">${m.desc}</span></div><button class="btn small" data-a="mkt" data-v="${m.id}" ${S.cash < m.cost ? 'disabled' : ''}>${rpShort(m.cost)}</button></div>`; }).join('')}</div><div class="muted" style="font-size:12px">Total bonus marketing dibatasi +${D.marketingCap * 100}%.</div>
      <h3>🤲 CSR — reputasi & citra</h3><div class="grid">${D.csr.map(c => { const left = (H.csrAt[c.id] || -99) + c.cd - S.day; return `<div class="card row"><span style="font-size:30px">${c.icon}</span><div style="flex:1"><b>${c.name}</b><br><span class="muted" style="font-size:13px">Reputasi +${c.rep} · +${c.xp} XP · jeda ${c.cd} hari</span></div><button class="btn small" data-a="csr" data-v="${c.id}" ${S.cash < c.cost || left > 0 ? 'disabled' : ''}>${left > 0 ? left + ' hr lagi' : rpShort(c.cost)}</button></div>`; }).join('')}</div>
      <h3>🧑‍🤝‍🧑 Karyawan (moral ${H.morale}/100 · pelatihan ${H.train}/5)</h3><div class="grid">${D.staffProg.map(c => `<div class="card row"><span style="font-size:30px">${c.icon}</span><div style="flex:1"><b>${c.name}</b><br><span class="muted" style="font-size:13px">${c.desc}</span></div><button class="btn small" data-a="staff" data-v="${c.id}" ${S.cash < c.cost || (c.train && H.train >= 5) ? 'disabled' : ''}>${rpShort(c.cost)}</button></div>`).join('')}</div>
      <h3>🔬 R&D — produk eksklusif ${lab ? '<span class="ptag ok">Lab: riset −35% waktu</span>' : ''}</h3>${cur ? `<div class="card prem"><b>Sedang riset: ${D.rnd.find(r => r.id === cur.id).name}</b> — sisa ${cur.left} hari <button class="btn gold small" data-a="rndFast" data-v="1" ${S.diamonds < diaDisc(D.rndFast.dia * cur.left) ? 'disabled' : ''}>⚡ Riset kilat 💎 ${diaDisc(D.rndFast.dia * cur.left)}</button></div>` : ''}<div class="grid">${D.rnd.map(r => { const done = H.rnd.done.includes(r.id), days = Math.max(1, Math.round(r.days * (lab ? 1 - D.rndFast.labCut : 1))), need = r.lab && !lab;
      return `<div class="card ${done ? 'got' : ''}"><b>${r.name}</b> ${done ? '<span class="ptag ok">SELESAI</span>' : ''}<br><span class="muted" style="font-size:13px">Membuka: ${r.products.map(id => D.rndProducts.find(p => p.id === id).name).join(', ')} · ${days} hari${r.lab ? ' · butuh Laboratorium' : ''}</span>
        ${done ? '' : `<div class="row"><button class="btn small" data-a="rnd" data-v="${r.id}" ${S.cash < r.cost || cur || need ? 'disabled' : ''}>${need ? '🔒 Butuh Lab' : rpShort(r.cost)}</button></div>`}</div>`; }).join('')}</div>
      <div class="muted" style="font-size:13px">Produk Inovasi: pasang kategorinya di rak lewat Upgrade → Atur Rak. Margin ±45% (lebih tinggi dari produk biasa).</div>`;
  } else if (tb === 'uang') {
    const nwv = nw.total;
    body += `<h3>🏦 Pinjaman — ekspansi lebih cepat, ada bunganya</h3><div class="grid">${D.loans.map(L => { const pr = H.loans[L.id] || 0, room = Math.max(0, L.max - pr), locked = S.level < L.minLevel, rate = L.rate * (vipOn() ? 1 - D.loanRules.primeDiscount : 1);
      return `<div class="card"><b>${L.icon} ${L.name}</b><br><span class="muted" style="font-size:13px">${L.desc}${vipOn() ? ' (Prime: −25% bunga)' : ''}</span><div style="font-size:13px">Pinjaman: <b>${rp(pr)}</b> · bunga/hari ${rp(Math.round(pr * rate))} · plafon sisa ${rpShort(room)}</div>
        <div class="row">${locked ? `<span class="muted">🔒 Level ${L.minLevel}</span>` : `<button class="btn small" data-a="loan" data-v="${L.id}|10000000" ${room < 10000000 ? 'disabled' : ''}>Pinjam 10jt</button><button class="btn small" data-a="loan" data-v="${L.id}|${room}" ${room < 1000000 ? 'disabled' : ''}>Maks (${rpShort(room)})</button>`}<button class="btn sec small" data-a="repay" data-v="${L.id}|10000000" ${pr && S.cash >= Math.min(pr, 10000000) ? '' : 'disabled'}>Bayar 10jt</button><button class="btn sec small" data-a="repay" data-v="${L.id}|${pr}" ${pr && S.cash >= pr ? '' : 'disabled'}>Lunasi</button></div></div>`; }).join('')}</div>
      <div class="muted" style="font-size:13px">⚠️ Kas negatif ${D.loanRules.negDaysLimit} hari berturut-turut → penagih utang datang (reputasi −${D.loanRules.penaltyRep}). Bunga dipotong otomatis tiap hari.</div>
      <h3>🏢 Aset — gedung</h3><div class="grid">${Object.keys(H.br).map(id => { const l = locById(id), b = H.br[id], pr = buildingPrice(l); pays['asset_' + id] = { cost: pr, ok: () => { H.assets[id] = { v: pr }; b.own = true; b.invested += cashCost(pr); } };
      return `<div class="card row"><div style="flex:1"><b>${l.icon} Gedung ${l.name}</b><br><span class="muted" style="font-size:13px">${b.own ? `Milik sendiri · nilai ${rp(H.assets[id].v)} (+${D.assetRules.appreciation * 100}%/hari)` : `Sewa ${rp(l.rent)}/hari → harga beli ${rp(pr)}`}</span></div>${b.own ? `<button class="btn sec small" data-a="sellBld" data-v="${id}">Jual</button>` : payBtns('asset_' + id, pr)}</div>`; }).join('')}</div>
      <h3>👑 Gaya hidup & koleksi — prestise <span class="ptag">${prestigeTitle()} · ${prestige()}</span></h3><div class="muted" style="font-size:13px">Barang gaya hidup menaikkan prestise tapi menyusut: hanya dihitung ${D.lifeValue * 100}% di kekayaan bersih.</div><div class="grid">${D.lifestyle.map(x => { const own = H.life.includes(x.id); if (!own) pays['life_' + x.id] = x.dia ? { dia: x.dia, ok: () => { H.life.push(x.id); } } : { cost: x.price, ok: () => { H.life.push(x.id); } };
      return `<div class="card row ${x.dia ? 'prem' : ''}"><span style="font-size:32px">${x.icon}</span><div style="flex:1"><b>${x.name}</b> ${x.dia ? '<span class="ptag">💎 EKSKLUSIF</span>' : ''}<br><span class="muted" style="font-size:13px">Prestise +${x.pres}</span></div>${own ? '<span class="price">✅ Dimiliki</span>' : x.dia ? diaBtn('life_' + x.id, x.dia) : payBtns('life_' + x.id, x.price)}</div>`; }).join('')}</div>`;
  } else {
    const pend = H.evt.pending;
    body += `${pend ? `<div class="demo">📣 Ada event menunggu keputusan! <button class="btn small gold" data-a="showEvt" data-v="1">Putuskan</button></div>` : ''}${H.tOffer ? `<div class="demo">📦 Tawaran tender <b>${esc(H.tOffer.client)}</b>: ${Object.entries(H.tOffer.items).map(([id, n]) => `${prodById[id].name} ×${n}`).join(', ')} · hadiah ${rp(H.tOffer.reward)} · tenggat hari ${H.tOffer.due} <button class="btn small gold" data-a="tAcc">Ambil</button><button class="btn small sec" data-a="tDec">Tolak</button></div>` : ''}
      <h3>🎯 Tujuan mingguan (minggu ${H.weekly.wk})</h3><div class="grid">${H.weekly.goals.map(g => { const p = Math.min(g.n, weeklyProg(g)); return `<div class="card ${g.done ? 'got' : ''}"><b>${g.done ? '✅' : '⬜'} ${g.text}</b><div class="hbar wide"><div style="width:${p / g.n * 100}%"></div></div><span class="muted" style="font-size:13px">${key52(g, p)} · hadiah ${rpShort(g.reward.cash || 0)}${g.reward.rep ? ' + rep' : ''}</span></div>`; }).join('') || '<span class="muted">Mulai hari baru untuk mendapat tujuan.</span>'}</div>
      <h3>📦 Tender & pesanan massal</h3>${H.tenders.length ? `<div class="grid">${H.tenders.map(t => { const can = tenderCan(t); return `<div class="card"><b>${esc(t.client)}</b> <span class="muted">· tenggat hari ${t.due}</span><ul style="margin:4px 0">${Object.entries(t.items).map(([id, n]) => `<li>${prodById[id].name} × ${n} <span class="muted">(stok ${Math.max(0, qty(id) - expiredQty(id))})</span></li>`).join('')}</ul><div class="row between"><b class="price">${rp(t.reward)}</b><button class="btn small gold" data-a="tender" data-v="${t.id}" ${can ? '' : 'disabled'}>${can ? '🚚 Kirim dari stok toko ini' : 'Stok kurang'}</button></div></div>`; }).join('')}</div>` : '<div class="muted">Belum ada tender aktif. Tender baru datang tiap ±4–8 hari.</div>'}
      <h3>🗞️ Kejadian terakhir</h3>${H.evt.log.length ? H.evt.log.map(l => `<div class="card small">${l.icon} <b>Hari ${l.day}: ${l.title}</b> — ${esc(l.pick)}<br><span class="muted">${l.res}</span></div>`).join('') : '<div class="muted">Belum ada kejadian.</div>'}`;
  }
  }
  modal(`<h2>🏛️ Cabang & HQ <span class="muted" style="font-size:14px">· ${curLoc().icon} ${esc(storeName())} · 💰 ${rp(S.cash)} · 💎 ${S.diamonds.toLocaleString('id-ID')}</span></h2><div class="tabs wrap">${tabs.map(([k, l]) => `<button class="btn small ${tabHi === k ? '' : 'sec'}" data-hq="${k}">${l}${k === 'event' && (H.evt.pending || H.tenders.length || H.tOffer) ? ' •' : ''}</button>`).join('')}</div>${body}<div class="row end">${closeBtn()}</div>`, true);
  $$('[data-hq]').forEach(b => b.onclick = () => openHQ(b.dataset.hq, null));
  $$('[data-bp]').forEach(g => g.onclick = () => { hqSel = H.br[g.dataset.bp] ? g.dataset.bp : null; openHQ('cabang', hqSel); });
  Object.values(pays).forEach(h => h.after = () => openHQ(hqTab, hqSel)); bindPay(pays);
  $$('[data-a]').forEach(b => b.onclick = () => { const r = HQACT[b.dataset.a](...(b.dataset.v || '').split('|')); if (r === 'noreload') return; save(); if (S.hq) openHQ(hqTab, hqSel); });
  bindClose();
}
const key52 = (g, p) => g.key === 'omset' ? `${rpShort(p)} / ${rpShort(g.n)}` : `${p} / ${g.n}`;
const HQACT = {
  ipo: v => { ipoGo(+v); return 'noreload'; }, ipoDiv: v => { IPO().div = +v; }, ipoBuy: v => { ipoTrade('buy', +v); }, ipoSell: v => { ipoTrade('sell', +v); },
  sel: id => { hqSel = hqSel === id ? null : id; },
  play: id => { switchStore(id); return 'noreload'; },
  sellBld: id => { const H = HQ(), a = H.assets[id]; if (!a) return; const v = Math.round(a.v * D.branchRules.sellBuilding); S.cash += v; delete H.assets[id]; H.br[id].own = false; float(640, 300, `🏢 Gedung terjual +${rp(v)}`, '#0b7a5a'); SFX.ok(); },
  invBuy: (id, amt) => { const H = HQ(), i = D.invest.find(x => x.id === id), a = +amt; if (S.cash < a) return SFX.err(); const cap = i.id === 'depo' ? D.investRules.depoCap : D.investRules.capBase + D.investRules.capPerLevel * S.level, held = (H.inv.pos[id] ? H.inv.pos[id].u * H.inv.px[id] : 0);
    if (held + a > cap) { float(640, 300, 'Melewati batas investasi (naik level untuk menaikkan)', '#e65100'); return SFX.err(); }
    S.cash -= a; const p = H.inv.pos[id] || { u: 0, cost: 0 }; p.u += a * (1 - D.investRules.fee) / H.inv.px[id]; p.cost += a; H.inv.pos[id] = p; SFX.ok(); },
  invSell: (id, frac) => { const H = HQ(), p = H.inv.pos[id]; if (!p || !p.u) return; const f = +frac, u = p.u * f, v = Math.round(u * H.inv.px[id] * (1 - D.investRules.fee)), costPart = p.cost * f; S.cash += v; plAdd(v - costPart >= 0 ? 'rev' : 'exp', 'Investasi (realisasi)', Math.abs(v - costPart)); p.u -= u; p.cost -= costPart; if (f >= 0.999 || p.u < 1e-9) delete H.inv.pos[id]; float(640, 300, `Terjual ${rp(v)} (${v - costPart >= 0 ? 'untung ' : 'rugi '}${rpShort(Math.abs(v - costPart))})`, v >= costPart ? '#0b7a5a' : '#d84343'); SFX.ok(); },
  bizSell: id => { const d = D.biz.find(x => x.id === id), lv = bizLv(id); if (!lv) return; const v = Math.round((d.cost || d.dia * D.diamond.exchangeValue) * (1 + 0.5 * (lv - 1)) * D.bizSellBack); if (!confirm(`Jual ${d.name} seharga ${rp(v)}?`)) return 'noreload'; S.cash += v; delete HQ().biz[id]; SFX.ok(); },
  mkt: id => { const m = D.marketing.find(x => x.id === id); if (S.cash < m.cost) return SFX.err(); S.cash -= m.cost; plAdd('exp', 'Marketing & CSR', m.cost); fxAdd('traffic', m.traffic, m.days, 'mkt_' + id);
    if (m.rep) changeRep(m.rep); if (m.risk && Math.random() < m.risk) { changeRep(-5); float(640, 300, '😬 Influencer terkena kontroversi! Reputasi −5', '#d84343'); } else float(640, 300, `${m.icon} ${m.name} berjalan!`, '#1565c0'); SFX.ok(); },
  csr: id => { const c = D.csr.find(x => x.id === id), H = HQ(); if (S.cash < c.cost) return SFX.err(); S.cash -= c.cost; plAdd('exp', 'Marketing & CSR', c.cost); H.csrAt[id] = S.day; changeRep(c.rep); addXP(c.xp); H.weekly.cnt.csr++; float(640, 300, `${c.icon} ${c.name}: reputasi +${c.rep}`, '#0b7a5a'); SFX.level(); },
  staff: id => { const c = D.staffProg.find(x => x.id === id), H = HQ(); if (S.cash < c.cost) return SFX.err(); S.cash -= c.cost; plAdd('exp', 'Gaji', c.cost); H.morale = Math.min(100, H.morale + c.morale); if (c.train) H.train = Math.min(5, H.train + 1); float(640, 300, `${c.icon} Moral tim naik!`, '#0b7a5a'); SFX.ok(); },
  rnd: id => { const r = D.rnd.find(x => x.id === id), H = HQ(), lab = bizLv('lab') > 0; if (S.cash < r.cost || H.rnd.cur || (r.lab && !lab)) return SFX.err(); S.cash -= r.cost; plAdd('exp', 'R&D', r.cost); H.rnd.cur = { id, left: Math.max(1, Math.round(r.days * (lab ? 1 - D.rndFast.labCut : 1))) }; float(640, 300, `🔬 Riset dimulai: ${r.name}`, '#00695c'); SFX.ok(); },
  rndFast: () => { const H = HQ(), c = H.rnd.cur; if (!c) return; const cost = diaDisc(D.rndFast.dia * c.left); if (S.diamonds < cost) return SFX.err(); S.diamonds -= cost; S.stats.diaSpent += cost; addXP(cost * D.diamond.bonusXpPerDia); c.left = 0; const r = D.rnd.find(x => x.id === c.id); H.rnd.done.push(r.id); H.rnd.cur = null; syncRnd(S); ensureAllStocks(S); float(640, 300, `⚡ Riset kilat selesai: ${r.name}`, '#7b1fa2'); SFX.level(); cloudSave(true); },
  loan: (id, amt) => { const L = D.loans.find(x => x.id === id), H = HQ(), a = Math.round(+amt); if (a <= 0 || (H.loans[id] || 0) + a > L.max) return SFX.err(); H.loans[id] = (H.loans[id] || 0) + a; S.cash += a; float(640, 300, `🏦 Pinjaman cair +${rp(a)}`, '#1565c0'); SFX.ok(); },
  repay: (id, amt) => { const H = HQ(), pr = H.loans[id] || 0, a = Math.min(pr, Math.round(+amt)); if (a <= 0 || S.cash < a) return SFX.err(); S.cash -= a; H.loans[id] = pr - a; if (H.loans[id] <= 0) delete H.loans[id]; SFX.ok(); },
  tender: tid => { const H = HQ(), t = H.tenders.find(x => x.id === tid); if (!t || !tenderCan(t)) return SFX.err(); Object.entries(t.items).forEach(([id, n]) => { removeExpired(id); take(id, n); }); S.cash += t.reward; plAdd('rev', 'Tender', t.reward); changeRep(D.tenderRules.repWin); addXP(80); H.tenders = H.tenders.filter(x => x !== t); H.weekly.cnt.tender++; H.tenderDone++; float(640, 300, `📦 Tender selesai +${rp(t.reward)}`, '#0b7a5a'); SFX.level(); },
  showEvt: () => { showEvent(); return 'noreload'; },
  tAcc: () => { const H = HQ(); if (H.tOffer) { H.tenders.push(H.tOffer); H.tOffer = null; SFX.ok(); } },
  tDec: () => { HQ().tOffer = null; },
  rename: id => { const v = ($('#rnm') || {}).value; if (!renameStore(id, v)) { float(640, 300, 'Nama 3–28 huruf/angka', '#d84343'); SFX.err(); } else SFX.ok(); },
  openNew: id => { },
  lux: id => { openLux(); return 'noreload'; }
};

// ================= v5.3: CABANG UNIK, KRU BERBEDA, INTERIOR 💎, PINDAH CABANG LANCAR, OMSET PER TOKO, HUB, HADIAH =================
const BR_TAG = { pusat: '', mall: 'Mall', rs: 'RS', bdg: 'Bandung', sby: 'Surabaya', jkt: 'Jakarta', bali: 'Bali' };
const isBranch = () => !!(S && S.hq && S.hq.cur !== 'pusat');
const locStyle = id => D.locStyle[baseId(id || (S && S.hq ? S.hq.cur : 'pusat'))] || D.locStyle.pusat;
function storeName(id) {
  const H = S.hq; id = id || (H ? H.cur : 'pusat'); const b = H && H.br[id];
  if (b && b.customName) return b.customName;
  const base = (S.apotekName || 'Apotek Sehat Mart').trim(); const l = locById(id) || { short: '' }; return id === 'pusat' ? base : `${base} ${BR_TAG[id] || (l.n ? (BR_TAG[l.base] || l.short) + ' ' + l.n : l.short)}`;
}
const storeIcon = id => (locById(id) || { icon: '🏪' }).icon;
const NAME_RE = /^[\p{L}\p{N} .,'&\-]{3,28}$/u;
function renameStore(id, nm) {
  const b = HQ().br[id]; if (!b || id === 'pusat') return false; nm = String(nm || '').trim().replace(/\s+/g, ' ');
  if (!nm) delete b.customName; else { if (!NAME_RE.test(nm)) return false; b.customName = nm; }
  staticKey = ''; brbarKey = ''; save(); return true;
}
// ---------- kru unik per cabang ----------
const HONOR = /^(Suster|Bidan|Pak|Bu|Mas|Mbak|Cak|Ning|Bang|Mpok|Kang|Teh|Ceu|Aa|Neng|Arek)\b/;
const baseName = n => String(n || '').replace(/^Apt\.\s+/i, '').trim().toLowerCase();
function usedNames(m) {
  m = m || S; const H = m.hq, set = new Set(['dina', 'rini', 'arga']), add = n => { if (n) set.add(baseName(n)); };
  (m.spg || []).forEach(s => add(s.name)); Object.values(H.stores || {}).forEach(st => (st.spg || []).forEach(s => add(s.name)));
  Object.values((m.kas || {}).st || {}).forEach(k => add(k && k.name)); Object.values(H.stores || {}).forEach(st => Object.values((st.kas || {}).st || {}).forEach(k => add(k && k.name)));
  Object.values(H.br).forEach(b => { if (b.mgr) add(b.mgr.name); Object.values(b.crew || {}).forEach(c => add(c && c.name)); });
  return set;
}
function uniqueName(locId, prefix, used) {
  used = used || usedNames(); const okP = n => !prefix || !HONOR.test(n);
  for (const pool of [D.namePool[locId] || [], D.namePool.general]) {
    const c = shuffle(pool.slice()).find(n => okP(n) && !used.has(baseName(n)));
    if (c) { used.add(baseName(c)); return (prefix ? prefix + ' ' : '') + c; }
  }
  for (let i = 2; i < 999; i++) { const c = pick(D.namePool.general) + ' ' + i; if (!used.has(baseName(c))) { used.add(baseName(c)); return (prefix ? prefix + ' ' : '') + c; } }
  return 'Kru ' + rint(100, 999);
}
function ensureCrew(id, m) {
  m = m || S; const b = m.hq.br[id]; if (!b || id === 'pusat') return; if (!b.crew || typeof b.crew !== 'object') b.crew = {}; let used = null;
  D.crewRoles.forEach(r => { const c = b.crew[r.id]; if (!c || !c.name) { used = used || usedNames(m); b.crew[r.id] = { name: uniqueName(baseId(id), r.prefix, used), seed: ((Math.random() * 1e9) | 0) || 7 }; } else if (!(c.seed > 0)) c.seed = ((Math.random() * 1e9) | 0) || 7; });
}
function dedupeCrew(m) { // migrasi: nama yang sama di beberapa toko → ganti dengan nama baru (pusat dipertahankan)
  const H = m.hq, seen = new Set(['dina', 'rini', 'arga']);
  const fix = (o, k, loc, prefix) => { const n = o && o[k]; if (!n) return; const b0 = baseName(n); if (seen.has(b0)) o[k] = uniqueName(baseId(loc), prefix, seen); else seen.add(b0); };
  ['pusat', ...Object.keys(H.br).filter(id => id !== 'pusat')].forEach(id => {
    const spg = id === H.cur ? m.spg : (H.stores[id] || {}).spg; (spg || []).forEach(s => { fix(s, 'name', id, ''); });
    const b = H.br[id]; if (!b) return; if (b.mgr) fix(b.mgr, 'name', id, 'Apt.'); if (b.crew) D.crewRoles.forEach(r => fix(b.crew[r.id], 'name', id, r.prefix));
  });
}
const crewName = (role, id) => { const H = HQ(); id = id || H.cur; if (id === 'pusat') { const d = compDef(role); return d ? d.person : ''; } ensureCrew(id); const c = H.br[id].crew[role]; return c ? c.name : ''; };
const personOf = def => isBranch() ? crewName(def.id) : def.person;
function seeded(seed, fn) { let s = (seed >>> 0) || 1; const r0 = Math.random; Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; try { return fn(); } finally { Math.random = r0; } }
const CREW_SKINS = ['#f6d5bd', '#ecbf9c', '#dca47f', '#c98a62', '#a8704c', '#865438'], CREW_HAIR = ['#1b1b1b', '#2e1d12', '#4a2f1d', '#6b4426'];
const crewCache = new Map();
function crewLook(role, id) {
  const H = HQ(); id = id || H.cur; if (id === 'pusat') return null; ensureCrew(id); const c = H.br[id].crew[role]; if (!c) return null;
  const st = locStyle(id), sk = compSkin(), key = [id, role, c.seed, sk ? sk.id : ''].join('|'); if (crewCache.has(key)) return crewCache.get(key);
  const L = seeded(c.seed, () => {
    const skin = pick(CREW_SKINS), hij = Math.random() < 0.5, hair = pick(CREW_HAIR), hijC = pick(['#ffffff', st.trim || '#e0f2f1', st.uniform || '#90a4ae', '#90a4ae', '#f8bbd0']), style = pick(['short', 'long', 'bun', 'spiky']);
    if (role === 'apoteker') { const L = P.make('apoteker'); Object.assign(L, { skin, shirt: st.uniform || L.shirt, glasses: Math.random() < 0.5 }); if (hij) L.hijab = hijC; else { delete L.hijab; L.hairStyle = style; L.hair = hair; } return L; }
    if (role === 'kasir') { const L = P.make('kasir'); Object.assign(L, { skin, shirt: st.uniform || L.shirt, cap: st.cap || st.uniform, hair, hairStyle: style }); if (hij) { L.hijab = hijC; delete L.cap; } if (st.batik) L.batik = true; return L; }
    const def = compDef(role) || {};
    return P.make('pendamping', { uniform: sk ? sk.uniform : (st.uniform || def.uniform), trim: sk ? sk.trim : (st.trim || def.trim), skin, hair: hij ? null : (style === 'spiky' ? 'short' : style), hijab: hij ? hijC : null });
  });
  crewCache.set(key, L); return L;
}
function drawCrewAt(role, fallback, x, y) {
  const L = crewLook(role) || fallback; P.draw(ctx, L, x, y, 0, false);
  if (!isBranch()) return; const nm = crewName(role); if (!nm) return; const w = Math.max(56, nm.length * 6.2 + 14);
  rr(ctx, x - w / 2, y - 98, w, 14, 7, locStyle().uniform || '#0b7a5a'); txt(ctx, nm, x, y - 91, 8.5, '#fff');
}
function compactStocks() { // v5.3: banyak cabang → gabungkan batch stok cabang pasif (batas 400 KB Firestore)
  const H = HQ(); Object.keys(H.stores).forEach(id => { if (id === H.cur) return; const st = H.stores[id].stock || {}; Object.keys(st).forEach(k => { const b = st[k]; if (Array.isArray(b) && b.length > 1) { const q = b.reduce((a, x) => a + (x.q || 0), 0); st[k] = q > 0 ? [{ q, ed: Math.min(...b.filter(x => x.q > 0).map(x => x.ed)) }] : []; } }); });
}
const crewPicCache = new Map();
function crewCards(id) { // kartu kru dengan potret (tiap cabang orang berbeda)
  if (id === 'pusat') return ''; const H = HQ(); ensureCrew(id);
  return `<div class="crew"><b>👥 Kru ${esc(storeName(id))}</b><div class="crewl">${D.crewRoles.map(r => { const c = H.br[id].crew[r.id]; if (!c) return ''; const k = id + '|' + r.id + '|' + c.seed;
    if (!crewPicCache.has(k)) { const cv = document.createElement('canvas'); cv.width = 84; cv.height = 112; const L = crewLook(r.id, id); if (L) P.draw(cv.getContext('2d'), L, 42, 108, 0, false, { size: 1.5 }); crewPicCache.set(k, cv.toDataURL()); }
    return `<div class="crewc"><img src="${crewPicCache.get(k)}" alt=""><b>${esc(c.name)}</b><small>${esc(r.label)}</small></div>`; }).join('')}</div></div>`;
}
// ---------- gaya visual per cabang ----------
const hasInt = id => (S.interior || []).includes(id);
function styleSig() { return [S.theme, S.hq ? S.hq.cur : 'pusat', (S.interior || []).join(','), seasonId()].join('/'); }
function seasonsNow() {
  const d = wibDate(), m = +d.slice(5, 7), dd = +d.slice(8, 10);
  return D.seasons.filter(s => (s.test && s.test(m, dd)) || (s.ranges && s.ranges.some(([a, b]) => d >= a && d <= b)));
}
let seasonMemo = { d: '', v: [] };
const seasons = () => { const d = wibDate(); if (seasonMemo.d !== d) seasonMemo = { d, v: seasonsNow() }; return seasonMemo.v; };
const seasonId = () => { const s = seasons()[0]; return s ? s.id : ''; };
const seasonTraffic = () => seasons().reduce((a, s) => a + s.traffic, 0) * (hasInt('musiman') ? 2 : 1);
function intMod(k) { if (!S || !S.interior) return 0; return S.interior.reduce((a, id) => { const it = D.interior.find(x => x.id === id); return a + (it && it.bonus[k] || 0); }, 0); }
function demandCats() { const l = curLoc(), s = seasons().flatMap(x => x.cats), w = day && wetDay() ? ['obat', 'vitamin'] : day && day.weather === 'panas' ? ['minuman'] : []; return [...new Set([...l.demand, ...s, ...w])]; }
function pickPromo() { const u = unlockedCats(), pref = demandCats().filter(c => u.includes(c)); return pref.length && Math.random() < 0.6 ? pick(pref) : pick(u); }
function localLook() {
  const H = S && S.hq, cr = H && D.localCrowd[baseId(H.cur)];
  if (!cr || Math.random() < 0.4) return P.random();
  const L = P.make(pick(cr.types));
  if (cr.hoodie && Math.random() < cr.hoodie && !L.hijab) L.hoodie = true;
  if (cr.tourist && Math.random() < cr.tourist) { Object.assign(L, { shirt: pick(['#ff8a65', '#4dd0e1', '#fff176', '#aed581', '#f48fb1']), batik: true, cap: Math.random() < 0.5 ? '#fff3e0' : null, glasses: true, skin: pick(['#f6d5bd', '#f3c6a5', '#ecbf9c']) }); if (!L.cap) delete L.cap; }
  return L;
}
// ---------- omset per toko & pindah cabang tanpa menunggu ----------
function segClose() { // catat waktu main, omset & belanja segmen toko saat ini (dipanggil saat pindah & tutup toko)
  if (!day || !day.man) return; const id = HQ().cur, t = Math.min(day.len, day.t);
  day.man[id] = Math.min(1, (day.man[id] || 0) + Math.max(0, t - day.enterT) / day.len); day.enterT = t;
  day.incBy[id] = (day.incBy[id] || 0) + (day.income - day.incAt); day.incAt = day.income;
  day.spentBy[id] = (day.spentBy[id] || 0) + (day.spent - day.spentAt); day.spentAt = day.spent;
}
function daySegInit() { day.man = {}; day.enterT = 0; day.incBy = {}; day.spentBy = {}; day.incAt = 0; day.spentAt = 0; }
const liveInc = id => !day || !day.incBy ? 0 : (day.incBy[id] || 0) + (id === HQ().cur ? day.income - day.incAt : 0) + ((day.bgInc || {})[id] || 0);
function storeOmset(id) { // {today, month} — omset toko ini saja (bukan kekayaan/aset)
  const b = HQ().br[id]; if (!b) return { today: 0, month: 0 }; const st = b.st, mk = monthKey(), rec = !!(day && day.reportShown), live = rec ? 0 : liveInc(id);
  return { today: Math.round(rec ? (st.dDay === S.day - 1 ? st.dO : 0) : live), month: Math.round((st.mKey === mk ? st.mO : 0) + live) };
}
function allOmset() { return Object.keys(HQ().br).reduce((a, id) => { const o = storeOmset(id); a.today += o.today; a.month += o.month; return a; }, { today: 0, month: 0 }); }
function rentOf(id) { const b = HQ().br[id], l = locById(id); return b && b.own ? 0 : l.rent; }
function rentToday() { const ids = Object.keys(day.man || {}); if (!ids.length) return hqRent(); return Math.round(ids.reduce((a, id) => a + rentOf(id) * Math.min(1, day.man[id]), 0)); }
let switching = false, switchAt = 0;
function switchStore(id, opt = {}) {
  const H = HQ(); if (id === H.cur || !H.br[id]) return false;
  if (switching && performance.now() - switchAt < 2500) return false; // v5.5: kunci tidak bisa macet selamanya
  switching = true; switchAt = performance.now(); tourHide(); const pop = $('#brpop'); if (pop) pop.classList.add('hidden');
  showTrans(id); let fin = false;
  const finish = () => { if (fin) return; fin = true; hideTrans(); switching = false; try { afterSwitch(id, opt); } catch (e) { console.error(e); } if ($('#modal').classList.contains('hidden')) paused = false; };
  const run = () => { try { doSwitch(id); } catch (e) { console.error(e); } setTimeout(finish, 180); };
  let ran = false; requestAnimationFrame(() => { if (!ran) { ran = true; run(); } }); setTimeout(() => { if (!ran) { ran = true; run(); } }, 120); // rAF bisa tertahan saat tab di latar
  return true;
}
function doSwitch(id) {
  const H = HQ(); if (!day.ended) segClose();
  H.stores[H.cur] = {}; STORE_KEYS.forEach(k => { H.stores[H.cur][k] = S[k]; });
  const st = H.stores[id] || newStore(); delete H.stores[id]; STORE_KEYS.forEach(k => { S[k] = st[k] !== undefined ? st[k] : newStore()[k]; });
  H.cur = id; ensureAllStocks(S); ensureCrew(id); staticKey = ''; spritePrune(); envReset(); brbarKey = ''; hudCache = ''; BG.acc = 0; MPA.acc = 0; S.kas = kasSan(S.kas); S.mp = mpSan(S.mp);
  if (day.ended && day.reportShown) newDay();
  else { // pindah di tengah hari: jam tetap jalan, pelanggan toko lama pulang tanpa penalti
    customers = []; floats = []; flies = []; spawnT = 0.8; comp.task = null; apReset(); Object.keys(kasRun).forEach(k => delete kasRun[k]); if (typeof cleanerBot !== 'undefined' && cleanerBot) cleanerBot.target = null;
    day.promoCat = pickPromo(); day.dirt = []; delivery = { orders: makeOrders(), busy: 0, current: null };
  }
  save();
}
function afterSwitch(id) {
  SFX.chime(); float(640, 300, `📍 ${storeName(id)}`, '#1565c0');
  const b = HQ().br[id]; if (b && !b.visited) { b.visited = true; save(); if (!$('#modal').classList.contains('hidden')) closeModal(); firstVisit(id); }
  else if (!$('#modal').classList.contains('hidden') && $('#mbox').dataset.keep !== '1') closeModal();
}
function brRecordDay(id, o, p, dayKey) {
  const b = HQ().br[id]; if (!b) return; const st = b.st, mk = monthKey(), dk = dayKey == null ? S.day : dayKey;
  if (st.mKey !== mk) { st.mKey = mk; st.mO = 0; st.mP = 0; }
  if (st.dDay !== dk) { st.dDay = dk; st.dO = 0; st.dP = 0; st.days++; }
  o = Math.round(o); p = Math.round(p); st.dO += o; st.dP += p; st.mO += o; st.mP += p; st.tO += o; st.tP += p;
}
// ---------- target mini per cabang & rivalitas ----------
function rollBranchGoals(dn = S.day) {
  const H = HQ(), wk = Math.floor((dn - 1) / 7) + 1; if ((H.goalWk || 0) === wk) return [];
  const out = [];
  if (H.goalWk && Object.keys(H.br).length >= 2) { // tutup minggu lalu → cabang laba terbaik
    let best = null, bv = -Infinity; Object.entries(H.br).forEach(([id, b]) => { const g = b.goal; if (!g) return; const v = b.st.tP - (g.baseP || 0); if (v > bv) { bv = v; best = id; } });
    if (best && bv > 0) { S.cash += D.rivalBonus; plAdd('rev', 'Hadiah rivalitas cabang', D.rivalBonus); H.rival = { wk: H.goalWk, id: best }; out.push(`👑 Cabang terbaik minggu ${H.goalWk}: <b>${esc(storeName(best))}</b> (laba ${sgn(bv)}) → +${rp(D.rivalBonus)}`); }
  }
  H.goalWk = wk;
  Object.entries(H.br).forEach(([id, b]) => { setGoal(id, wk); });
  return out;
}
function setGoal(id, wk) { const H = HQ(), b = H.br[id]; { const l = locById(id), target = Math.round((D.branchGoal.base + l.foot * D.branchGoal.perFoot) / 1e6) * 1e6; b.goal = { wk, target, base: b.st.tO, baseP: b.st.tP, done: false }; } }
function goalProg(id) { const b = HQ().br[id], g = b && b.goal; if (!g) return 0; return b.st.tO - g.base + (day && !day.reportShown ? liveInc(id) : 0); }
function checkBranchGoals(lines) {
  Object.entries(HQ().br).forEach(([id, b]) => { const g = b.goal; if (!g || g.done || b.st.tO - g.base < g.target) return; g.done = true; const cash = Math.round(g.target * D.branchGoal.reward); S.cash += cash; addXP(D.branchGoal.xp); plAdd('rev', 'Target cabang', cash); lines.push(`🏁 Target mingguan ${esc(storeName(id))} tercapai (${rpShort(g.target)}) → +${rp(cash)} & +${D.branchGoal.xp} XP`); });
}
// ---------- album interior ----------
function interiorOwnedAll() { const s = new Set(S.interior || []); Object.values(HQ().stores).forEach(st => (st.interior || []).forEach(id => s.add(id))); return s; }
function checkAlbum() {
  S.album = S.album || { got: [] }; const n = interiorOwnedAll().size; let msg = '';
  D.albumRewards.forEach(r => { if (n >= r.n && !S.album.got.includes(r.n)) { S.album.got.push(r.n); S.cash += r.cash; addXP(r.xp); msg = `📒 Album interior: ${r.title}! +${rp(r.cash)} +${r.xp} XP`; } });
  if (msg) { float(640, 280, msg, '#7b1fa2'); SFX.level(); }
}
function buyInterior(id) {
  const it = D.interior.find(x => x.id === id); if (!it || hasInt(id) || (it.loc && it.loc !== baseId(HQ().cur))) return false;
  S.interior = [...(S.interior || []), id]; staticKey = ''; spriteCache.clear(); checkAlbum(); float(640, 300, `${it.icon} ${it.name} terpasang!`, '#7b1fa2'); return true;
}
// ---------- migrasi v5.3 ----------
function sanitize53(m) {
  const H = m.hq, okInt = (arr, loc) => [...new Set((Array.isArray(arr) ? arr : []).filter(id => { const it = D.interior.find(x => x.id === id); return it && (!it.loc || it.loc === baseId(loc)); }))];
  m.interior = okInt(m.interior, H.cur); Object.entries(H.stores).forEach(([id, st]) => { st.interior = okInt(st.interior, id); });
  Object.entries(H.br).forEach(([id, b]) => {
    if (typeof b.st.mKey !== 'string') { b.st.mKey = monthKey(); } // v5.2 memakai bulan game (angka) → kini bulan kalender (sama dgn peringkat)
    if (b.visited === undefined) b.visited = id === 'pusat'; if (b.customName && !NAME_RE.test(b.customName)) delete b.customName;
  });
  dedupeCrew(m); Object.keys(H.br).forEach(id => ensureCrew(id, m));
  m.album = Object.assign({ got: [] }, m.album || {}); m.album.got = (m.album.got || []).filter(n => D.albumRewards.some(r => r.n === n));
  m.gift = Object.assign({ d: '', n: 0, dia: 0, cash: 0, rd: '', rdia: 0, log: [] }, m.gift || {}); if (!Array.isArray(m.gift.log)) m.gift.log = [];
  m.tour53 = !!m.tour53; if (H.tOffer && !(H.tOffer.items && H.tOffer.client)) H.tOffer = null;
}
const V54_NOTICE = 'Update v5.4! 🎪 Tombol baru <b>Seru</b>: 🪙 Meme Coin Lab (simulasi FIKSI, bukan kripto nyata), 🐦 Maskot Punai yang naik level, 🌦️ cuaca & prakiraan (hujan/badai/panas), 🧪 mini-game Racik Obat + quest Ramuan Langka, 🌟 VIP misterius & album selebriti, 🥊 duel mingguan lawan rival. Cabang yang tidak kamu mainkan kini juga dapat pendapatan online otomatis.';
function noticeFor(sv) { return [!sv ? V51_NOTICE : '', !sv || sv === '5.1' ? V52_NOTICE : '', !sv || sv === '5.1' || sv === '5.2' ? V53_NOTICE : '', V54_NOTICE].filter(Boolean).join(' '); }
const V53_NOTICE = 'Update v5.3! 🏬 Tiap cabang kini punya suasana sendiri (mal, rumah sakit, Bandung, Surabaya, Jakarta, Bali) dengan kru berbeda, nama cabang mengikuti nama apotekmu, pindah cabang kapan saja lewat tombol 📍 di kiri atas, omset per toko di HUD, interior eksklusif 💎, menu lebih ringkas, dan kirim hadiah ke teman. Progresmu tetap aman.';

// ---------- v5.3 gambar: lingkungan sekitar cabang, interior 💎, dekor musim, rak impuls ----------
function lcg(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function drawFloorPattern(g, th) {
  const pat = hasInt('marmer') ? 'marmer' : th.pattern; if (!pat) return; const R = lcg(pat.length * 977 + 13), top = WALL_B, bot = BOTTOM;
  g.save(); g.beginPath(); g.rect(0, top, W, bot - top); g.clip();
  if (pat === 'marble' || pat === 'marmer') { g.lineWidth = 1.2; for (let i = 0; i < (pat === 'marmer' ? 46 : 26); i++) { let x = R() * W, y = top + R() * (bot - top); g.strokeStyle = pat === 'marmer' ? (i % 4 ? 'rgba(120,110,100,.18)' : 'rgba(201,162,39,.45)') : 'rgba(120,100,140,.13)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += 20 + R() * 40; y += (R() - 0.5) * 26; g.lineTo(x, y); } g.stroke(); }
    if (pat === 'marmer') { const sh = g.createLinearGradient(0, top, W, bot); sh.addColorStop(0, 'rgba(255,255,255,.25)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,.18)'); g.fillStyle = sh; g.fillRect(0, top, W, bot - top); } }
  else if (pat === 'wood') { for (let y = top; y < bot; y += 18) { g.fillStyle = (y / 18) % 2 ? 'rgba(90,60,30,.06)' : 'rgba(255,255,255,.06)'; g.fillRect(0, y, W, 18); g.fillStyle = 'rgba(90,60,30,.18)'; g.fillRect(0, y, W, 1); const off = ((y / 18) % 3) * 70; for (let x = off - 200; x < W + 200; x += 210) { const sx = x + (BOTTOM - y) * SKEW * 0.2; g.fillRect(sx, y, 1.2, 18); } } }
  else if (pat === 'terrazzo' || pat === 'granite') { const cols = pat === 'terrazzo' ? ['rgba(255,255,255,.7)', 'rgba(191,54,12,.35)', 'rgba(121,85,72,.35)', 'rgba(255,193,7,.35)'] : ['rgba(38,50,56,.35)', 'rgba(255,255,255,.6)', 'rgba(96,125,139,.35)']; for (let i = 0; i < 900; i++) { g.fillStyle = cols[i % cols.length]; const r = pat === 'terrazzo' ? 1 + R() * 2.6 : 0.6 + R() * 1.4; g.beginPath(); g.ellipse(R() * W, top + R() * (bot - top), r * 1.4, r, R() * 3, 0, 7); g.fill(); } }
  else if (pat === 'tile') { g.strokeStyle = 'rgba(0,121,107,.12)'; g.lineWidth = 2; for (let y = top + 16; y < bot; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.fillStyle = 'rgba(0,150,136,.10)'; for (let y = top + 40; y < bot; y += 64) for (let x = 40; x < W; x += 128) { g.fillRect(x + (BOTTOM - y) * SKEW, y, 16, 8); } }
  g.restore();
}
// ---- lingkungan sekitar (di balik kaca etalase) ----
const ENV_GY = 122; // garis jalan/lantai luar
function sky(g, a, b, y1 = ENV_GY) { const s = g.createLinearGradient(0, 0, 0, y1); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(0, 0, W, y1); }
function bldg(g, x, y, w, h, body, win, cols = 4, rows = 6, R) { g.fillStyle = body; g.fillRect(x, y, w, h); const cw = w / cols, rh = Math.min(14, h / rows); for (let r = 0; r * rh < h - 6; r++) for (let c = 0; c < cols; c++) { g.fillStyle = R && R() < 0.25 ? '#fff59d' : win; g.fillRect(x + c * cw + cw * 0.18, y + 4 + r * rh, cw * 0.64, rh * 0.55); } }
function palm(g, x, y, h) { g.strokeStyle = '#6d4c41'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - h / 2, x + 4, y - h); g.stroke(); g.fillStyle = '#2e7d32'; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55; g.beginPath(); g.ellipse(x + 4 + Math.cos(a) * 14, y - h + Math.sin(a) * 6 + 4, 16, 4, a, 0, 7); g.fill(); } }
function tree(g, x, y, r, c = '#43a047') { g.fillStyle = '#6d4c41'; g.fillRect(x - 2, y - r, 4, r); g.fillStyle = c; g.beginPath(); g.arc(x, y - r - r * 0.4, r * 0.8, 0, 7); g.arc(x - r * 0.5, y - r, r * 0.6, 0, 7); g.arc(x + r * 0.5, y - r, r * 0.6, 0, 7); g.fill(); }
function pine(g, x, y, h, c = '#2e5d3a') { g.fillStyle = c; for (let k = 0; k < 3; k++) poly(g, [[x, y - h + k * h * 0.22], [x - h * 0.28 + k * 2, y - h * 0.45 + k * h * 0.2], [x + h * 0.28 - k * 2, y - h * 0.45 + k * h * 0.2]], c); g.fillStyle = '#5d4037'; g.fillRect(x - 1.5, y - h * 0.2, 3, h * 0.2); }
function drawEnvStatic(g, env) {
  const R = lcg(env.length * 131 + 7), GY = ENV_GY;
  if (env === 'street') {
    const wx = wetDay() ? ['#90a4ae', '#cfd8dc'] : day && day.weather === 'panas' ? ['#ffb74d', '#ffe0b2'] : ['#4fc3f7', '#e1f5fe']; sky(g, wx[0], wx[1]);
    const cols = ['#ffcc80', '#ef9a9a', '#a5d6a7', '#90caf9', '#fff59d', '#ce93d8', '#bcaaa4']; for (let i = 0; i < 12; i++) { const x = i * 112 - 20, h = 60 + (i * 37) % 40, c = cols[i % cols.length]; g.fillStyle = c; g.fillRect(x, GY - 14 - h, 108, h); g.fillStyle = shade(c, 0.8); g.fillRect(x, GY - 14 - h, 108, 8); for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(178,235,242,.85)'; g.fillRect(x + 10 + k * 32, GY - 4 - h + 12, 22, 14); } g.fillStyle = '#eceff1'; g.fillRect(x + 6, GY - 40, 96, 26); txt(g, ['TOKO EMAS', 'WARUNG', 'BENGKEL', 'BAKERY', 'LAUNDRY', 'FOTOKOPI', 'KLINIK'][i % 7], x + 54, GY - 27, 8, shade(c, 0.5)); }
    tree(g, 150, GY - 10, 16); tree(g, 760, GY - 10, 18, '#388e3c'); tree(g, 1180, GY - 10, 15);
    g.fillStyle = '#9e9e9e'; g.fillRect(0, GY - 10, W, 10); g.fillStyle = '#fff'; for (let x = 0; x < W; x += 44) g.fillRect(x, GY - 6, 22, 1.5); g.fillStyle = '#bdbdbd'; g.fillRect(0, GY - 12, W, 2);
  } else if (env === 'mall') {
    sky(g, '#fff8ee', '#efe4d4'); for (let x = 30; x < W; x += 120) { rr(g, x, 6, 70, 6, 3, '#fffde7'); const lg = g.createRadialGradient(x + 35, 10, 2, x + 35, 10, 60); lg.addColorStop(0, 'rgba(255,248,220,.6)'); lg.addColorStop(1, 'rgba(255,248,220,0)'); g.fillStyle = lg; g.fillRect(x - 25, 0, 120, 70); }
    const shops = [['FASHION', '#ad1457'], ['KOPI KITA', '#6d4c41'], ['GADGET+', '#1565c0'], ['BUKU', '#2e7d32'], ['SEPATU', '#ef6c00'], ['TOYS', '#f9a825'], ['SALON', '#8e24aa'], ['FOOD COURT', '#c62828'], ['OPTIK', '#00838f']];
    for (let i = 0; i < 9; i++) { const x = i * 145 - 10; g.fillStyle = '#f5efe6'; g.fillRect(x, 16, 140, 26); g.fillStyle = shops[(i + 3) % 9][1]; g.fillRect(x + 8, 18, 124, 8); txt(g, shops[(i + 3) % 9][0], x + 70, 22, 7, '#fff'); g.fillStyle = 'rgba(178,235,242,.6)'; g.fillRect(x + 8, 27, 124, 14); }
    g.fillStyle = 'rgba(178,235,242,.45)'; g.fillRect(0, 42, W, 14); g.fillStyle = '#b0bec5'; g.fillRect(0, 42, W, 3); g.fillRect(0, 55, W, 2); for (let x = 10; x < W; x += 40) g.fillRect(x, 42, 2, 14);
    for (let i = 0; i < 9; i++) { const x = i * 145 - 20, [nm, c] = shops[i]; g.fillStyle = '#fafafa'; g.fillRect(x, 58, 140, GY - 58); g.fillStyle = c; g.fillRect(x + 6, 62, 128, 14); txt(g, nm, x + 70, 69, 9, '#fff');
      const gl = g.createLinearGradient(0, 78, 0, GY); gl.addColorStop(0, 'rgba(225,245,254,.95)'); gl.addColorStop(1, 'rgba(187,222,251,.8)'); g.fillStyle = gl; g.fillRect(x + 6, 78, 128, GY - 80);
      for (let k = 0; k < 3; k++) { g.fillStyle = shade(c, 0.8 + 0.3 * R()); rr(g, x + 18 + k * 38, 92 + R() * 8, 20, 22, 4, shade(c, 0.9 + R() * 0.4)); } g.fillStyle = '#90a4ae'; g.fillRect(x + 68, 78, 2, GY - 80); }
    // eskalator di jendela kanan
    poly(g, [[690, GY], [722, GY], [890, 58], [858, 58]], '#cfd8dc'); poly(g, [[694, GY - 2], [716, GY - 2], [884, 60], [862, 60]], '#78909c');
    for (let k = 0; k < 16; k++) { const t = k / 16, x = 700 + t * 168, y = GY - 4 - t * 60; g.fillStyle = '#b0bec5'; g.fillRect(x, y, 14, 2); }
    g.strokeStyle = '#263238'; g.lineWidth = 3; g.beginPath(); g.moveTo(688, GY - 22); g.lineTo(856, 36); g.stroke(); g.fillStyle = 'rgba(178,235,242,.5)'; poly(g, [[688, GY - 20], [856, 38], [858, 58], [690, GY]]);
    g.fillStyle = '#d7ccc8'; g.fillRect(0, GY - 2, W, 4); // lantai mal mengilap
    rr(g, 36, 84, 150, 18, 9, '#d81b60'); txt(g, '🛍️ MIDNIGHT SALE 50%', 111, 93, 9, '#fff');
  } else if (env === 'rs') {
    sky(g, '#81d4fa', '#e1f5fe');
    g.fillStyle = '#fafafa'; g.fillRect(0, 8, W, GY - 8); g.fillStyle = '#e0f2f1'; g.fillRect(0, 8, W, 6);
    for (let r = 0; r < 4; r++) for (let x = 12; x < W; x += 46) { g.fillStyle = r === 3 ? '#b2dfdb' : '#4fc3f7'; g.fillRect(x, 22 + r * 18, 30, 10); }
    rr(g, 470, 12, 340, 26, 6, '#00897b'); txt(g, 'RS SEHAT SENTOSA', 640, 25, 16, '#fff'); g.fillStyle = '#e53935'; g.fillRect(440, 14, 22, 22); g.fillStyle = '#fff'; g.fillRect(447, 17, 8, 16); g.fillRect(443, 21, 16, 8);
    // IGD (kiri)
    g.fillStyle = '#c62828'; poly(g, [[6, 64], [214, 64], [204, 78], [16, 78]], '#c62828'); txt(g, 'IGD 24 JAM', 110, 71, 10, '#fff'); g.fillStyle = 'rgba(178,235,242,.9)'; g.fillRect(40, 80, 140, GY - 80); g.fillStyle = '#90a4ae'; g.fillRect(109, 80, 2, GY - 80);
    // taman & parkir (kanan)
    g.fillStyle = '#a5d6a7'; g.fillRect(668, 96, 236, GY - 96); tree(g, 700, GY - 2, 16); tree(g, 870, GY - 2, 18, '#388e3c'); rr(g, 760, 100, 60, 6, 2, '#8d6e63'); g.fillRect(764, 106, 3, 8); g.fillRect(812, 106, 3, 8);
    rr(g, 836, 70, 20, 20, 4, '#1565c0'); txt(g, 'P', 846, 80, 12, '#fff'); g.fillStyle = '#90a4ae'; g.fillRect(845, 90, 2, 24);
    g.fillStyle = '#9e9e9e'; g.fillRect(0, GY - 6, W, 6); g.fillStyle = '#fff'; for (let x = 0; x < W; x += 40) g.fillRect(x, GY - 4, 20, 1.5);
  } else if (env === 'bdg') {
    sky(g, '#b3cde0', '#eef4f2');
    g.fillStyle = '#7fa7a0'; g.beginPath(); g.moveTo(0, 70); [[160, 34], [300, 52], [470, 22], [560, 30], [700, 18], [860, 44], [1000, 28], [1140, 48], [1280, 36], [1280, GY], [0, GY]].forEach(([x, y]) => g.lineTo(x, y)); g.fill();
    g.fillStyle = '#5b8c6e'; g.beginPath(); g.moveTo(0, 86); [[200, 64], [380, 80], [560, 58], [760, 76], [960, 60], [1140, 78], [1280, 66], [1280, GY], [0, GY]].forEach(([x, y]) => g.lineTo(x, y)); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(100 + i * 220, 74 + (i % 2) * 8, 120, 7, 0, 0, 7); g.fill(); }
    g.fillStyle = '#7cb342'; for (let y = 92; y < 108; y += 5) { g.fillRect(0, y, W, 2.5); }
    for (let x = 8; x < W; x += 34 + R() * 30) pine(g, x, 110, 22 + R() * 16);
    rr(g, 26, 78, 72, 30, 3, '#efebe9'); poly(g, [[22, 80], [62, 64], [102, 80]], '#8d6e63'); txt(g, 'FACTORY OUTLET', 62, 94, 6.5, '#5d4037');
    rr(g, 720, 74, 90, 34, 3, '#fff8e1'); poly(g, [[714, 76], [765, 58], [816, 76]], '#bf360c'); txt(g, 'KAMPUS', 765, 92, 8, '#5d4037');
    g.fillStyle = '#9e9e9e'; g.fillRect(0, GY - 10, W, 10); g.fillStyle = '#d7ccc8'; g.fillRect(0, GY - 12, W, 3);
  } else if (env === 'sby') {
    sky(g, '#ffb74d', '#fff3e0', 80); g.fillStyle = 'rgba(255,241,118,.9)'; g.beginPath(); g.arc(600, 34, 20, 0, 7); g.fill(); g.fillStyle = 'rgba(255,241,118,.25)'; g.beginPath(); g.arc(600, 34, 36, 0, 7); g.fill();
    g.fillStyle = '#1565c0'; g.fillRect(0, 70, W, 26); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; for (let x = 0; x < W; x += 24) { g.beginPath(); g.moveTo(x, 80 + (x % 48 ? 6 : 0)); g.lineTo(x + 10, 80 + (x % 48 ? 6 : 0)); g.stroke(); }
    // jembatan (kiri)
    g.fillStyle = '#eceff1'; g.fillRect(0, 66, 230, 4); [60, 170].forEach(px => { g.fillStyle = '#cfd8dc'; g.fillRect(px - 3, 18, 6, 52); g.strokeStyle = 'rgba(207,216,220,.9)'; g.lineWidth = 1; for (let k = 1; k < 7; k++) { g.beginPath(); g.moveTo(px, 22); g.lineTo(px - k * 9, 66); g.moveTo(px, 22); g.lineTo(px + k * 9, 66); g.stroke(); } });
    // pelabuhan (kanan): crane & kontainer
    [700, 800].forEach(cx => { g.fillStyle = '#c62828'; g.fillRect(cx, 22, 5, 60); g.fillRect(cx + 40, 22, 5, 60); g.fillRect(cx - 14, 20, 76, 6); g.fillRect(cx + 18, 26, 3, 20); });
    const cc = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#6d4c41', '#00897b']; for (let r = 0; r < 3; r++) for (let x = 672; x < 900; x += 26) { g.fillStyle = cc[(x / 26 + r) % 6 | 0]; g.fillRect(x, 96 - r * 9, 24, 8); }
    g.fillStyle = '#37474f'; poly(g, [[960, 70], [1180, 70], [1160, 86], [980, 86]], '#37474f'); g.fillStyle = '#eceff1'; g.fillRect(1100, 56, 40, 14);
    g.fillStyle = '#e0c9a6'; g.fillRect(0, 96, W, GY - 96); g.fillStyle = '#8d8d8d'; g.fillRect(0, GY - 8, W, 8);
    rr(g, 30, 94, 150, 16, 4, '#ffcc80'); txt(g, 'PASAR ATOM-ATOMAN', 105, 102, 7.5, '#4e342e');
  } else if (env === 'jkt') {
    sky(g, '#90caf9', '#e3f2fd');
    for (let x = -10; x < W; x += 38 + R() * 34) { const w = 30 + R() * 40, h = 40 + R() * 80, col = ['#546e7a', '#607d8b', '#78909c', '#455a64', '#90a4ae', '#37474f'][(R() * 6) | 0]; bldg(g, x, GY - 12 - h, w, h, col, 'rgba(178,235,242,.75)', Math.max(2, Math.round(w / 12)), 8, R); }
    // Monas
    g.fillStyle = '#eceff1'; g.fillRect(783, 30, 8, 78); poly(g, [[770, 108], [804, 108], [796, 96], [778, 96]], '#eceff1'); g.fillStyle = '#ffca28'; g.beginPath(); g.moveTo(787, 14); g.quadraticCurveTo(796, 24, 787, 30); g.quadraticCurveTo(780, 24, 787, 14); g.fill();
    g.fillStyle = '#616161'; g.fillRect(0, GY - 14, W, 14); g.fillStyle = '#ffeb3b'; for (let x = 0; x < W; x += 50) g.fillRect(x, GY - 8, 24, 1.5); g.fillStyle = '#b71c1c'; g.fillRect(0, GY - 14, W, 2);
  } else if (env === 'bali') {
    sky(g, '#4dd0e1', '#e0f7fa', 80); g.fillStyle = '#fff59d'; g.beginPath(); g.arc(860, 30, 16, 0, 7); g.fill();
    g.fillStyle = '#00acc1'; g.fillRect(0, 72, W, 24); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; for (let x = 0; x < W; x += 30) { g.beginPath(); g.arc(x, 92, 8, Math.PI, 0); g.stroke(); }
    g.fillStyle = '#ffe0b2'; g.fillRect(0, 94, W, GY - 94);
    palm(g, 40, 112, 60); palm(g, 190, 110, 52); palm(g, 700, 112, 58); palm(g, 880, 112, 62); palm(g, 1100, 110, 50);
    // candi bentar
    [[96, 1], [140, -1]].forEach(([x]) => { poly(g, [[x - 12, 112], [x + 12, 112], [x + 8, 60], [x - 8, 60]], '#8d6e63'); for (let k = 0; k < 4; k++) g.fillRect(x - 10 + k, 64 + k * 12, 20 - k * 2, 3); });
    // papan selancar
    ['#ff7043', '#fdd835', '#29b6f6'].forEach((c, i) => { g.save(); g.translate(770 + i * 18, 112); g.rotate(-0.12); rr(g, -5, -40, 10, 40, 5, c); g.restore(); });
    rr(g, 820, 96, 72, 14, 4, '#6d4c41'); txt(g, 'SURF RENTAL', 856, 103, 7, '#fff');
  }
}
function drawStorefront(g) { // bingkai kaca etalase + pantulan
  const st = locStyle(), fr = shade(st.accent || '#455a64', 0.8);
  g.fillStyle = 'rgba(220,240,255,.10)'; g.fillRect(0, 0, W, WALL_B - 8);
  g.fillStyle = 'rgba(255,255,255,.22)'; for (let x = 40; x < W; x += 260) poly(g, [[x, WALL_B - 8], [x + 40, 0], [x + 62, 0], [x + 22, WALL_B - 8]]);
  g.fillStyle = fr; [0, 222, 558, 668, 904, 944, 1276].forEach(x => g.fillRect(x - 2, 0, 4, WALL_B - 8)); g.fillRect(0, WALL_B - 12, W, 4);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; [300, 500].forEach(x => { g.beginPath(); g.moveTo(x, TOP); g.lineTo(x, TOP + 8); g.stroke(); });
}
function drawStaticExtras(g) { // dekor musim & interior dinding
  const ss = seasons(), big = hasInt('musiman');
  ss.slice(0, 1).forEach(s => {
    if (s.id === 'natal') { g.strokeStyle = '#2e7d32'; g.lineWidth = big ? 6 : 4; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, TOP + 4 + Math.sin(x / 40) * 4); g.stroke(); const cols = ['#e53935', '#fdd835', '#1e88e5', '#ffffff']; for (let x = 10; x < W; x += big ? 26 : 44) { g.fillStyle = cols[(x / 26 | 0) % 4]; g.beginPath(); g.arc(x, TOP + 8 + Math.sin(x / 40) * 4, big ? 4 : 3, 0, 7); g.fill(); } }
    else if (s.id === 'ramadan' || s.id === 'lebaran') { for (let x = 60; x < W; x += big ? 120 : 220) { g.strokeStyle = '#8d6e63'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, TOP); g.lineTo(x, TOP + 10); g.stroke(); if (s.id === 'lebaran') { g.save(); g.translate(x, TOP + 18); g.rotate(Math.PI / 4); g.fillStyle = '#7cb342'; g.fillRect(-7, -7, 14, 14); g.strokeStyle = '#33691e'; g.strokeRect(-7, -7, 14, 14); g.restore(); } else { rr(g, x - 7, TOP + 10, 14, 18, 5, '#ffb300'); g.fillStyle = 'rgba(255,255,200,.8)'; g.fillRect(x - 3, TOP + 14, 6, 10); } } }
    else if (s.id === 'flu' && big) { rr(g, 574, TOP + 60, 94, 18, 6, '#0277bd'); txt(g, '🌧️ SEDIA VITAMIN', 621, TOP + 69, 8.5, '#fff'); }
  });
  if (hasInt('galeri')) { rr(g, 18, TOP + 10, 188, 66, 6, '#5d4037'); [[26, '#ffcc80', '🏆'], [86, '#b3e5fc', '👥'], [146, '#c8e6c9', '🏪']].forEach(([x, c, e]) => { rr(g, x, TOP + 16, 52, 52, 3, '#d7a86e'); rr(g, x + 4, TOP + 20, 44, 44, 2, c); emoji(g, e, x + 26, TOP + 42, 22); }); }
  if (hasInt('hijau')) { g.fillStyle = '#33691e'; g.fillRect(0, 160, 30, 380); for (let i = 0; i < 120; i++) { const R = (i * 7919) % 1000 / 1000, R2 = (i * 104729) % 1000 / 1000; g.fillStyle = ['#558b2f', '#7cb342', '#2e7d32', '#9ccc65'][i % 4]; g.beginPath(); g.ellipse(R * 30, 160 + R2 * 380, 7, 4, R * 3, 0, 7); g.fill(); } }
  if (hasInt('signage')) { rr(g, 684, TOP + 6, 80, 84, 6, '#212121'); }
  if (hasInt('fasad')) { rr(g, 216, TOP + 2, 348, 58, 14, null, '#7c4dff', 3); }
}
function ledStrip(g, x, lip, w) { const lg = g.createLinearGradient(0, lip - 6, 0, lip + 2); lg.addColorStop(0, 'rgba(0,229,255,0)'); lg.addColorStop(1, 'rgba(0,229,255,.55)'); g.fillStyle = lg; g.fillRect(x, lip - 6, w, 8); g.fillStyle = '#18ffff'; g.fillRect(x, lip + 1, w, 1.5); }
// ---- lapisan dinamis: orang lalu-lalang, kendaraan, tint waktu ----
let envAg = [], envLast = 0, envNextV = 3;
function envReset() { frontAg = []; envAg = []; envNextV = 2 + Math.random() * 3; }
function envClip(g) { g.beginPath(); g.rect(0, 0, W, TOP + 6); g.rect(0, 0, 222, WALL_B - 10); if (hasInt('signage')) { g.rect(668, 0, 16, WALL_B - 10); g.rect(764, 0, 140, WALL_B - 10); } else g.rect(668, 0, 236, WALL_B - 10); g.rect(944, 0, 336, WALL_B - 10); g.clip(); }
function envWalker(env) {
  let L;
  if (env === 'rs' && Math.random() < 0.3) L = P.make('pendamping', { uniform: '#ffffff', trim: '#ef9a9a', hijab: Math.random() < 0.6 ? '#ffffff' : null, hair: 'short' });
  else { const cr = D.localCrowd[env]; L = cr ? P.make(pick(cr.types)) : P.random(); if (env === 'mall' && Math.random() < 0.6) L.bag = pick(['#d81b60', '#ffb300', '#5e35b1', '#00897b']); if (env === 'bali' && Math.random() < 0.5) Object.assign(L, { shirt: pick(['#ff8a65', '#4dd0e1', '#fff176']), batik: true }); if (env === 'bdg' && !L.hijab && Math.random() < 0.5) L.hoodie = true; }
  const dir = Math.random() < 0.5 ? 1 : -1; return { k: 'w', L, dir, x: dir > 0 ? -20 - Math.random() * 200 : W + 20 + Math.random() * 200, y: ENV_GY - 1 + Math.random() * 4, sp: 20 + Math.random() * 18, ph: Math.random() * 6 };
}
const ENV_VEH = { street: ['car', 'moto', 'angkot', 'car'], rs: ['amb', 'car', 'car'], bdg: ['angkot', 'angkot', 'moto'], sby: ['truck', 'moto', 'car'], jkt: ['bus', 'car', 'ojol', 'car'], bali: ['scooter', 'scooter', 'car'], mall: [] };
function drawVeh(g, v, now) {
  const x = v.x, y = ENV_GY - 8; g.save(); g.translate(x, y); g.scale(v.dir, 1);
  const wheel = (wx, r = 4) => { g.fillStyle = '#212121'; g.beginPath(); g.arc(wx, 0, r, 0, 7); g.fill(); g.fillStyle = '#9e9e9e'; g.beginPath(); g.arc(wx, 0, r * 0.4, 0, 7); g.fill(); };
  if (v.t === 'car') { rr(g, -26, -14, 52, 12, 4, v.c); rr(g, -14, -23, 28, 10, 4, shade(v.c, 0.85)); g.fillStyle = 'rgba(178,235,242,.9)'; g.fillRect(-11, -21, 10, 7); g.fillRect(2, -21, 10, 7); wheel(-15); wheel(15); }
  else if (v.t === 'angkot') { rr(g, -30, -26, 60, 24, 4, '#26a69a'); g.fillStyle = '#ffeb3b'; g.fillRect(-30, -10, 60, 3); g.fillStyle = 'rgba(178,235,242,.9)'; for (let k = 0; k < 4; k++) g.fillRect(-26 + k * 14, -22, 10, 8); wheel(-18); wheel(18); }
  else if (v.t === 'amb') { rr(g, -32, -26, 64, 24, 4, '#ffffff'); g.fillStyle = '#e53935'; g.fillRect(-32, -12, 64, 4); g.fillRect(-4, -24, 8, 10); g.fillRect(-8, -20, 16, 3); g.fillStyle = 'rgba(178,235,242,.9)'; g.fillRect(18, -22, 10, 8); const on = Math.sin(now / 90) > 0; g.fillStyle = on ? '#e53935' : '#1e88e5'; g.fillRect(-10, -30, 9, 4); g.fillStyle = on ? '#1e88e5' : '#e53935'; g.fillRect(1, -30, 9, 4); wheel(-20); wheel(20); }
  else if (v.t === 'bus') { rr(g, -64, -32, 128, 30, 5, '#1565c0'); g.fillStyle = '#ff7043'; g.fillRect(-64, -10, 128, 3); g.fillStyle = 'rgba(227,242,253,.95)'; g.fillRect(-58, -27, 116, 9); wheel(-44, 5); wheel(44, 5); }
  else if (v.t === 'truck') { rr(g, -54, -32, 84, 28, 2, v.c); g.fillStyle = 'rgba(0,0,0,.15)'; for (let k = 0; k < 8; k++) g.fillRect(-50 + k * 10, -30, 2, 24); rr(g, 32, -22, 22, 18, 3, '#eceff1'); g.fillStyle = 'rgba(178,235,242,.9)'; g.fillRect(40, -20, 10, 7); wheel(-40, 5); wheel(-26, 5); wheel(42, 5); }
  else { // moto / ojol / scooter
    wheel(-10, 4); wheel(10, 4); g.fillStyle = v.t === 'scooter' ? '#ff7043' : '#455a64'; rr(g, -12, -9, 24, 6, 3, g.fillStyle); g.fillStyle = v.t === 'ojol' ? '#2e7d32' : pick2(v, ['#1565c0', '#6d4c41', '#c62828']); g.fillRect(-4, -24, 9, 14); g.fillStyle = v.t === 'ojol' ? '#43a047' : '#212121'; g.beginPath(); g.arc(1, -28, 5, 0, 7); g.fill();
    if (v.t === 'scooter' && v.board) { g.save(); g.rotate(-1.2); rr(g, 2, -22, 6, 30, 3, '#fdd835'); g.restore(); } }
  g.restore();
}
const pick2 = (v, arr) => arr[(v.seed || 0) % arr.length];
function nightF() { if (!day) return 0; const f = day.ended ? 1 : day.t / day.len; return f < 0.8 ? 0 : Math.min(1, (f - 0.8) / 0.18); }
function tintColor() {
  if (!day) return null; const f = day.ended ? 1 : day.t / day.len;
  if (f < 0.12) return `rgba(255,205,140,${(0.18 * (1 - f / 0.12)).toFixed(3)})`;
  if (f > 0.6 && f < 0.8) return `rgba(255,170,70,${(0.16 * (f - 0.6) / 0.2).toFixed(3)})`;
  if (f >= 0.8) { const n = nightF(); return `rgba(${Math.round(255 - 235 * n)},${Math.round(150 - 120 * n)},${Math.round(80)},${(0.2 + 0.22 * n).toFixed(3)})`; }
  return null;
}
function drawEnvDynamic(now) {
  const dt = Math.min(0.05, (now - envLast) / 1000 || 0); envLast = now; const env = locStyle().env; if (!env) return;
  const run = !paused ? dt : 0;
  const nW = env === 'mall' ? 8 : env === 'jkt' ? 7 : 6; while (envAg.filter(a => a.k === 'w').length < nW) envAg.push(envWalker(env));
  if (env === 'mall' && envAg.filter(a => a.k === 'esc').length < 3) { const L = envWalker('mall').L; envAg.push({ k: 'esc', L, t: envAg.filter(a => a.k === 'esc').length / 3 }); }
  envNextV -= run; const vt = ENV_VEH[env] || []; if (vt.length && envNextV <= 0 && envAg.filter(a => a.k === 'v').length < 2) { envNextV = 3 + Math.random() * 5; const dir = Math.random() < 0.5 ? 1 : -1, t = pick(vt); envAg.push({ k: 'v', t, dir, x: dir > 0 ? -80 : W + 80, sp: t === 'bus' || t === 'truck' ? 60 : 80 + Math.random() * 50, c: pick(['#e53935', '#fdd835', '#eceff1', '#1e88e5', '#424242', '#8d6e63']), seed: (Math.random() * 99) | 0, board: Math.random() < 0.5 }); }
  drawFrontDynamic(now, run);
  ctx.save(); envClip(ctx);
  if (HQ().cur === 'pusat') drawParkedLux(ctx, now);
  envAg.filter(a => a.k === 'v').forEach(v => { v.x += v.dir * v.sp * run; drawVeh(ctx, v, now); });
  envAg.filter(a => a.k === 'esc').forEach(a => { a.t += run * 0.06; if (a.t > 1) a.t -= 1; const x = 704 + a.t * 160, y = ENV_GY - 6 - a.t * 62; P.draw(ctx, a.L, x, y, 0, false, { size: 0.42 }); });
  envAg.filter(a => a.k === 'w').sort((a, b) => a.y - b.y).forEach(a => { a.x += a.dir * a.sp * run; a.ph += run * 9; P.draw(ctx, a.L, a.x, a.y, a.ph, true, { size: 0.5 }); });
  envAg = envAg.filter(a => a.k === 'esc' || (a.dir > 0 ? a.x < W + 100 : a.x > -100));
  if (env === 'sby') { ctx.fillStyle = `rgba(255,255,255,${0.05 + 0.04 * Math.sin(now / 300)})`; for (let k = 0; k < 4; k++) ctx.fillRect(0, 60 + k * 14 + Math.sin(now / 200 + k) * 2, W, 3); }
  if (env === 'bali') { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; const o = (now / 40) % 60; for (let x = -60 + o; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 94); ctx.quadraticCurveTo(x + 15, 89, x + 30, 94); ctx.stroke(); } }
  if (env === 'rs') { const on = Math.sin(now / 120) > 0; ctx.fillStyle = on ? 'rgba(229,57,53,.9)' : 'rgba(30,136,229,.9)'; ctx.beginPath(); ctx.arc(110, 66, 3, 0, 7); ctx.fill(); }
  const tc = tintColor(); if (tc) { ctx.fillStyle = tc.replace(/,([\d.]+)\)$/, (m, a) => ',' + Math.min(0.6, +a * 2).toFixed(3) + ')'); ctx.fillRect(0, 0, W, WALL_B); }
  const nf = nightF(); if (nf > 0) { for (let x = 60; x < W; x += 180) { const lg = ctx.createRadialGradient(x, ENV_GY - 30, 1, x, ENV_GY - 30, 40); lg.addColorStop(0, `rgba(255,236,150,${0.7 * nf})`); lg.addColorStop(1, 'rgba(255,236,150,0)'); ctx.fillStyle = lg; ctx.fillRect(x - 40, ENV_GY - 70, 80, 80); } }
  ctx.restore();
}
function drawWallDynamic(now) { // interior dinding beranimasi (di atas papan statis)
  if (hasInt('signage')) { const slides = [['PROMO ' + (catById[day.promoCat] || { name: '' }).name.toUpperCase().slice(0, 12), '#e53935'], ['MEMBER POIN 2×', '#1565c0'], [(seasons()[0] ? seasons()[0].icon + ' ' + seasons()[0].name : '💚 HIDUP SEHAT').slice(0, 18), '#2e7d32']], k = Math.floor(now / 2600) % slides.length, [t, c] = slides[k];
    rr(ctx, 688, TOP + 10, 72, 74, 4, c); txt(ctx, t.split(' ').slice(0, 2).join(' '), 724, TOP + 34, 8.5, '#fff'); txt(ctx, t.split(' ').slice(2).join(' '), 724, TOP + 48, 8.5, '#fff'); emoji(ctx, ['🏷️', '⭐', '🎉'][k], 724, TOP + 68, 16); }
  if (hasInt('fasad')) { const n = 34; for (let i = 0; i < n; i++) { const t = i / n, hue = (now / 12 + i * 12) % 360; ctx.fillStyle = `hsl(${hue},90%,60%)`; const px = 220 + t * 344; ctx.fillRect(px, TOP + 2, 6, 3); ctx.fillRect(px, TOP + 57, 6, 3); } }
  if (hasInt('kristal')) [70, 160, 800].forEach((x, i) => { ctx.strokeStyle = '#bdbdbd'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, TOP); ctx.lineTo(x, TOP + 10); ctx.stroke(); ctx.fillStyle = '#ffe082'; ctx.beginPath(); ctx.moveTo(x - 16, TOP + 12); ctx.lineTo(x + 16, TOP + 12); ctx.lineTo(x + 8, TOP + 28); ctx.lineTo(x - 8, TOP + 28); ctx.fill(); for (let k = -2; k <= 2; k++) { ctx.fillStyle = 'rgba(224,247,250,.95)'; ctx.beginPath(); ctx.arc(x + k * 6, TOP + 32 + Math.abs(k) * -2, 2.4, 0, 7); ctx.fill(); }
    if (Math.sin(now / 300 + i * 2) > 0.6) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + Math.sin(now / 200) * 8, TOP + 22, 1.8, 0, 7); ctx.fill(); } });
}
const FLOOR_ITEMS = { akuarium: [1205, 298], konsul: [905, 232], robot: [960, 520], pijat: [215, 548], anak: [395, 550], photobooth: [560, 546], musiman: [74, 548] };
const LOC_ITEM_POS = [720, 648];
function drawFloorItem(id, now) {
  const [x, y] = FLOOR_ITEMS[id] || LOC_ITEM_POS, g = ctx;
  const sh = (w) => { g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x, y, w, 6, 0, 0, 7); g.fill(); };
  if (id === 'akuarium') { sh(50); rr(g, x - 48, y - 20, 96, 20, 3, '#5d4037'); rr(g, x - 46, y - 70, 92, 50, 4, '#0288d1', '#b3e5fc', 2); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x - 44, y - 68, 88, 8); g.fillStyle = '#c5e1a5'; g.fillRect(x - 46, y - 26, 92, 6);
    for (let k = 0; k < 4; k++) { const fx = x - 30 + ((now / (18 + k * 6) + k * 40) % 64), fy = y - 58 + k * 8; g.fillStyle = ['#ff7043', '#ffd54f', '#f06292', '#80deea'][k]; g.beginPath(); g.ellipse(fx, fy, 6, 3.5, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(fx - 6, fy); g.lineTo(fx - 10, fy - 3); g.lineTo(fx - 10, fy + 3); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 3; k++) { const by = y - 26 - ((now / 20 + k * 15) % 40); g.beginPath(); g.arc(x + 30, by, 1.6, 0, 7); g.fill(); } }
  else if (id === 'konsul') { sh(36); rr(g, x - 34, y - 70, 68, 70, 6, 'rgba(178,235,242,.55)', '#00897b', 2); rr(g, x - 34, y - 82, 68, 14, 4, '#00897b'); txt(g, 'KONSULTASI', x, y - 75, 7.5, '#fff'); rr(g, x - 18, y - 30, 36, 6, 2, '#8d6e63'); rr(g, x - 6, y - 24, 12, 18, 3, '#455a64'); emoji(g, '🩺', x, y - 46, 16); }
  else if (id === 'robot') { sh(20); rr(g, x - 14, y - 46, 28, 40, 8, '#eceff1', '#90a4ae', 1.5); rr(g, x - 16, y - 70, 32, 24, 8, '#fafafa', '#90a4ae', 1.5); rr(g, x - 11, y - 65, 22, 13, 4, '#263238'); const bl = Math.sin(now / 400) > 0.95; g.fillStyle = '#18ffff'; g.fillRect(x - 7, y - 61, 4, bl ? 1 : 4); g.fillRect(x + 3, y - 61, 4, bl ? 1 : 4); rr(g, x - 8, y - 36, 16, 10, 2, '#4fc3f7'); txt(g, 'Rp', x, y - 31, 6, '#fff'); g.fillStyle = '#90a4ae'; g.fillRect(x - 1, y - 76, 2, 6); g.fillStyle = '#e53935'; g.beginPath(); g.arc(x, y - 77, 2.5, 0, 7); g.fill(); }
  else if (id === 'pijat') { sh(34); rr(g, x - 26, y - 22, 52, 20, 8, '#3e2723'); rr(g, x - 22, y - 58, 30, 40, 10, '#5d4037'); rr(g, x + 4, y - 30, 26, 10, 5, '#6d4c41'); txt(g, '💆 PIJAT', x, y - 66, 8, '#5d4037'); }
  else if (id === 'anak') { sh(44); rr(g, x - 44, y - 12, 88, 12, 4, '#81d4fa'); [['#ef5350', -30], ['#ffd54f', -14], ['#66bb6a', 2]].forEach(([c, dx]) => rr(g, x + dx, y - 26, 14, 14, 2, c)); g.strokeStyle = '#ff7043'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 18, y - 40); g.quadraticCurveTo(x + 34, y - 30, x + 40, y - 10); g.stroke(); g.fillStyle = '#ff7043'; g.fillRect(x + 14, y - 44, 6, 32); txt(g, 'KIDS CORNER', x, y - 50, 7.5, '#e65100'); }
  else if (id === 'photobooth') { sh(30); rr(g, x - 28, y - 80, 56, 80, 4, '#ad1457'); rr(g, x - 22, y - 66, 44, 58, 3, '#f8bbd0'); g.fillStyle = '#880e4f'; for (let k = 0; k < 4; k++) g.fillRect(x - 22 + k * 11, y - 66, 5, 58); rr(g, x - 28, y - 92, 56, 14, 4, '#212121'); txt(g, '📸 FOTO', x, y - 85, 8, '#fff'); if (Math.sin(now / 700) > 0.97) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x - 28, y - 80, 56, 80); } }
  else if (id === 'musiman') { const s = seasons()[0]; if (!s || s.id === 'natal' || s.id === 'flu') { sh(20); poly(g, [[x, y - 78], [x - 22, y - 26], [x + 22, y - 26]], '#2e7d32'); poly(g, [[x, y - 92], [x - 16, y - 52], [x + 16, y - 52]], '#388e3c'); g.fillStyle = '#6d4c41'; g.fillRect(x - 4, y - 26, 8, 12); emoji(g, '⭐', x, y - 94, 14); ['#e53935', '#fdd835', '#1e88e5'].forEach((c, k) => { g.fillStyle = Math.sin(now / 300 + k) > 0 ? c : '#fff'; g.beginPath(); g.arc(x - 10 + k * 10, y - 40 - k * 10, 3, 0, 7); g.fill(); }); } else { sh(18); rr(g, x - 16, y - 40, 32, 34, 6, '#6d4c41'); g.fillStyle = '#d7ccc8'; g.beginPath(); g.ellipse(x, y - 40, 16, 5, 0, 0, 7); g.fill(); emoji(g, s.icon, x, y - 56, 18); } }
  else if (id === 'lounge') { sh(46); rr(g, x - 46, y - 30, 92, 26, 8, '#00897b'); rr(g, x - 46, y - 46, 92, 18, 8, '#26a69a'); rr(g, x - 20, y - 76, 40, 24, 3, '#263238'); rr(g, x - 17, y - 73, 34, 18, 2, '#80cbc4'); txt(g, 'ANTRIAN 07', x, y - 64, 6.5, '#004d40'); }
  else if (id === 'kopi') { sh(32); rr(g, x - 30, y - 34, 60, 30, 4, '#8d6e63'); rr(g, x - 32, y - 40, 64, 8, 3, '#5d4037'); emoji(g, '🍵', x - 10, y - 48, 16); emoji(g, '☕', x + 12, y - 48, 14); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; for (let k = 0; k < 2; k++) { g.beginPath(); const sy = y - 60 - ((now / 30 + k * 10) % 16); g.moveTo(x - 10 + k * 22, sy); g.quadraticCurveTo(x - 6 + k * 22, sy - 5, x - 10 + k * 22, sy - 10); g.stroke(); } txt(g, 'TEH & KOPI', x, y - 20, 7.5, '#fff'); }
  else if (id === 'kipas') { sh(18); g.fillStyle = '#90a4ae'; g.fillRect(x - 2, y - 60, 4, 56); rr(g, x - 14, y - 6, 28, 6, 3, '#607d8b'); g.save(); g.translate(x, y - 66); g.rotate(now / 80); g.fillStyle = '#4fc3f7'; for (let k = 0; k < 3; k++) { g.rotate(2.09); g.beginPath(); g.ellipse(0, -9, 5, 9, 0, 0, 7); g.fill(); } g.restore(); g.strokeStyle = '#78909c'; g.lineWidth = 1; g.beginPath(); g.arc(x, y - 66, 18, 0, 7); g.stroke(); g.fillStyle = 'rgba(225,245,254,.6)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + 20 + ((now / 10 + k * 13) % 50), y - 66 + Math.sin(now / 200 + k) * 6, 3, 0, 7); g.fill(); } }
  else if (id === 'kiosk') { sh(20); rr(g, x - 8, y - 40, 16, 36, 3, '#37474f'); rr(g, x - 20, y - 80, 40, 42, 5, '#263238'); rr(g, x - 16, y - 76, 32, 32, 3, `hsl(${(now / 20) % 360},70%,55%)`); txt(g, 'SELF', x, y - 66, 7, '#fff'); txt(g, 'ORDER', x, y - 56, 7, '#fff'); }
  else if (id === 'gazebo') { sh(46); g.fillStyle = '#8d6e63'; g.fillRect(x - 36, y - 60, 5, 58); g.fillRect(x + 31, y - 60, 5, 58); poly(g, [[x - 50, y - 58], [x + 50, y - 58], [x + 30, y - 84], [x - 30, y - 84]], '#a1887f'); g.fillStyle = '#6d4c41'; for (let k = 0; k < 8; k++) g.fillRect(x - 46 + k * 12, y - 60, 2, 6); rr(g, x - 30, y - 22, 60, 10, 3, '#bcaaa4'); emoji(g, '🌺', x - 20, y - 30, 12); emoji(g, '🌸', x + 20, y - 30, 12); }
}
function drawBranchProp(now) { // dekor gratis khas tiap lokasi (kanan bawah)
  const env = locStyle().env, x = 1236, y = 566, g = ctx; if (!isBranch()) return;
  g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(x, y, 22, 5, 0, 0, 7); g.fill();
  if (env === 'mall') { rr(g, x - 12, y - 18, 24, 18, 3, '#8d6e63'); tree(g, x, y - 16, 16, '#2e7d32'); }
  else if (env === 'rs') { g.strokeStyle = '#455a64'; g.lineWidth = 2.5; g.beginPath(); g.arc(x - 8, y - 10, 10, 0, 7); g.stroke(); g.beginPath(); g.arc(x + 10, y - 5, 5, 0, 7); g.stroke(); rr(g, x - 14, y - 34, 22, 6, 2, '#1565c0'); rr(g, x - 16, y - 54, 6, 24, 2, '#1565c0'); txt(g, '♿', x + 12, y - 40, 12, '#1565c0'); }
  else if (env === 'bdg') { rr(g, x - 20, y - 16, 40, 6, 2, '#8d6e63'); g.fillStyle = '#6d4c41'; g.fillRect(x - 18, y - 10, 3, 10); g.fillRect(x + 15, y - 10, 3, 10); pine(g, x + 4, y - 14, 30, '#2e7d32'); }
  else if (env === 'sby') { g.fillStyle = '#90a4ae'; g.fillRect(x - 2, y - 50, 4, 48); g.save(); g.translate(x, y - 56); g.rotate(now / 60); g.fillStyle = '#ff8a65'; for (let k = 0; k < 3; k++) { g.rotate(2.09); g.beginPath(); g.ellipse(0, -8, 4, 8, 0, 0, 7); g.fill(); } g.restore(); g.strokeStyle = '#78909c'; g.beginPath(); g.arc(x, y - 56, 15, 0, 7); g.stroke(); }
  else if (env === 'jkt') { rr(g, x - 10, y - 22, 20, 22, 3, '#90a4ae'); tree(g, x, y - 20, 12, '#558b2f'); rr(g, x - 26, y - 80, 52, 16, 4, '#263238'); txt(g, '🚇 MRT 200m', x, y - 72, 7, '#ffd54f'); }
  else if (env === 'bali') { rr(g, x - 10, y - 16, 20, 16, 4, '#a1887f'); tree(g, x, y - 14, 12, '#43a047'); emoji(g, '🌺', x - 6, y - 36, 12); g.save(); g.translate(x + 22, y); g.rotate(-0.2); rr(g, -5, -48, 10, 48, 5, '#29b6f6'); g.restore(); }
}
function drawImpulseRack(g) {
  const x = 1252, y = 478; g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x, y, 18, 4, 0, 0, 7); g.fill();
  g.fillStyle = '#9e9e9e'; g.fillRect(x - 1.5, y - 74, 3, 72); rr(g, x - 16, y - 82, 32, 12, 4, '#ef6c00'); txt(g, 'IMPULS', x, y - 76, 6.5, '#fff');
  const prods = D.products.filter(p => p.cat === 'impuls');
  for (let r = 0; r < 3; r++) { const yy = y - 58 + r * 18; g.fillStyle = '#bdbdbd'; g.fillRect(x - 15, yy, 30, 2); for (let k = 0; k < 3; k++) { const p = prods[(r * 3 + k) % prods.length]; if (qty(p.id) > 0) { const L = look(p.id); A.product(g, L[0] === 'bottle' || L[0] === 'tube' ? L[0] : 'box', L[1], x - 10 + k * 10, yy, 11); } } }
}

// ---------- v5.3 UI: switcher cabang, omset per toko, hub ringkas, interior 💎, tur, hadiah ----------
function scaleSim(r, f) { return Object.assign({}, r, { rev: Math.round(r.rev * f), gross: r.gross * f, rent: Math.round(r.rent * f), sal: Math.round(r.sal * f), profit: Math.round(r.profit * f) }); }
function impulseGrab(c) {
  if (!S.impulse || c.type !== 'shop' || c.impTried) return; c.impTried = true; if (Math.random() >= D.impulseRack.chance) return;
  const ids = D.products.filter(p => p.cat === 'impuls' && qty(p.id) - expiredQty(p.id) > 0); if (!ids.length) return;
  const p = pick(ids), exp = take(p.id, 1); c.items.push({ id: p.id, exp, imp: true }); float(1250, 380, '🍬 +1 impuls', '#ef6c00');
}
function showTrans(id) {
  const el = $('#trans'); if (!el) return; const l = locById(id);
  el.innerHTML = `<div><div class="ti">${l.icon}</div><b>${esc(storeName(id))}</b><div class="muted2">${esc(l.city)} · ${esc((D.localCrowd[baseId(id)] || { label: 'pelanggan setia' }).label)}</div></div>`;
  el.style.background = (locStyle(id).accent || '#0b7a5a') + 'ee'; el.classList.add('on');
}
function hideTrans() { const el = $('#trans'); if (el) el.classList.remove('on'); }
// ---- bar cabang (kiri atas) ----
let brbarKey = '';
function renderBrbar() {
  const bar = $('#brbar'); if (!bar || !S || !S.hq) return; const H = HQ(), ids = Object.keys(H.br);
  const key = [H.cur, ids.join(','), S.apotekName, ids.map(id => H.br[id].customName || '').join(','), (H.rival || {}).id, $('#brpop') && !$('#brpop').classList.contains('hidden')].join('|'); if (key === brbarKey) return; brbarKey = key;
  bar.classList.toggle('hidden', ids.length < 2);
  bar.innerHTML = `<button id="brcur" style="background:${locStyle().accent || '#0b7a5a'}">${storeIcon(H.cur)} ${esc(storeName(H.cur))} ▾</button>`;
  $('#brcur').onclick = e => { e.stopPropagation(); toggleBrpop(); };
}
function toggleBrpop(force) {
  const pop = $('#brpop'), H = HQ(); const show = force !== undefined ? force : pop.classList.contains('hidden');
  if (!show) { pop.classList.add('hidden'); return; }
  const ids = Object.keys(H.br), q = (toggleBrpop.q || '').toLowerCase();
  pop.innerHTML = (ids.length > 5 ? `<input id="brq" placeholder="🔎 Cari cabang…" value="${esc(toggleBrpop.q || '')}">` : '') + '<div class="brl">' + ids.filter(id => !q || storeName(id).toLowerCase().includes(q) || (locById(id).city || '').toLowerCase().includes(q)).map(id => { const o = storeOmset(id), cur = id === H.cur; return `<button data-sw="${id}" class="${cur ? 'on' : ''}"><span>${storeIcon(id)} <b>${esc(storeName(id))}</b>${H.rival && H.rival.id === id ? ' 👑' : ''}</span><small>${cur ? '📍 sedang dimainkan' : autoLbl(id)} · hari ini ${rpShort(o.today)} · bln ${rpShort(o.month)}</small></button>`; }).join('') + `</div><button data-sw="__auto" class="hqb">👔 Manajer & toko otomatis</button><button data-sw="__hq" class="hqb">🏛️ Kelola cabang & buka cabang baru</button>`;
  pop.classList.remove('hidden'); const qi = $('#brq'); if (qi) { qi.oninput = () => { toggleBrpop.q = qi.value; toggleBrpop(true); const q2 = $('#brq'); q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); }; qi.onpointerdown = e => e.stopPropagation(); }
  $$('#brpop [data-sw]').forEach(b => b.onclick = e => { e.stopPropagation(); pop.classList.add('hidden'); SFX.click(); const id = b.dataset.sw; if (id === '__hq') return openHQ('cabang'); if (id === '__auto') return openAuto(); if (id !== H.cur) switchStore(id); });
}
document.addEventListener('pointerdown', e => { const pop = $('#brpop'); if (pop && !pop.classList.contains('hidden') && !pop.contains(e.target) && e.target.id !== 'brcur') pop.classList.add('hidden'); });
function omsetHTML() {
  const H = HQ(), o = storeOmset(H.cur), multi = Object.keys(H.br).length > 1, a = allOmset();
  return `<span class="om1">${storeIcon(H.cur)} ${multi ? esc(BR_TAG[H.cur] || 'Pusat') : 'Toko'} <b>${rpShort(o.today)}</b><i>hari ini</i> <b>${rpShort(o.month)}</b><i>bln</i></span>${multi ? `<span class="om2">Σ semua <b>${rpShort(a.today)}</b><i>hr</i> <b>${rpShort(a.month)}</b><i>bln</i></span>` : ''}`;
}
// ---- hub menu ----
function nextActions() {
  const H = HQ(), out = [], low = D.products.filter(p => unlockedCats().includes(p.cat) && qty(p.id) - expiredQty(p.id) < 4).length;
  if (H.evt.pending) out.push(['🎪', 'Putuskan event yang menunggu', () => showEvent()]);
  if (H.tOffer) out.push(['📦', `Tawaran tender dari ${esc(H.tOffer.client)}`, () => openHQ('event')]);
  if (giftInboxN) out.push(['🎁', `${giftInboxN} hadiah menunggu diklaim`, () => openGiftInbox()]);
  if (D.products.some(p => expiredQty(p.id) > 0)) out.push(['🗑️', 'Buang produk kedaluwarsa (wajib)', () => openStock()]);
  if (low) out.push(['📦', `${low} produk hampir habis → restock`, () => openStock()]);
  if (S.level >= 3 && !Object.values(S.comp.own).some(v => v > 0)) out.push(['🧑‍⚕️', 'Rekrut Asisten Magang agar kasir jalan sendiri', () => openSPG('apoteker')]);
  if (S.shelves < D.maxShelves && S.cash > cashCost(shelfCost()) * 1.5) out.push(['🗄️', 'Kas cukup — tambah rak baru', () => openUpgrade('rak')]);
  if (!S.impulse && S.level >= 3 && S.cash > D.impulseRack.cost * 2) out.push(['🍬', 'Pasang Rak Impuls di samping kasir', () => openUpgrade('rak')]);
  const canBr = D.locations.some(l => !H.br[l.id] && !l.dia && S.level >= locMinLevel(l) && branchesOpen().length < branchSlots() && S.cash >= cashCost(locCost(l)));
  if (canBr) out.push(['🏬', 'Kas cukup untuk membuka cabang baru', () => openHQ('cabang')]);
  if (S.cash > 40000000 && invValue() < S.cash * 0.2) out.push(['📈', 'Kas menganggur besar — coba investasi', () => openHQ('keuangan')]);
  if (isBranch() && curBr().goal && !curBr().goal.done) { const g = curBr().goal; out.push(['🏁', `Target minggu ini ${rpShort(goalProg(H.cur))} / ${rpShort(g.target)}`, () => openHQ('cabang', H.cur)]); }
  return out.slice(0, 3);
}
function recoHTML() { const a = nextActions(); if (!a.length) return ''; return `<div class="reco"><b>💡 Saran langkah berikutnya</b>${a.map((x, i) => `<button class="btn sec small" data-reco="${i}">${x[0]} ${x[1]}</button>`).join('')}</div>`; }
function bindReco() { const a = nextActions(); $$('[data-reco]').forEach(b => b.onclick = () => { SFX.click(); a[+b.dataset.reco][2](); }); }
function hubCard(icon, title, desc, id, badge) { return `<button class="hubc" data-hub="${id}"><span class="hi">${icon}</span><b>${title}</b>${badge ? `<span class="hbad">${badge}</span>` : ''}<small>${desc}</small></button>`; }
function openToko() {
  const dl = delivery.orders.filter(o => !o.done).length, ms = day.missions.filter(m => m.done).length;
  modal(`<h2>🏪 Toko — ${esc(storeName())}</h2>${recoHTML()}<div class="hubg">
    ${hubCard('📦', 'Restok Semua', 'Isi semua rak sekali ketuk (💎 instan / kas)', 'stok')}
    ${hubCard('🛠️', 'Upgrade & Rak', `Rak ${S.shelves}/${D.maxShelves}, rak impuls, tema, kendaraan, merchandise`, 'upgrade')}
    ${hubCard('🛒', 'Pesanan Online', 'TokoHijau · TikTak Shop · Shoppa', 'online', mpPending() || '')}
    ${hubCard('🧾', 'Kasir', `${S.kas.n}/${D.kasir.max} kasir · antrean terpendek`, 'kasir')}
    ${hubCard('🛵', 'Antar Pesanan', 'Pesanan antar hari ini', 'antar', dl || '')}
    ${hubCard('🎯', 'Misi Harian', 'Tiga misi + hadiah', 'misi', `${ms}/3`)}
    ${hubCard('🛋️', 'Interior 💎', 'Dekor eksklusif + bonus kecil', 'interior')}
    ${hubCard('📍', 'Ulasan', 'Balas ulasan pelanggan', 'ulasan')}</div><div class="row end">${closeBtn()}</div>`);
  bindReco(); bindClose();
  $$('[data-hub]').forEach(b => b.onclick = () => { SFX.click(); ({ stok: () => openStock(), upgrade: () => openUpgrade(), online: () => openOnline(), seru: openSeru, kasir: openKasirs, antar: openDelivery, misi: openMissions, interior: () => openInterior(), ulasan: () => openReviews() })[b.dataset.hub](); });
}
function openProfilHub() {
  modal(`<h2>👤 Profil & Peringkat</h2><div class="hubg">
    ${hubCard('🪪', 'Profil, Bingkai & Kode', 'Kode pemain untuk menerima hadiah', 'prof')}
    ${hubCard('🏆', 'Peringkat Bulanan', 'Omset bulan ini vs pemain lain', 'rank')}
    ${hubCard('🏅', 'Prestasi', 'Lencana & hadiah sekali', 'ach')}
    ${hubCard('🎁', 'Kirim Hadiah', 'Kirim 💎 / kas ke teman', 'gift')}
    ${hubCard('📬', 'Kotak Hadiah', 'Klaim hadiah dari teman', 'inbox', giftInboxN || '')}
    ${hubCard('👫', 'Teman & Chat', 'Tambah teman, chat 1:1, intip apotek', 'teman', (unreadN() + reqInN()) || '')}
    ${hubCard('☰', 'Menu & Pengaturan', 'Akun, cara main, suara', 'menu')}</div><div class="row end">${closeBtn()}</div>`);
  bindClose(); $$('[data-hub]').forEach(b => b.onclick = () => { SFX.click(); ({ prof: openProfile, rank: openLeaderboard, ach: openAchievements, gift: () => openGiftSend(), inbox: () => openGiftInbox(), teman: () => openFriends(), menu: openMenu })[b.dataset.hub](); });
}
// ---- interior 💎 ----
function openInterior() {
  const H = HQ(), pays = {}, own = interiorOwnedAll(), n = own.size, next = D.albumRewards.find(r => !(S.album.got || []).includes(r.n));
  const cards = D.interior.map(it => {
    const mine = hasInt(it.id), wrong = it.loc && it.loc !== baseId(H.cur); if (!mine && !wrong) pays['in_' + it.id] = { dia: it.dia, ok: () => buyInterior(it.id) };
    const b = Object.entries(it.bonus).map(([k, v]) => ({ traffic: `🚶 pengunjung +${Math.round(v * 100)}%`, patience: `😌 sabar +${Math.round(v * 100)}%`, impulse: `🛒 beli impuls +${Math.round(v * 100)}%`, sales: `💰 kas penjualan +${(v * 100).toFixed(1)}%`, repDay: `⭐ reputasi +${v}/hari`, season: 'efek musim ×2' })[k]).join(' · ');
    return `<div class="card row prem ${mine ? 'got' : ''}"><span style="font-size:34px">${it.icon}</span><div style="flex:1"><b>${it.name}</b> ${it.loc ? `<span class="ptag">${storeIcon(it.loc)} KHUSUS ${esc(BR_TAG[it.loc] || 'PUSAT').toUpperCase()}</span>` : ''}<br><span class="muted" style="font-size:13px">${it.desc}<br>${b}${it.id === 'musiman' ? ' · dekor ikut musim (Natal, Ramadan, Lebaran)' : ''}</span></div>${mine ? '<span class="price">✅ Terpasang</span>' : wrong ? `<span class="muted">🔒 Hanya di cabang ${esc(locById(it.loc).name)}</span>` : diaBtn('in_' + it.id, it.dia)}</div>`;
  }).join('');
  modal(`<h2>🛋️ Interior Eksklusif 💎 <span class="muted" style="font-size:14px">· ${esc(storeName())} · 💎 ${S.diamonds.toLocaleString('id-ID')}</span></h2>
    <div class="card small">Dipasang <b>per toko</b> & langsung terlihat di lantai/dinding. <b>Hanya bisa dibeli dengan 💎</b> (tidak ada versi kas). Bonus kecil, tidak wajib untuk menang.</div>
    <div class="card"><b>📒 Album Interior</b> — ${n}/${D.interior.length} jenis dikoleksi di semua toko<div class="hbar wide"><div style="width:${n / D.interior.length * 100}%"></div></div><span class="muted" style="font-size:13px">${D.albumRewards.map(r => `${(S.album.got || []).includes(r.n) ? '✅' : '⬜'} ${r.n} item: ${r.title} (+${rpShort(r.cash)})`).join(' · ')}${next ? '' : ' · 🎉 Album lengkap!'}</span></div>
    <div class="grid">${cards}</div><div class="row end"><button class="btn sec" id="back">← Toko</button>${closeBtn()}</div>`, true);
  Object.values(pays).forEach(h => h.after = () => openInterior()); bindPay(pays); $('#back').onclick = openToko; bindClose();
}
// ---- upacara pembukaan & kunjungan pertama ----
function ceremony(id) {
  const l = locById(id), nm = storeName(id);
  modal(`<div class="cer"><div class="conf">${'🎉🎊✨🎈'.repeat(6).split('').filter(c => c.trim()).map((c, i) => `<span style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.15}s">${c}</span>`).join('')}</div>
    <h2>🎀 Peresmian ${esc(nm)}!</h2><div class="card center"><div style="font-size:60px">${l.icon}</div><b>${esc(l.name)}</b><br><span class="muted">${esc(l.desc)}</span>
    <div class="ribbon" id="rib"><span></span><span></span></div><div class="muted" style="font-size:13px">Kru baru: ${D.crewRoles.slice(0, 2).map(r => `${r.label} <b>${esc(crewName(r.id, id))}</b>`).join(' · ')}</div></div>
    <div class="row end"><button class="btn sec" id="later">Nanti</button><button class="btn gold" id="cut">✂️ Gunting pita & kunjungi</button></div></div>`);
  $('#later').onclick = () => openHQ('cabang', id);
  $('#cut').onclick = () => { $('#rib').classList.add('cut'); SFX.level(); setTimeout(() => { closeModal(); switchStore(id); }, 650); };
}
function firstVisit(id) {
  const l = locById(id), cr = D.localCrowd[baseId(id)], st = locStyle(id), cats = l.demand.map(c => (catById[c] || { name: c }).name.replace(' 💎', '')).join(', '), loc = D.categories.filter(c => c.loc && c.loc.includes(baseId(id)));
  modal(`<h2>${l.icon} Selamat datang di ${esc(storeName(id))}!</h2>
    <div class="card"><b>Suasana:</b> ${esc(st.mood || l.desc)}<br><b>Pelanggan khas:</b> ${esc(cr ? cr.label : 'campuran')} · <b>Paling dicari:</b> ${esc(cats || 'campuran')}${loc.length ? `<br><b>⭐ Asortimen lokal:</b> ${loc.map(c => esc(c.name)).join(', ')} (Upgrade → Atur Rak)` : ''}</div>${crewCards(id)}
    <div class="card small">💡 Tiap cabang punya stok, rak, interior & kru sendiri. Pindah toko kapan saja lewat tombol <b>📍</b> di kiri atas — jam tetap berjalan. Toko yang ditinggal berjalan otomatis (butuh manajer).</div>
    <div class="row end"><button class="btn" id="x">Mulai jualan!</button></div>`); bindClose();
}
// ---- tur singkat ----
const TOUR = [
  ['#toolbar [data-act="toko"]', '🏪 Toko: stok, upgrade rak, antar, misi & interior — semua kebutuhan toko di satu tempat.'],
  ['#toolbar [data-act="spg"]', '👥 Tim: rekrut apoteker pendamping & SPG. Tiap cabang punya kru berbeda.'],
  ['#toolbar [data-act="hq"]', '🏛️ Cabang & HQ: buka cabang, investasi, event & tender. Titik merah = ada yang menunggu.'],
  ['#toolbar [data-act="diamond"]', '💎 Toko 💎: Prime, fitur khusus & interior eksklusif.'],
  ['#toolbar [data-act="profil"]', '👤 Profil: peringkat, prestasi, kode pemain & kirim hadiah.'],
  ['#h-oms', '📊 Omset toko ini (hari ini & bulan ini) — terpisah dari total semua cabang dan dari kekayaan.'],
  ['#toolbar [data-act="lux"]', '🏎️ Aset Mewah: motor, mobil, kapal, villa & jet (kas + 💎). Kendaraan parkir di depan toko pusat.'],
  ['#toolbar [data-act="seru"]', '🎪 Seru: Meme Coin Lab (simulasi), maskot Punai, cuaca, Racik Obat, Ramuan Langka, album selebriti & rival mingguan.'],
  ['#brbar', '📍 Pindah cabang kapan saja di sini.']
];
function startTour(i = 0) {
  const ov = $('#tour'); if (!ov) return; const steps = TOUR.filter(([s]) => { const el = $(s); return el && !el.classList.contains('hidden') && el.offsetParent !== null; });
  if (i >= steps.length) { ov.classList.add('hidden'); S.tour53 = true; save(); return; }
  const [sel, text] = steps[i], el = $(sel), gr = $('#game').getBoundingClientRect(), r = el.getBoundingClientRect(), sc = gr.width / W;
  const x = (r.left - gr.left) / sc, y = (r.top - gr.top) / sc, w = r.width / sc, h = r.height / sc;
  ov.innerHTML = `<div class="hole" style="left:${x - 6}px;top:${y - 6}px;width:${w + 12}px;height:${h + 12}px"></div><div class="tip" style="left:${Math.max(10, Math.min(W - 430, x + w / 2 - 210))}px;${y > H / 2 ? `top:${y - 150}px` : `top:${y + h + 18}px`}"><div>${text}</div><div class="row end"><button class="btn sec small" id="tskip">Lewati</button><button class="btn small" id="tnext">${i + 1 < steps.length ? 'Lanjut ▶' : 'Selesai ✓'}</button></div></div>`;
  ov.classList.remove('hidden'); $('#tnext').onclick = () => startTour(i + 1); $('#tskip').onclick = () => startTour(99);
}
function openHelp() {
  modal(`<h2>❓ Bantuan cepat</h2><div class="card"><ul style="margin:0;padding-left:18px">
    <li>🧺 Ketuk <b>Kasir</b> saat ada antrean; 📄💬 ketuk <b>Meja Apoteker</b> untuk resep & keluhan.</li>
    <li>📦 Restock sebelum rak kosong; buang barang kedaluwarsa (FEFO).</li>
    <li>📍 Pindah cabang kapan saja lewat tombol kiri atas; cabang lain jalan otomatis bila ada manajer.</li>
    <li>📊 HUD kanan atas: omset <b>toko ini</b> (hari ini · bulan ini) lalu <b>Σ semua toko</b>. Kekayaan bersih ada di 🏛️ HQ.</li>
    <li>⏳ Event & tender bisa ditunda dengan <b>Nanti</b>.</li></ul></div>${recoHTML()}
    <div class="row end"><button class="btn sec" id="tour1">🧭 Tur singkat</button>${closeBtn()}</div>`);
  bindReco(); bindClose(); $('#tour1').onclick = () => { closeModal(); setTimeout(() => startTour(0), 50); };
}
// ---- hadiah antar pemain ----
let giftInboxN = 0, giftCache = [];
const GIFT_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function playerCode(uid, salt = 0) { let h = 2166136261 ^ salt; for (const ch of String(uid)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } let s = '', x = h; for (let i = 0; i < 6; i++) { s += GIFT_ALPHA[x % 32]; x = (Math.floor(x / 32) ^ Math.imul(i + 7, 2654435761)) >>> 0; } return s; }
const giftOnline = () => session && session.kind === 'user' && BK && BK.gift && BK.mode !== 'local';
async function registerCode() {
  if (!giftOnline()) return; const u = BK.currentUser(); if (!u) return;
  const order = [...new Set([S.gift.salt | 0, 0, 1, 2, 3])];
  for (const salt of order) { const code = playerCode(u.uid, salt);
    try { const ex = await BK.gift.getCode(code); if (ex && ex.uid !== u.uid) continue;
      if (!ex || ex.apotekName !== S.apotekName || ex.name !== (S.playerName || 'Apoteker').slice(0, 24)) await BK.gift.setCode(code, { uid: u.uid, apotekName: (S.apotekName || 'Apotek').slice(0, 24), name: (S.playerName || 'Apoteker').slice(0, 24) });
      S.gift.code = code; S.gift.salt = salt; save(); return code; } catch (e) { console.warn('kode pemain', e && (e.code || e.message)); return null; } }
}
async function refreshInbox() { if (!giftOnline()) return []; try { giftCache = await BK.gift.inbox(session.uid); giftCache.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); giftInboxN = giftCache.length; } catch (e) { console.warn('inbox', e && (e.code || e.message)); } return giftCache; }
function giftDayReset() { const d = wibDate(); if (S.gift.d !== d) Object.assign(S.gift, { d, n: 0, dia: 0, cash: 0 }); if (S.gift.rd !== d) Object.assign(S.gift, { rd: d, rdia: 0 }); }
function giftBlock() { // alasan tidak boleh mengirim (anti-penyalahgunaan)
  if (!giftOnline()) return 'Kirim hadiah butuh akun online (Menu → Daftar / Masuk).';
  const u = BK.currentUser(), G = D.gift; if (!u) return 'Masuk dulu.';
  if (!u.emailVerified) return 'Verifikasi email dulu (Profil → Kirim ulang verifikasi).';
  if (S.level < G.minLevel) return `Butuh Level ${G.minLevel} (kamu Lv ${S.level}).`;
  const age = (Date.now() - (u.createdAt || Date.now())) / 864e5; if (age < G.minAgeDays) return `Akun harus berumur ≥ ${G.minAgeDays} hari (sekarang ${age.toFixed(1)} hari).`;
  giftDayReset(); if (S.gift.n >= G.maxPerDay) return `Batas ${G.maxPerDay} hadiah per hari tercapai — coba lagi besok.`;
  return '';
}
function openGiftSend(pre = {}) {
  const G = D.gift, blk = giftBlock(); giftDayReset();
  modal(`<h2>🎁 Kirim Hadiah</h2>
    <div class="card small">Kirim 💎 atau kas ke pemain lain lewat <b>kode pemain</b> (di Profil mereka) atau nama apotek. Biaya layanan <b>${G.fee * 100}%</b> ditanggung pengirim. Batas harian: ${G.maxPerDay}× kirim, ${G.maxDiaDay} 💎 & ${rpShort(G.maxCashDay)} terkirim; penerima maks ${G.maxRecvDiaDay} 💎/hari. Syarat: Lv ${G.minLevel}+, email terverifikasi, akun ≥ ${G.minAgeDays} hari.</div>
    ${blk ? `<div class="demo">🔒 ${esc(blk)}</div>` : ''}
    <div class="card"><div class="row"><input id="gq" maxlength="24" placeholder="Kode pemain (6 huruf) atau nama apotek" value="${esc(pre.q || '')}" style="flex:1"><button class="btn small" id="gfind" ${blk ? 'disabled' : ''}>🔎 Cari</button></div><div id="gres" class="muted" style="margin-top:6px">${pre.res || ''}</div></div>
    <div class="card"><div class="row"><label><input type="radio" name="gt" value="diamond" checked> 💎 Permata</label><label><input type="radio" name="gt" value="cash"> 💰 Kas</label><input id="gamt" type="number" min="1" style="width:140px" placeholder="Jumlah"><span id="gsum" class="muted"></span></div>
      <input id="gmsg" maxlength="${G.msgMax}" placeholder="Pesan singkat (opsional, maks ${G.msgMax} huruf)" style="width:100%;margin-top:6px"></div>
    <div class="row end"><span id="gerr" class="muted"></span><button class="btn sec" id="back">← Profil</button><button class="btn gold" id="gsend" disabled>🎁 Kirim</button></div>`);
  let target = null; const typeOf = () => ($$('[name=gt]').find(r => r.checked) || {}).value || 'diamond';
  const calc = () => { const t = typeOf(), a = Math.floor(+$('#gamt').value || 0), fee = t === 'diamond' ? Math.ceil(a * G.fee) : Math.round(a * G.fee); $('#gsum').textContent = a > 0 ? `Kamu bayar ${t === 'diamond' ? a + fee + ' 💎' : rp(a + fee)} (biaya ${t === 'diamond' ? fee + ' 💎' : rp(fee)}) · teman terima ${t === 'diamond' ? a + ' 💎' : rp(a)}` : `${t === 'diamond' ? `${G.minDia}–${G.maxDia} 💎` : `${rpShort(G.minCash)}–${rpShort(G.maxCash)}`}`; $('#gsend').disabled = !!blk || !target || a <= 0; return { t, a, fee }; };
  $$('[name=gt]').forEach(r => r.onchange = calc); $('#gamt').oninput = calc; calc();
  $('#back').onclick = openProfilHub;
  $('#gfind').onclick = async () => {
    const q = $('#gq').value.trim(); if (!q) return; $('#gres').textContent = '⏳ Mencari…'; target = null; calc();
    try { let list = []; const up = q.toUpperCase(); if (/^[A-Z0-9]{6}$/.test(up)) { const r = await BK.gift.getCode(up); if (r) list = [r]; } if (!list.length) list = await BK.gift.findApotek(q);
      list = list.filter(x => x.uid !== session.uid);
      if (!list.length) { $('#gres').textContent = 'Tidak ditemukan (atau itu akunmu sendiri).'; return; }
      $('#gres').innerHTML = list.map((x, i) => `<label class="card small row"><input type="radio" name="gto" value="${i}" ${i ? '' : 'checked'}> 🏪 <b>${esc(x.apotekName)}</b> · ${esc(x.name || '')} · kode <b>${esc(x.code)}</b></label>`).join('');
      target = list[0]; $$('[name=gto]').forEach(r => r.onchange = () => { target = list[+r.value]; }); calc();
    } catch (e) { $('#gres').textContent = '⚠️ Gagal mencari: ' + (e && (e.code || e.message)); }
  };
  $('#gsend').onclick = async () => {
    const { t, a, fee } = calc(), err = m => { $('#gerr').textContent = '⚠️ ' + m; SFX.err(); };
    const b2 = giftBlock(); if (b2) return err(b2); if (!target || target.uid === session.uid) return err('Pilih penerima lain.');
    const msg = $('#gmsg').value.replace(/\s+/g, ' ').trim().slice(0, G.msgMax);
    if (t === 'diamond') { if (a < G.minDia || a > G.maxDia) return err(`Jumlah ${G.minDia}–${G.maxDia} 💎.`); if (S.gift.dia + a > G.maxDiaDay) return err(`Sisa batas hari ini ${G.maxDiaDay - S.gift.dia} 💎.`); if (S.diamonds < a + fee) return err('💎 tidak cukup.'); }
    else { if (a < G.minCash || a > G.maxCash) return err(`Jumlah ${rpShort(G.minCash)}–${rpShort(G.maxCash)}.`); if (S.gift.cash + a > G.maxCashDay) return err(`Sisa batas hari ini ${rp(G.maxCashDay - S.gift.cash)}.`); if (S.cash < a + fee) return err('Kas tidak cukup.'); }
    $('#gsend').disabled = true; $('#gerr').textContent = '⏳ Mengirim…';
    // potong saldo lokal dulu → kirim → kembalikan bila gagal
    if (t === 'diamond') S.diamonds -= a + fee; else S.cash -= a + fee; S.gift.n++; if (t === 'diamond') S.gift.dia += a; else S.gift.cash += a; save();
    try {
      const id = await BK.gift.send({ from: session.uid, to: target.uid, type: t, amount: a, msg, fromName: (S.playerName || 'Apoteker').slice(0, 24), fromApotek: (S.apotekName || 'Apotek').slice(0, 24), fromCode: S.gift.code || '' });
      S.gift.log.unshift({ id, to: target.apotekName, t, a, d: wibDate() }); S.gift.log = S.gift.log.slice(0, 10); save(); cloudSave(true); SFX.level();
      modal(`<h2>🎁 Hadiah terkirim!</h2><div class="card center"><div style="font-size:54px">${t === 'diamond' ? '💎' : '💰'}</div><b>${t === 'diamond' ? a + ' 💎' : rp(a)}</b> untuk <b>${esc(target.apotekName)}</b>${msg ? `<br>“${esc(msg)}”` : ''}<br><span class="muted">Biaya layanan ${t === 'diamond' ? fee + ' 💎' : rp(fee)}. Penerima mengklaim dari Kotak Hadiah.</span></div><div class="row end"><button class="btn" id="x">OK</button></div>`); bindClose();
    } catch (e) {
      if (t === 'diamond') S.diamonds += a + fee; else S.cash += a + fee; S.gift.n--; if (t === 'diamond') S.gift.dia -= a; else S.gift.cash -= a; save();
      err('Gagal mengirim (saldo dikembalikan): ' + (e && (e.code || e.message))); $('#gsend').disabled = false;
    }
  };
}
async function openGiftInbox() {
  if (!giftOnline()) { modal(`<h2>📬 Kotak Hadiah</h2><div class="demo">Butuh akun online (Menu → Daftar / Masuk).</div><div class="row end">${closeBtn()}</div>`); return bindClose(); }
  modal(`<h2>📬 Kotak Hadiah</h2><div class="muted">⏳ Memuat…</div>`); const list = await refreshInbox(); giftDayReset();
  const G = D.gift, left = G.maxRecvDiaDay - S.gift.rdia;
  modal(`<h2>📬 Kotak Hadiah <span class="muted" style="font-size:14px">· kodemu <b>${esc(S.gift.code || '…')}</b></span></h2>
    <div class="card small">Hadiah 💎 yang bisa diklaim hari ini: sisa <b>${Math.max(0, left)} 💎</b> (maks ${G.maxRecvDiaDay}/hari). Hadiah lain tetap aman di sini sampai besok.</div>
    ${list.length ? `<div class="grid">${list.map((g, i) => `<div class="card row"><span style="font-size:34px">${g.type === 'diamond' ? '💎' : '💰'}</span><div style="flex:1"><b>${g.type === 'diamond' ? g.amount + ' 💎' : rp(g.amount)}</b> dari 🏪 <b>${esc(g.fromApotek || '?')}</b> (${esc(g.fromName || '')}${g.fromCode ? ' · ' + esc(g.fromCode) : ''})<br><span class="muted">${g.msg ? '“' + esc(g.msg) + '”' : 'tanpa pesan'} · ${g.createdAt ? new Date(g.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' : ''}</span></div><button class="btn gold small" data-claim="${i}" ${g.type === 'diamond' && g.amount > left ? 'disabled' : ''}>${g.type === 'diamond' && g.amount > left ? 'Besok' : '🎁 Klaim'}</button></div>`).join('')}</div>` : '<div class="card center muted">Belum ada hadiah. Bagikan kode pemainmu ke teman!</div>'}
    <div class="row end"><button class="btn sec" id="back">← Profil</button>${closeBtn()}</div>`);
  $('#back').onclick = openProfilHub; bindClose();
  $$('[data-claim]').forEach(b => b.onclick = async () => {
    const g = list[+b.dataset.claim]; giftDayReset(); if (g.type === 'diamond' && S.gift.rdia + g.amount > G.maxRecvDiaDay) return SFX.err();
    b.disabled = true; b.textContent = '⏳';
    try { const d = await BK.gift.claim(g.id); const amt = Math.max(0, Math.floor(+d.amount || 0)), typ = d.type;
      if (typ === 'diamond') { const ok = Math.min(amt, D.gift.maxDia); S.diamonds += ok; S.gift.rdia += ok; } else if (typ === 'cash') S.cash += Math.min(amt, D.gift.maxCash);
      save(); cloudSave(true); SFX.level(); float(640, 300, `🎁 +${typ === 'diamond' ? amt + ' 💎' : rp(amt)} dari ${d.fromApotek || 'teman'}`, '#7b1fa2'); openGiftInbox();
    } catch (e) { b.textContent = '⚠️'; console.warn('klaim', e && (e.code || e.message)); setTimeout(openGiftInbox, 900); }
  });
}

// ---------- v5.3: helper HQ, rak impuls, HUD, TOKO ASET MEWAH & garasi ----------
function omsetTable() {
  const H = HQ(), ids = Object.keys(H.br), a = allOmset();
  return `<div class="card"><b>🧾 Omset per toko</b> <span class="muted" style="font-size:12px">(penjualan, bukan kekayaan; bulan = bulan kalender WIB)</span><table class="rep small">${ids.map(id => { const o = storeOmset(id); return `<tr><td>${storeIcon(id)} ${esc(storeName(id))}${id === H.cur ? ' 📍' : ''}</td><td>hari ini ${rp(o.today)}</td><td>bulan ini ${rp(o.month)}</td></tr>`; }).join('')}<tr><td><b>Σ Semua toko</b></td><td><b>${rp(a.today)}</b></td><td><b>${rp(a.month)}</b></td></tr></table></div>`;
}
function goalLine(id) {
  const H = HQ(), b = H.br[id], g = b.goal; if (!g) return ''; const p = Math.max(0, goalProg(id));
  return `<div style="font-size:12.5px;margin-top:4px">🏁 Target minggu ${g.wk}: <b>${rpShort(Math.min(p, g.target))}</b> / ${rpShort(g.target)} ${g.done ? '✅' : `· hadiah ${rpShort(g.target * D.branchGoal.reward)}`}${H.rival && H.rival.id === id ? ' · 👑 cabang terbaik minggu lalu' : ''}<div class="hbar wide"><div style="width:${Math.min(100, p / g.target * 100)}%"></div></div></div>`;
}
function extraBranches(l, pays) {
  const H = HQ(); if (!H.br[l.id] || l.id === 'pusat') return '';
  const inst = Object.keys(H.br).filter(k => baseId(k) === l.id && k !== l.id);
  let n = 2; while (H.br[`${l.id}_${n}`]) n++; const nid = `${l.id}_${n}`, c = locCost(l);
  if (l.dia) pays['open_' + nid] = { dia: c, ok: () => openBranchNow(nid, true) }; else pays['open_' + nid] = { cost: c, ok: () => openBranchNow(nid, false) };
  return `${inst.map(k => { const o = storeOmset(k); return `<div class="card small row"><div style="flex:1">${l.icon} <b>${esc(storeName(k))}</b><br><span class="muted">hari ini ${rpShort(o.today)} · bln ${rpShort(o.month)}</span></div><button class="btn small sec" data-a="sel" data-v="${k}">⚙️</button>${k === H.cur ? '<span class="ptag ok">📍</span>' : `<button class="btn small gold" data-a="play" data-v="${k}">🎮</button>`}</div>`; }).join('')}
    <div class="row" style="margin-top:4px"><span class="muted" style="font-size:12px">＋ Cabang ke-${n} di lokasi ini:</span>${l.dia ? diaBtn('open_' + nid, c) : payBtns('open_' + nid, c)}</div>`;
}
function impulseCard(pays) {
  if (S.impulse) return `<div class="card row"><span style="font-size:30px">🍬</span><div style="flex:1"><b>Rak Impuls Kasir</b> <span class="ptag ok">TERPASANG</span><br><span class="muted" style="font-size:13px">${D.impulseRack.desc} Restock lewat 📦 Stok → ${catById.impuls.name}.</span></div></div>`;
  pays.impulse = { cost: D.impulseRack.cost, ok: () => { S.impulse = true; spriteCache.clear(); } };
  return `<div class="card row"><span style="font-size:30px">🍬</span><div style="flex:1"><b>Rak Impuls Kasir</b> <span class="muted">(rak khusus di samping kasir, per toko)</span><br><span class="muted" style="font-size:13px">${D.impulseRack.desc} ${D.products.filter(p => p.cat === 'impuls').length} produk: permen, tisu saku, hand sanitizer mini, cokelat…</span></div>${payBtns('impulse', D.impulseRack.cost)}</div>`;
}
function spgMake(sp) { const L = P.make(sp.role === 'cleaner' ? 'cleaner' : 'spg', { uniform: (spgRole(sp.role)).uniform }); const st = locStyle(); if (isBranch() && st.sash && sp.role !== 'cleaner') L.sash = st.sash; return L; }
function hudBadges() { const H = HQ(); return [H.evt.pending || H.tOffer ? 1 : 0, giftInboxN || unreadN() || reqInN() ? 1 : 0, nextActions().length, mpPending(), seruBadge() + (S.seen54 ? 0 : 1)].join(','); }
function applyHudBadges(k) { const [hq, gift, , mp, sr] = k.split(','); const b4 = $('#toolbar [data-act="seru"]'); if (b4) b4.innerHTML = '🎪 Seru' + (+sr ? ` <span class="tbn">${sr}</span>` : ''); const b3 = $('#toolbar [data-act="online"]'); if (b3) b3.innerHTML = '🛒 Online' + (+mp ? ` <span class="tbn">${mp}</span>` : ''); const b1 = $('#toolbar [data-act="hq"]'), b2 = $('#toolbar [data-act="profil"]'); if (b1) b1.classList.toggle('dot', hq === '1'); if (b2) b2.classList.toggle('dot', gift === '1'); }
// ---- aset mewah ----
const luxOwned = () => (S.hq && S.hq.lux) || [];
const luxSig = () => luxOwned().join(',');
function luxBonus(k) { if (!S || !S.hq) return 0; return Math.min(0.08, luxOwned().reduce((a, id) => { const x = D.luxury.find(l => l.id === id); return a + (x && x.bonus[k] || 0); }, 0)); }
const luxImg = id => `assets/luxury/${id}.webp`;
function buyLux(id, how) {
  const x = D.luxury.find(l => l.id === id), H = HQ(); if (!x || luxOwned().includes(id)) return false;
  const c = cashCost(x.cash), d = diaDisc(x.dia); if (S.cash < c || S.diamonds < d) { SFX.err(); return false; }
  S.cash -= c; S.diamonds -= d; S.stats.diaSpent += d; addXP(d * D.diamond.bonusXpPerDia); day.capex += c; plAdd('exp', 'Aset mewah', c);
  H.lux = [...luxOwned(), id]; staticKey = ''; SFX.level(); save(); cloudSave(true); float(640, 300, `🔑 ${x.name} milikmu!`, '#7b1fa2'); return true;
}
const LUXB = { traffic: k => `🚶 +${(k * 100).toFixed(1)}% pengunjung`, patience: k => `😌 +${(k * 100).toFixed(0)}% sabar`, sales: k => `💰 +${(k * 100).toFixed(1)}% kas jual`, repDay: k => `⭐ +${k} reputasi/hari` };
function openLux(cat = 'Semua') {
  const cats = ['Semua', ...new Set(D.luxury.map(x => x.cat))], own = luxOwned();
  const list = D.luxury.filter(x => cat === 'Semua' || x.cat === cat);
  modal(`<div class="luxshop"><h2>🏎️ Toko Aset Mewah <span class="muted" style="font-size:14px">· 💰 ${rp(S.cash)} · 💎 ${S.diamonds.toLocaleString('id-ID')} · prestise ${prestige()}</span></h2>
    <div class="card small">Setiap aset dibayar <b>kas + 💎 (keduanya wajib)</b>. Aset menambah <b>prestise</b>, <b>kekayaan bersih</b> (${Math.round(D.luxValue * 100)}% harga kas) & bonus kecil. Kendaraan tampil <b>parkir di depan toko pusat</b>. Nama & foto generik, bukan merek apa pun.</div>
    <div class="tabs wrap">${cats.map(c => `<button class="btn small ${c === cat ? '' : 'sec'}" data-lc="${c}">${c}</button>`).join('')}<button class="btn small gold" id="garage">🏁 Garasi & Koleksi (${own.length})</button></div>
    <div class="luxg">${list.map(x => { const has = own.includes(x.id), c = cashCost(x.cash), d = diaDisc(x.dia), ok = S.cash >= c && S.diamonds >= d;
      return `<div class="luxc ${has ? 'got' : ''}"><img loading="lazy" src="${luxImg(x.id)}" alt="${esc(x.name)}"><div class="lb"><span class="luxed">EDISI TERBATAS · ${x.ed || 100} UNIT</span><b>${x.name}</b><span class="muted">${x.desc}</span><span class="lbon">👑 prestise +${x.pres} · ${Object.entries(x.bonus).map(([k, v]) => LUXB[k](v)).join(' · ')}${x.park ? ' · 🅿️ parkir di toko' : ''}</span>
        ${has ? '<span class="price">✅ Dimiliki</span>' : `<div class="row"><span class="price">${rp(c)} + 💎 ${d}</span><button class="btn gold small" data-lux="${x.id}" ${ok ? '' : 'disabled'}>Beli</button></div>${ok ? '' : `<span class="muted" style="font-size:12px">${S.cash < c ? 'Kas kurang ' + rpShort(c - S.cash) : ''}${S.cash < c && S.diamonds < d ? ' · ' : ''}${S.diamonds < d ? '💎 kurang ' + (d - S.diamonds) : ''}</span>`}`}</div></div>`; }).join('')}</div>
    <div class="row between"><a class="muted" style="font-size:12px" href="assets/luxury/CREDITS.txt" target="_blank" rel="noopener">📷 Kredit foto (Wikimedia Commons, CC — latar studio diedit, tanpa orang)</a><div class="row"><button class="btn sec" id="hq">🏛️ HQ</button>${closeBtn()}</div></div></div>`, true); $('#mbox').classList.add('lux');
  $$('[data-lc]').forEach(b => b.onclick = () => openLux(b.dataset.lc)); $('#garage').onclick = openGarage; $('#hq').onclick = () => openHQ('ringkas');
  $$('[data-lux]').forEach(b => b.onclick = () => { const x = D.luxury.find(l => l.id === b.dataset.lux); if (!confirm(`Beli ${x.name} seharga ${rp(cashCost(x.cash))} + ${diaDisc(x.dia)} 💎?`)) return; if (buyLux(x.id)) openLux(cat); }); bindClose(); // v5.7: tetap di daftar toko (posisi scroll dipertahankan)
}
function openGarage(fresh) {
  const own = luxOwned().map(id => D.luxury.find(x => x.id === id)).filter(Boolean), val = own.reduce((a, x) => a + x.cash * D.luxValue, 0);
  modal(`<div class="luxshop"><h2>🏁 Garasi & Koleksi <span class="muted" style="font-size:14px">· ${own.length}/${D.luxury.length} aset · nilai ${rp(Math.round(val))} · ${prestigeTitle()}</span></h2>
    ${own.length ? `<div class="garage">${own.map(x => `<div class="gslot ${fresh === x.id ? 'fresh' : ''}"><img src="${luxImg(x.id)}" alt="${esc(x.name)}"><div class="gl"><b>${x.name}</b><span>${x.cat} · prestise +${x.pres}${x.park ? ' · 🅿️ di toko pusat' : ''}</span></div></div>`).join('')}</div>` : '<div class="card center muted"><div style="font-size:48px">🏁</div>Garasi masih kosong. Beli aset pertamamu di Toko Aset Mewah.</div>'}
    <div class="row end"><button class="btn sec" id="shop">🏎️ Toko Aset Mewah</button>${closeBtn()}</div></div>`, true); $('#mbox').classList.add('lux');
  $('#shop').onclick = () => openLux(); bindClose();
}

// ---- v5.3: teras depan (kaca etalase depan) — suasana luar terlihat jelas ----
const FRONT = { x0: 84, x1: 852, y0: 560, y1: 654 };
function drawFrontStatic(g, env) {
  const { x0, x1, y0, y1 } = FRONT, w = x1 - x0, R = lcg(env.length * 131 + 7);
  g.save(); g.beginPath(); g.rect(x0, y0, w, y1 - y0); g.clip();
  const G = { street: ['#cfd8dc', '#90a4ae'], mall: ['#fff3e0', '#ffe0b2'], rs: ['#e0e0e0', '#9e9e9e'], bdg: ['#c5e1a5', '#9e9e9e'], sby: ['#ffe0b2', '#a1887f'], jkt: ['#cfd8dc', '#ef5350'], bali: ['#ffe9b8', '#4fc3f7'] }[env] || ['#cfd8dc', '#90a4ae'];
  g.fillStyle = G[0]; g.fillRect(x0, y0, w, y1 - y0);
  if (env === 'mall') { for (let x = x0; x < x1; x += 48) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x, y0, 2, y1 - y0); } g.fillStyle = 'rgba(255,183,77,.35)'; g.fillRect(x0, y0 + 30, w, 3);
    [[150, '#81c784'], [470, '#81c784'], [780, '#81c784']].forEach(([x, c]) => { rr(g, x - 14, y1 - 18, 28, 16, 4, '#8d6e63'); g.fillStyle = c; g.beginPath(); g.arc(x, y1 - 24, 12, 0, 7); g.fill(); });
    rr(g, 300, y0 + 4, 90, 18, 4, '#5e35b1'); txt(g, 'SALE 50%', 345, y0 + 13, 10, '#fff'); rr(g, 600, y0 + 4, 90, 18, 4, '#00897b'); txt(g, 'FOOD COURT ▸', 645, y0 + 13, 9, '#fff'); }
  else if (env === 'bali') { g.fillStyle = G[1]; g.fillRect(x0, y1 - 14, w, 14); g.fillStyle = 'rgba(255,255,255,.8)'; for (let x = x0; x < x1; x += 40) { g.beginPath(); g.ellipse(x + 20, y1 - 14, 18, 3, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(141,110,99,.25)'; g.fillRect(x0 + R() * w, y0 + 6 + R() * 26, 2, 2); }
    [[200, '#ff7043'], [560, '#4dd0e1']].forEach(([x, c]) => { g.strokeStyle = '#6d4c41'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y1 - 14); g.lineTo(x, y0 + 8); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(x - 26, y0 + 14); g.quadraticCurveTo(x, y0 - 4, x + 26, y0 + 14); g.fill(); });
    rr(g, 380, y0 + 18, 40, 8, 3, '#fff59d'); rr(g, 690, y0 + 6, 70, 16, 4, '#00838f'); txt(g, 'SURF 🏄', 725, y0 + 14, 9, '#fff'); }
  else { // jalan: trotoar + aspal
    const sw = 44; g.fillStyle = G[0]; g.fillRect(x0, y0, w, sw); g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1; for (let x = x0; x < x1; x += 32) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + sw); g.stroke(); }
    g.fillStyle = '#9e9e9e'; g.fillRect(x0, y0 + sw, w, 3); g.fillStyle = env === 'jkt' ? '#b71c1c' : '#546e7a'; g.fillRect(x0, y0 + sw + 3, w, y1 - y0 - sw - 3);
    g.fillStyle = 'rgba(255,255,255,.85)'; for (let x = x0; x < x1; x += 60) g.fillRect(x, y1 - 10, 30, 2);
    if (env === 'jkt') { txt(g, 'BUSWAY', 460, y1 - 14, 9, 'rgba(255,255,255,.8)'); }
    if (env === 'rs') { for (let k = 0; k < 6; k++) { g.fillStyle = '#fff'; g.fillRect(600 + k * 12, y0 + sw + 4, 7, y1 - y0 - sw - 6); } rr(g, 160, y0 + 2, 64, 18, 4, '#d32f2f'); txt(g, '🚑 IGD 24 JAM', 192, y0 + 11, 8.5, '#fff'); rr(g, 760, y0 + 2, 70, 18, 4, '#1565c0'); txt(g, 'P  DROP-OFF', 795, y0 + 11, 8.5, '#fff');
      g.save(); g.translate(400, y1 - 4); g.scale(1.25, 1.25); rr(g, -32, -26, 64, 24, 4, '#ffffff'); g.fillStyle = '#e53935'; g.fillRect(-32, -12, 64, 4); g.fillRect(-4, -24, 8, 10); g.fillRect(-8, -20, 16, 3); g.fillStyle = '#212121'; g.beginPath(); g.arc(-20, 0, 4.5, 0, 7); g.arc(20, 0, 4.5, 0, 7); g.fill(); g.restore(); }
    if (env === 'bdg') { [130, 420, 720].forEach(x => { g.fillStyle = '#7cb342'; g.fillRect(x - 30, y0, 60, 6); }); g.save(); g.translate(560, y1 - 3); g.scale(1.2, 1.2); rr(g, -30, -26, 60, 24, 4, '#26a69a'); g.fillStyle = '#ffeb3b'; g.fillRect(-30, -10, 60, 3); g.fillStyle = 'rgba(178,235,242,.9)'; for (let k = 0; k < 4; k++) g.fillRect(-26 + k * 14, -22, 10, 8); g.fillStyle = '#212121'; g.beginPath(); g.arc(-18, 0, 4, 0, 7); g.arc(18, 0, 4, 0, 7); g.fill(); g.restore(); txt(g, '☕ Kopi & Batagor', 260, y0 + 12, 9, '#33691e'); }
    if (env === 'sby') { rr(g, 640, y0 + 2, 96, 18, 4, '#e65100'); txt(g, '⚓ Ke Pelabuhan 2 km', 688, y0 + 11, 8, '#fff'); rr(g, 220, y0 + 2, 70, 18, 4, '#ffb300'); txt(g, '🍹 Es Degan', 255, y0 + 11, 9, '#4e342e'); }
    if (env === 'street') { rr(g, 120, y0 + 2, 58, 18, 4, '#0b7a5a'); txt(g, '🅿️ Parkir', 149, y0 + 11, 9, '#fff'); }
  }
  g.restore();
  // kaca depan + kusen
  const gg = g.createLinearGradient(0, y0, 0, y1); gg.addColorStop(0, 'rgba(255,255,255,.28)'); gg.addColorStop(1, 'rgba(255,255,255,.04)'); g.fillStyle = gg; g.fillRect(x0, y0, w, y1 - y0);
  g.fillStyle = 'rgba(255,255,255,.18)'; for (let x = x0 + 40; x < x1; x += 190) { g.beginPath(); g.moveTo(x, y1); g.lineTo(x + 30, y0); g.lineTo(x + 46, y0); g.lineTo(x + 16, y1); g.fill(); }
  g.fillStyle = '#607d8b'; g.fillRect(x0 - 4, y0 - 4, w + 8, 4); for (let x = x0; x <= x1; x += 128) g.fillRect(Math.min(x, x1 - 3), y0, 3, y1 - y0);
  txt(g, '◂ suasana luar ▸', x1 - 60, y0 - 9, 9, 'rgba(55,71,79,.55)');
}
let frontAg = [];
function drawFrontDynamic(now, run) {
  const env = locStyle().env; if (!env) return; const { x0, x1, y0, y1 } = FRONT;
  const nW = env === 'mall' || env === 'jkt' ? 6 : 4; while (frontAg.length < nW) { const a = envWalker(env); a.x = a.dir > 0 ? x0 - 20 - Math.random() * 300 : x1 + 20 + Math.random() * 300; a.y = y0 + 40 + Math.random() * 8; a.sp *= 1.2; frontAg.push(a); }
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  if (HQ().cur === 'pusat') drawParkedLuxFront(ctx, now);
  frontAg.sort((a, b) => a.y - b.y).forEach(a => { a.x += a.dir * a.sp * run; a.ph += run * 9; P.draw(ctx, a.L, a.x, a.y, a.ph, true, { size: 0.72 }); });
  const tc = tintColor(); if (tc) { ctx.fillStyle = tc.replace(/,([\d.]+)\)$/, (m, a) => ',' + Math.min(0.6, +a * 1.6).toFixed(3) + ')'); ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
  ctx.restore(); frontAg = frontAg.filter(a => a.dir > 0 ? a.x < x1 + 340 : a.x > x0 - 340);
}
function drawParkedLuxFront(g, now) {
  const items = luxOwned().map(id => D.luxury.find(x => x.id === id)).filter(x => x && x.park).slice(0, 6);
  items.forEach((x, i) => { g.save(); g.translate(250 + i * 112, FRONT.y1 - 3); g.scale(1.45, 1.45); drawLuxShape(g, x, now, i); g.restore(); });
}
const PARK_X = [70, 160, 720, 800, 880];
function drawParkedLux(g, now) {
  const items = luxOwned().map(id => D.luxury.find(x => x.id === id)).filter(x => x && x.park).slice(0, PARK_X.length);
  items.forEach((x, i) => { g.save(); g.translate(PARK_X[i], ENV_GY - 4); drawLuxShape(g, x, now, i); g.restore(); });
}
function drawLuxShape(g, x, now, i) { const c = x.color || '#90a4ae';
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, 2, 34, 3, 0, 0, 7); g.fill();
    const wheel = (wx, r) => { g.fillStyle = '#212121'; g.beginPath(); g.arc(wx, -r, r, 0, 7); g.fill(); g.fillStyle = '#cfd8dc'; g.beginPath(); g.arc(wx, -r, r * 0.45, 0, 7); g.fill(); };
    if (x.park === 'moto' || x.park === 'cruiser') { wheel(-13, 7); wheel(13, 7); g.fillStyle = c; if (x.park === 'moto') poly(g, [[-14, -12], [-2, -22], [12, -24], [18, -14], [4, -10]], c); else { rr(g, -12, -18, 24, 8, 4, c); g.fillStyle = '#9e9e9e'; g.fillRect(8, -28, 2, 12); g.fillRect(4, -28, 10, 2); } g.fillStyle = '#212121'; rr(g, -10, -24, 12, 4, 2, '#212121'); }
    else { const low = x.park === 'super', long = x.park === 'classic' || x.park === 'sedan', h = x.park === 'suv' ? 20 : low ? 12 : 15, w = long ? 70 : 62;
      rr(g, -w / 2, -h - 6, w, h, low ? 6 : 4, c); g.fillStyle = shade(c, 0.85);
      if (x.park === 'classic') { rr(g, -12, -h - 10, 22, 5, 2, 'rgba(178,235,242,.9)'); } else poly(g, [[-w * 0.25, -h - 6], [-w * 0.12, -h - 6 - (low ? 8 : 11)], [w * 0.2, -h - 6 - (low ? 8 : 11)], [w * 0.32, -h - 6]], 'rgba(120,144,156,.95)');
      if (low) { g.fillStyle = '#263238'; g.fillRect(-w / 2 + 2, -h - 12, 10, 3); g.fillRect(-w / 2 + 6, -h - 10, 2, 5); }
      wheel(-w / 2 + 13, 6); wheel(w / 2 - 13, 6); }
    if (Math.sin(now / 500 + i * 1.7) > 0.85) { g.fillStyle = '#fff'; g.font = '10px sans-serif'; g.fillText('✨', -4 + i * 3, -30); }
}

// ================= v5.3: PESANAN ONLINE (marketplace fiktif) =================
const MP = () => D.market;
const platById = id => D.market.plats.find(p => p.id === id);
function newMp() { return { o: [], r: Object.fromEntries(D.market.plats.map(p => [p.id, D.market.startRating])), seq: 1, fl: {}, extra: {}, done: 0, stat: { ok: 0, late: 0, cancel: 0 } }; }
function mpSan(m) { m = Object.assign(newMp(), m || {}); m.o = (m.o || []).filter(o => o && o.items && platById(o.p)).slice(-80); D.market.plats.forEach(p => { if (!(m.r[p.id] > 0)) m.r[p.id] = D.market.startRating; }); return m; }
const platOpen = p => S.level >= p.lvl;
const mpPending = () => S.mp ? S.mp.o.filter(o => o.s === 'new' || o.s === 'packed').length : 0;
function mpUnits() { // armada toko ini: kendaraan yang dimiliki + unit tambahan
  const own = (S.ownedVehicles || []).filter(id => D.vehicles.find(v => v.id === id)), u = [];
  own.forEach(id => { const v = D.vehicles.find(x => x.id === id); u.push({ key: id + '#0', v }); for (let k = 1; k <= ((S.mp.extra || {})[id] || 0); k++) u.push({ key: id + '#' + k, v }); });
  return u;
}
function mpGen(plat) {
  const cats = unlockedCats().filter(c => !D.market.noCats.includes(c)), pool = D.products.filter(p => cats.includes(p.cat) && !D.market.noCats.includes(p.cat)); if (!pool.length) return;
  const n = Math.random() < 0.55 ? 1 : Math.random() < 0.7 ? 2 : 3, items = {};
  for (let i = 0; i < n; i++) { const p = pick(pool); items[p.id] = (items[p.id] || 0) + rint(1, Math.random() < 0.25 ? 4 : 2); }
  const val = Object.entries(items).reduce((a, [id, q]) => a + prodById[id].sell * q, 0);
  S.mp.o.push({ id: S.mp.seq++, p: plat.id, b: pick(D.market.buyers), items, val, at: day.t, s: 'new' });
}
let mpAcc = {};
function mpTick(dt) {
  if (!S.mp || !day || day.ended) return; const M = D.market, lb = M.locBoost[baseId(HQ().cur)] || 1;
  M.plats.forEach(p => { if (!platOpen(p)) return; const rate = (M.baseRate + M.perLevel * S.level) * p.w * lb * ((D.weather[day.weather] || {}).mp || 1) * Math.pow(S.mp.r[p.id] / 5, 2) / 3;
    mpAcc[p.id] = (mpAcc[p.id] || 0) + rate * dt * (0.6 + Math.random() * 0.8); while (mpAcc[p.id] >= 1) { mpAcc[p.id] -= 1; mpGen(p); } });
  let ch = false;
  S.mp.o.forEach(o => {
    if (o.s === 'ship' && day.t >= o.eta) { o.s = 'done'; const pl = platById(o.p), net = Math.round(o.val * (1 - pl.comm)) - (o.cour ? M.courierFee : 0); earn(net); o.net = net;
      const el = o.eta - o.at, st = el <= M.sla ? 5 : el <= M.sla * 1.6 ? 4 : 3; o.star = st; mpRate(o.p, st); S.mp.done++; S.mp.stat[st >= 5 ? 'ok' : 'late']++; ch = true; }
    else if (o.s === 'new' && day.t - o.at > M.cancelAfter) { o.s = 'cancel'; o.star = 1; mpRate(o.p, 1); S.mp.stat.cancel++; ch = true; }
  });
  if (ch) { S.mp.o = S.mp.o.filter((o, i, a) => o.s === 'new' || o.s === 'packed' || o.s === 'ship' || a.length - i <= 40); if ($('#mbox .mpwrap') && !$('#modal').classList.contains('hidden')) mpRefresh(); }
}
function mpRate(pid, st) { S.mp.r[pid] = Math.max(1, Math.min(5, S.mp.r[pid] * 0.93 + st * 0.07)); }
function mpPack(o) { // pick & pack: ambil stok (FEFO). Barang kedaluwarsa → pesanan batal
  if (o.s !== 'new') return 'skip'; if (!Object.entries(o.items).every(([id, n]) => qty(id) >= n)) return 'stock';
  let exp = 0; Object.entries(o.items).forEach(([id, n]) => exp += take(id, n));
  if (exp) { o.s = 'cancel'; o.star = 1; mpRate(o.p, 1); S.mp.stat.cancel++; changeRep(-3); return 'exp'; }
  o.s = 'packed'; return 'ok';
}
function mpDispatch(list) { // kirim pesanan yang sudah dikemas memakai armada toko (tanpa batas jumlah)
  const now = day.t, units = mpUnits(); let n = 0;
  list = list.filter(o => o.s === 'packed').sort((a, b) => a.at - b.at);
  if (!units.length) { list.forEach(o => { o.s = 'ship'; o.cour = true; o.eta = now + D.market.courierTime * (0.85 + Math.random() * 0.3); o.u = '🛵 Kurir platform'; n++; }); return n; }
  while (list.length) {
    const u = units.slice().sort((a, b) => (S.mp.fl[a.key] || 0) - (S.mp.fl[b.key] || 0))[0], start = Math.max(now, S.mp.fl[u.key] || 0), trip = list.splice(0, u.v.orders);
    trip.forEach((o, i) => { o.s = 'ship'; o.eta = start + u.v.time * (0.8 + 0.25 * i + Math.random() * 0.2); o.u = u.v.emoji + ' ' + u.v.name + (u.key.endsWith('#0') ? '' : ' ' + (+u.key.split('#')[1] + 1)); n++; });
    S.mp.fl[u.key] = start + u.v.time * 1.6;
  }
  return n;
}
function mpNewDay() { if (!S.mp) return; S.mp.o.forEach(o => { if (o.s === 'ship') { o.eta = 0; } if (o.s === 'packed') o.at = 0; if (o.s === 'new') { o.s = 'cancel'; o.star = 0; o.night = true; } }); S.mp.fl = {}; mpAcc = {};
  const pend = S.mp.o.filter(o => o.s === 'ship'); pend.forEach(o => { o.s = 'done'; const pl = platById(o.p), net = Math.round(o.val * (1 - pl.comm)) - (o.cour ? D.market.courierFee : 0); S.cash += net; o.net = net; });
  S.mp.o = S.mp.o.filter(o => o.s === 'packed').concat(S.mp.o.filter(o => o.s !== 'packed').slice(-30)); }
let mpTab = 'all';
const platBadge = (p, big) => `<span class="mpb ${big ? 'big' : ''}" style="background:${p.color};color:${p.fg};box-shadow:inset 0 -3px 0 ${p.accent}">${p.short}</span>`;
const stars = r => '★'.repeat(Math.round(r)) + '☆'.repeat(5 - Math.round(r));
function openOnline(tab) {
  if (tab) mpTab = tab; const M = D.market, units = mpUnits();
  const plats = M.plats, list = S.mp.o.filter(o => mpTab === 'all' || o.p === mpTab).slice().sort((a, b) => ({ new: 0, packed: 1, ship: 2, done: 3, cancel: 4 }[a.s] - { new: 0, packed: 1, ship: 2, done: 3, cancel: 4 }[b.s]) || b.at - a.at);
  const cnt = s => S.mp.o.filter(o => (mpTab === 'all' || o.p === mpTab) && o.s === s).length;
  const row = o => { const pl = platById(o.p), can = o.s === 'new' && Object.entries(o.items).every(([id, n]) => qty(id) >= n);
    const st = { new: can ? '🆕 Baru' : '⚠️ Stok kurang', packed: '📦 Siap kirim', ship: `🚚 ${esc(o.u || '')} · tiba ±${Math.max(0, Math.ceil((o.eta - day.t) / day.len * 14))} jam`, done: `✅ Terkirim ${o.star ? stars(o.star) : ''} +${rpShort(o.net || 0)}`, cancel: o.night ? '🌙 Batal otomatis (toko tutup)' : '❌ Dibatalkan pembeli ★' }[o.s];
    return `<div class="mpo s-${o.s}">${platBadge(pl)}<div class="mpi"><b>#${o.id} · ${esc(o.b)}</b> <span class="muted">${Object.entries(o.items).map(([id, n]) => `${prodById[id].emoji} ${esc(prodById[id].name)} ×${n}`).join(', ')}</span><small>${st}</small></div><span class="price">${rpShort(o.val)}</span>
      ${o.s === 'new' ? `<button class="btn small" data-mp="pack" data-v="${o.id}" ${can ? '' : 'disabled'}>⚡ Proses & kirim</button>` : o.s === 'packed' ? `<button class="btn small gold" data-mp="ship" data-v="${o.id}">🚚 Kirim</button>` : ''}</div>`; };
  modal(`<div class="mpwrap"><h2>🛒 Pesanan Online — ${esc(storeName())}</h2>
    <div class="mptabs"><button class="btn small ${mpTab === 'all' ? '' : 'sec'}" data-mt="all">Semua (${mpPending()})</button>${plats.map(p => `<button class="btn small mpt ${mpTab === p.id ? 'on' : ''}" data-mt="${p.id}" style="--pc:${p.color};--pa:${p.accent}" ${platOpen(p) ? '' : 'disabled'}>${platBadge(p)} ${p.name} ${platOpen(p) ? `<small>${S.mp.r[p.id].toFixed(1)}★ · ${S.mp.o.filter(o => o.p === p.id && (o.s === 'new' || o.s === 'packed')).length}</small>` : `<small>🔒 Lv ${p.lvl}</small>`}</button>`).join('')}</div>
    <div class="card small row"><div style="flex:1">🚚 <b>Armada ${esc(storeName())}</b>: ${units.length ? units.map(u => { const f = (S.mp.fl[u.key] || 0) - day.t; return `${u.v.emoji} ${f > 0 ? `<span class="muted">sibuk ${Math.ceil(f)}d</span>` : '<b style="color:#0b7a5a">siap</b>'}`; }).join(' · ') : '<span class="muted">belum punya kendaraan — dikirim kurir platform (lebih lambat, ongkos Rp9.000/pesanan). Beli di Upgrade → Kendaraan.</span>'}
      <br><span class="muted" style="font-size:12px">Tanpa batas jumlah pesanan. Waktu antar tergantung kendaraan (🚲 lambat · 🛵 sedang · 🚐 cepat & muat 4). Obat keras/resep <b>tidak dijual online</b>. Rating dari platform: kirim cepat ⭐5, telat ⭐3–4, dibatalkan ⭐1.</span></div>
      ${units.length ? `<button class="btn small sec" id="mpfleet">＋ Armada</button>` : ''}</div>
    <div class="row"><span class="muted">🆕 ${cnt('new')} · 📦 ${cnt('packed')} · 🚚 ${cnt('ship')} · ✅ ${S.mp.done} selesai</span><span style="flex:1"></span>${S.mp.admin && mpAdminOf(HQ().cur) ? `<span class="ptag ok">${mpAdminOf(HQ().cur).icon} ${mpAdminOf(HQ().cur).name} memproses otomatis</span><button class="btn gold" id="mpall" ${cnt('new') + cnt('packed') ? '' : 'disabled'}>⚡ Proses semua</button>` : `<span class="muted" style="font-size:12px">Tanpa admin: proses manual satu per satu</span><button class="btn gold" id="mphire">👩‍💻 Rekrut Admin Online (otomatis)</button>`}</div><div id="mpmsg" class="muted"></div>
    <div class="mpl">${list.map(row).join('') || `<div class="card center muted">${plats.some(platOpen) ? 'Belum ada pesanan — pesanan masuk selama toko buka.' : `🔒 Marketplace terbuka di Level ${plats[0].lvl}.`}</div>`}</div>
    <div class="row end">${closeBtn()}</div></div>`, true);
  $$('[data-mt]').forEach(b => b.onclick = () => openOnline(b.dataset.mt));
  $$('[data-mp]').forEach(b => b.onclick = () => { const o = S.mp.o.find(x => x.id === +b.dataset.v); if (!o) return; if (b.dataset.mp === 'pack') { const r = mpPack(o); if (r === 'ok') mpDispatch([o]); r === 'ok' ? SFX.ok() : SFX.err(); if (r === 'exp') float(640, 300, '⚠️ Ada barang kedaluwarsa — pesanan batal', '#d84343'); } else { mpDispatch([o]); SFX.ok(); } save(); openOnline(); });
  if ($('#mphire')) $('#mphire').onclick = openMpAdmin;
  if ($('#mpall')) $('#mpall').onclick = () => { let ok = 0, miss = 0, ex = 0; S.mp.o.filter(o => (mpTab === 'all' || o.p === mpTab) && o.s === 'new').forEach(o => { const r = mpPack(o); if (r === 'ok') ok++; else if (r === 'stock') miss++; else if (r === 'exp') ex++; });
    const n = mpDispatch(S.mp.o.filter(o => (mpTab === 'all' || o.p === mpTab) && o.s === 'packed')); SFX.level(); save(); openOnline();
    $('#mpmsg').innerHTML = `⚡ ${ok} dikemas · ${n} dikirim${miss ? ` · ⚠️ ${miss} stok kurang <button class="btn small sec" id="mpstk">📦 Restock</button>` : ''}${ex ? ` · ❌ ${ex} batal (kedaluwarsa)` : ''}`; if ($('#mpstk')) $('#mpstk').onclick = () => openStock(); };
  if ($('#mpfleet')) $('#mpfleet').onclick = openFleet;
  bindClose();
}
let mpRefT = 0; function mpRefresh() { const n = performance.now(); if (n - mpRefT < 900) return; mpRefT = n; const sc = $('#mbox .mpl') ? $('#mbox .mpl').scrollTop : 0; openOnline(); if ($('#mbox .mpl')) $('#mbox .mpl').scrollTop = sc; }
function openFleet() {
  const M = D.market, own = (S.ownedVehicles || []).filter(id => M.extraUnit[id]);
  modal(`<h2>🚚 Tambah Armada — ${esc(storeName())}</h2><div class="card small">Unit tambahan mengantar pesanan online paralel. Maks ${M.maxExtra} unit tambahan per jenis per toko.</div>
    ${own.length ? own.map(id => { const v = D.vehicles.find(x => x.id === id), n = S.mp.extra[id] || 0, c = Math.round(M.extraUnit[id] * (1 + 0.25 * n)); return `<div class="card row"><span style="font-size:30px">${v.emoji}</span><div style="flex:1"><b>${v.name}</b> · muat ${v.orders} pesanan · ${v.time} dtk/antar<br><span class="muted">Unit: ${n + 1}${n >= M.maxExtra ? ' (maks)' : ''}</span></div>${n >= M.maxExtra ? '' : `<button class="btn small" data-fx="${id}" ${S.cash >= c ? '' : 'disabled'}>＋1 ${rp(c)}</button>`}</div>`; }).join('') : '<div class="card muted">Beli 🛵 Motor Antar atau 🚐 Van Apotek dulu di Upgrade → Kendaraan.</div>'}
    <div class="row end"><button class="btn sec" id="back">← Pesanan</button>${closeBtn()}</div>`);
  $$('[data-fx]').forEach(b => b.onclick = () => { const id = b.dataset.fx, n = S.mp.extra[id] || 0, c = Math.round(M.extraUnit[id] * (1 + 0.25 * n)); if (S.cash < c) return SFX.err(); S.cash -= c; day.capex += c; S.mp.extra[id] = n + 1; SFX.ok(); save(); openFleet(); });
  $('#back').onclick = () => openOnline(); bindClose();
}
// ================= v5.3: IPO SAHAM (fiktif) =================
function newIpo() { return { listed: false, ph: [], own: 1, px: 0, hist: [], div: 0.2, raised: 0, divPaid: 0, day0: 0, rivals: D.ipo.rivals.map(r => ({ ...r, h: [r.p] })), late: 0, tick: '' }; }
function ipoSan(x) { x = Object.assign(newIpo(), x || {}); x.ph = (x.ph || []).slice(-14); x.hist = (x.hist || []).slice(-30); x.rivals = (x.rivals || []).filter(r => r && r.t); return x; }
const IPO = () => HQ().ipo;
const ipoTicker = () => { const w = (S.apotekName || 'Apotek').toUpperCase().replace(/^APOTEK\s+/, '').replace(/[^A-Z]/g, ''); return (w + 'APTK').slice(0, 4); };
function ipoFund() { const x = IPO(), ph = x.ph.slice(-7), avg = ph.length ? ph.reduce((a, v) => a + v, 0) / ph.length : 0; return Math.max(D.ipo.minValue, Math.round(Math.max(0, avg) * 365 * D.ipo.pe)); }
function ipoReqs() { const R = D.ipo.req, H = HQ(); return [
  ['🏬 Cabang', Object.keys(H.br).length - 1, R.branches, v => v + ' cabang'], ['💰 Total omset', S.stats.totalOmset, R.omset, v => rpShort(v)], ['⭐ Rating', +avgRating().toFixed(2), R.rating, v => v.toFixed(1)], ['🎖️ Level', S.level, R.level, v => 'Lv ' + v]]; }
const ipoReady = () => ipoReqs().every(r => r[1] >= r[2]);
function ipoDaily(lines) { // dipanggil di akhir hari (hqEndDay)
  const H = HQ(), x = H.ipo; let prof = 0; Object.values(H.br).forEach(b => { if (b.st && b.st.dDay === S.day) prof += b.st.dP || 0; }); x.ph.push(Math.round(prof)); x.ph = x.ph.slice(-14);
  x.rivals.forEach(r => { r.p = Math.max(50, Math.round(r.p * (1 + 0.0006 + gauss() * 0.022))); r.h.push(r.p); r.h = r.h.slice(-30); });
  if (x.listed && x.late < D.ipo.lateRivals.length && Math.random() < 0.04) { const r = D.ipo.lateRivals[x.late++]; x.rivals.push({ ...r, h: [r.p] }); lines.push(`📰 Pesaing ${r.n} (${r.t}) resmi IPO di bursa fiktif!`); }
  if (!x.listed) return;
  const fund = ipoFund() / D.ipo.shares, avg = x.ph.slice(-8, -1).reduce((a, v) => a + v, 0) / Math.max(1, x.ph.slice(-8, -1).length), perf = avg > 0 ? Math.max(-1, Math.min(1, prof / avg - 1)) : 0;
  const old = x.px; x.px = Math.max(1, x.px * (1 + 0.12 * (fund / x.px - 1) + 0.04 * perf + 0.01 * x.div + gauss() * D.ipo.noise)); x.hist.push(x.px); x.hist = x.hist.slice(-30);
  let dv = 0; if (prof > 0 && x.div > 0) { dv = Math.round(prof * x.div * (1 - x.own)); S.cash -= dv; x.divPaid += dv; plAdd('exp', 'Dividen pemegang saham', dv); }
  lines.push(`📈 Saham ${x.tick} ${x.px >= old ? '▲' : '▼'} ${(Math.abs(x.px / old - 1) * 100).toFixed(1)}% → Rp${Math.round(x.px).toLocaleString('id-ID')}/lembar · kapitalisasi ${rpShort(x.px * D.ipo.shares)}${dv ? ` · dividen publik −${rpShort(dv)}` : ''}`);
}
function ipoGo(pct) {
  const x = IPO(); if (x.listed || !ipoReady() || !D.ipo.pcts.includes(pct)) return false;
  const V = ipoFund(), cash = Math.round(V * pct * (1 - D.ipo.fee)); x.listed = true; x.own = 1 - pct; x.px = V / D.ipo.shares; x.hist = [x.px]; x.raised = cash; x.day0 = S.day; x.tick = ipoTicker();
  S.cash += cash; plAdd('rev', 'Dana IPO (bukan omset)', cash); SFX.level(); save(); cloudSave(true);
  modal(`<div class="cer"><div class="conf">${'🎉📈✨🔔'.repeat(6).split('').filter(c => c.trim()).map((c, i) => `<span style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.15}s">${c}</span>`).join('')}</div><h2>🔔 ${esc(S.apotekName)} resmi melantai di bursa!</h2>
    <div class="card center"><div style="font-size:54px">📈</div>Kode saham <b>${x.tick}</b> · harga perdana <b>Rp${Math.round(x.px).toLocaleString('id-ID')}</b>/lembar<br>Dijual ${Math.round(pct * 100)}% saham · dana masuk <b class="price">${rp(cash)}</b> (setelah biaya penjamin ${D.ipo.fee * 100}%)<br><span class="muted">Kepemilikanmu ${Math.round(x.own * 100)}%. Dana IPO tidak dihitung sebagai omset peringkat.</span></div><div class="row end"><button class="btn gold" id="x">Mantap!</button></div></div>`); bindClose(); return true;
}
function ipoTrade(kind, pct) {
  const x = IPO(); if (!x.listed) return; const sh = D.ipo.shares * pct;
  if (kind === 'buy') { if (x.own + pct > 1.0001) return SFX.err(); const c = Math.round(sh * x.px * (1 + D.ipo.buyPrem)); if (S.cash < c) return SFX.err(); S.cash -= c; x.own = Math.min(1, x.own + pct); plAdd('exp', 'Buyback saham', c); float(640, 300, `🔁 Buyback ${Math.round(pct * 100)}% −${rpShort(c)}`, '#1565c0'); }
  else { if (x.own - pct < D.ipo.minOwn - 1e-9) return SFX.err(); const c = Math.round(sh * x.px * (1 - D.ipo.sellDisc) * (1 - D.ipo.fee)); S.cash += c; x.own -= pct; plAdd('rev', 'Jual saham (bukan omset)', c); float(640, 300, `💵 Jual ${Math.round(pct * 100)}% saham +${rpShort(c)}`, '#0b7a5a'); }
  SFX.ok(); save();
}
function spark2(h, w = 220, ht = 46, col = '#0b7a5a') { if (!h || h.length < 2) return ''; const mn = Math.min(...h), mx = Math.max(...h), r = mx - mn || 1; const pts = h.map((v, i) => `${(i / (h.length - 1) * w).toFixed(1)},${(ht - 4 - (v - mn) / r * (ht - 8)).toFixed(1)}`).join(' '); return `<svg width="${w}" height="${ht}" viewBox="0 0 ${w} ${ht}"><polyline fill="none" stroke="${h[h.length - 1] >= h[0] ? col : '#d84343'}" stroke-width="2.5" points="${pts}"/></svg>`; }
function ipoHTML() {
  const x = IPO(), V = ipoFund(), reqs = ipoReqs();
  const riv = `<div class="card"><b>🏦 Bursa Farmasi Nusantara (fiktif)</b><table class="rep small">${x.listed ? `<tr><td><b>${x.tick}</b> ${esc(S.apotekName)} 👑</td><td>Rp${Math.round(x.px).toLocaleString('id-ID')}</td><td>${spark2(x.hist, 120, 26)}</td></tr>` : ''}${x.rivals.map(r => `<tr><td><b>${r.t}</b> ${esc(r.n)}</td><td>Rp${r.p.toLocaleString('id-ID')}</td><td>${spark2(r.h, 120, 26, '#1565c0')}</td></tr>`).join('')}</table><span class="muted" style="font-size:12px">Semua perusahaan & harga fiktif — bukan saham sungguhan.</span></div>`;
  if (!x.listed) return `<div class="demo">📈 Perusahaan & bursa FIKTIF, hanya permainan — bukan saran investasi.</div>
    <div class="card"><b>🎯 Syarat IPO</b>${reqs.map(([k, v, need, f]) => `<div class="row"><span style="width:130px">${v >= need ? '✅' : '⬜'} ${k}</span><div class="hbar wide" style="flex:1"><div style="width:${Math.min(100, v / need * 100)}%"></div></div><span style="width:170px;text-align:right">${f(v)} / ${f(need)}</span></div>`).join('')}</div>
    <div class="card"><b>💼 Valuasi perkiraan:</b> ${rp(V)} <span class="muted">(laba rata-rata 7 hari × 365 × PER ${D.ipo.pe}; min ${rpShort(D.ipo.minValue)})</span><br>Jumlah saham ${(D.ipo.shares / 1e9).toFixed(0)} miliar lembar · harga perdana ±Rp${(V / D.ipo.shares).toFixed(0)}/lembar · biaya penjamin emisi ${D.ipo.fee * 100}%
      <div class="row" style="margin-top:6px">${D.ipo.pcts.map(p => `<button class="btn ${ipoReady() ? 'gold' : 'sec'}" data-a="ipo" data-v="${p}" ${ipoReady() ? '' : 'disabled'}>🔔 IPO ${p * 100}% → ${rpShort(Math.round(V * p * (1 - D.ipo.fee)))}</button>`).join('')}</div>
      <span class="muted" style="font-size:12px">Setelah IPO: harga saham harian mengikuti laba perusahaan + gejolak pasar, dividen dibayar ke pemegang saham publik, dan nilai saham milikmu masuk kekayaan bersih (menggantikan nilai buku cabang).</span></div>${riv}`;
  const cap = x.px * D.ipo.shares, chg = x.hist.length > 1 ? x.px / x.hist[x.hist.length - 2] - 1 : 0;
  return `<div class="demo">📈 Perusahaan & bursa FIKTIF, hanya permainan — bukan saran investasi.</div>
    <div class="row top" style="gap:12px"><div class="card" style="flex:1"><b>${x.tick}</b> · ${esc(S.apotekName)} Tbk <span class="ptag ok">IPO hari ${x.day0}</span><div style="font-size:30px;font-weight:900">Rp${Math.round(x.px).toLocaleString('id-ID')} <span style="font-size:16px;color:${chg >= 0 ? '#0b7a5a' : '#d84343'}">${pct(chg)}</span></div>${spark2(x.hist, 300, 60)}
      <div class="muted" style="font-size:13px">Kapitalisasi ${rpShort(cap)} · nilai wajar ±Rp${(ipoFund() / D.ipo.shares).toFixed(0)} · dana IPO ${rpShort(x.raised)}</div></div>
    <div class="card" style="flex:1"><b>👑 Kepemilikanmu ${(x.own * 100).toFixed(1)}%</b> = <b class="price">${rp(Math.round(x.own * cap))}</b><br><span class="muted" style="font-size:12px">Publik ${((1 - x.own) * 100).toFixed(1)}% · dividen dibayar total ${rpShort(x.divPaid)}</span>
      <div style="margin-top:6px"><b>Rasio dividen</b> (dari laba harian, bagian publik dibayar kas): ${D.ipo.divOpts.map(d => `<button class="btn small ${x.div === d ? '' : 'sec'}" data-a="ipoDiv" data-v="${d}">${d * 100}%</button>`).join('')}</div>
      <div style="margin-top:6px"><b>Buyback</b>: ${[0.01, 0.05].map(p => `<button class="btn small" data-a="ipoBuy" data-v="${p}" ${x.own + p <= 1.0001 ? '' : 'disabled'}>🔁 ${p * 100}% · ${rpShort(D.ipo.shares * p * x.px * (1 + D.ipo.buyPrem))}</button>`).join('')}
      <br><b>Jual saham</b> (min milikmu ${D.ipo.minOwn * 100}%): ${[0.01, 0.05].map(p => `<button class="btn small sec" data-a="ipoSell" data-v="${p}" ${x.own - p >= D.ipo.minOwn - 1e-9 ? '' : 'disabled'}>💵 ${p * 100}% · ${rpShort(D.ipo.shares * p * x.px * (1 - D.ipo.sellDisc) * (1 - D.ipo.fee))}</button>`).join('')}</div></div></div>${riv}`;
}

// ================= v5.3: MULTI-KASIR (maks 4 per toko) =================
const KAS_W = 90, KAS_X = k => 1176 - (k - 1) * 94;
function newKas() { return { n: 1, st: {}, comp: 0 }; }
function kasSan(k) { k = Object.assign(newKas(), k || {}); k.n = Math.max(1, Math.min(D.kasir.max, k.n | 0)); k.st = k.st || {}; Object.keys(k.st).forEach(i => { if (+i > k.n || !k.st[i]) delete k.st[i]; }); if (k.comp > k.n || k.comp === 1) k.comp = 0; return k; }
const kasMulti = () => S.kas && S.kas.n > 1;
const kasOpen = k => k === 1 || !!(S.kas.st[k] || apSlotOf(k));
const kasScale = () => D.kasir.locScale[baseId(HQ().cur)] || 1.2;
const kasPrice = k => { const p = D.kasir.price[k - 2]; return p ? { cash: Math.round(p.cash * kasScale() / 1e6) * 1e6, dia: Math.round(p.dia * kasScale()) } : null; };
const kasirQk = k => queueOf('kasir').filter(c => (c.kc || 1) === k && !c.path.length);
function kasPos(k, i) { if (!kasMulti()) return kasirQueuePos(i); const x = KAS_X(k) + KAS_W / 2; return i < 5 ? { x, y: 512 + i * 30 } : { x: x - (i - 4) * 18, y: 636 }; }
function kasAssign(c) { if (!kasMulti()) { c.kc = 1; return; } let best = 1, bn = 1e9; for (let k = 1; k <= S.kas.n; k++) { if (!kasOpen(k)) continue; const n = queueOf('kasir').filter(x => (x.kc || 1) === k).length; if (n < bn) { bn = n; best = k; } } c.kc = best; }
const kasRun = {};
function kasTick(dt) {
  if (!S.kas) return; customers.forEach(c => { if (c.state === 'kasir' && c.kc > 1 && !kasOpen(c.kc)) c.kc = 1; });
  for (let k = 2; k <= S.kas.n; k++) {
    if (!S.kas.st[k]) { if (kasRun[k]) { kasRun[k].c.compProg = 0; delete kasRun[k]; } continue; }
    let r = kasRun[k]; if (r && !(customers.includes(r.c) && r.c.state === 'kasir' && !r.c.path.length && r.c.kc === k)) { r.c.compProg = 0; r = kasRun[k] = null; }
    if (!r) { const c = kasirQk(k)[0]; if (!c) continue; r = kasRun[k] = { c, t: 0, dur: (D.kasir.base + D.kasir.perItem * c.items.length) * (vipOn() ? 1 - D.vip.comp : 1) }; }
    r.t += dt; r.c.compProg = Math.min(1, r.t / r.dur);
    if (r.t >= r.dur) { delete kasRun[k]; r.c.compProg = 0; addChillerDrink(r.c); finalizeCheckout(r.c, { promo: true, member: Math.random() < 0.7, auto: true, comp: true }); }
  }
}
const kasWage = () => Object.keys(S.kas ? S.kas.st : {}).length * D.kasir.wage;
function kasStaffLook(k) { const s = S.kas.st[k]; if (!s) return null; const st = locStyle(); return seeded(s.seed, () => { const L = P.make('kasir'); Object.assign(L, { skin: pick(CREW_SKINS), shirt: st.uniform || L.shirt, hair: pick(CREW_HAIR), hairStyle: pick(['short', 'long', 'bun', 'spiky']) }); if (Math.random() < 0.5) L.hijab = pick(['#ffffff', st.trim || '#e0f2f1', '#f8bbd0']); if (st.batik) L.batik = true; return L; }); }
function drawMiniKasir(g, k) {
  const x = KAS_X(k), y0 = KASIR.y0, y1 = KASIR.y1, h = KASIR.h, kc = theme().kasir || ['#6d4c41', '#8d6e63', '#4e342e'], tt = y1 - h;
  box3d(g, x, y0, y1, KAS_W, h, kc[0], kc[1], kc[2]);
  rr(g, x + 34, tt - 36, 40, 30, 4, '#263238'); rr(g, x + 37, tt - 33, 34, 21, 2, '#4fc3f7'); g.fillStyle = '#263238'; g.fillRect(x + 50, tt - 6, 8, 5);
  rr(g, x + 6, tt - 14, 22, 12, 3, '#37474f'); txt(g, 'KASIR ' + k, x + KAS_W / 2, y1 - 18, 12, '#fff');
  rr(g, x + 4, tt - 50, 34, 14, 5, '#ffeb3b'); txt(g, '🛒' + k, x + 21, tt - 43, 9, '#3e2723');
}
function drawMultiKasir(list) {
  for (let k = 1; k <= S.kas.n; k++) {
    list.push({ y: KASIR.y1, f: () => sprite('kas' + k, 'mk' + k + styleSig(), KAS_X(k) - 8, KASIR.y0 - KASIR.h - 56, KAS_W + 30, KASIR.h + 76, g => drawMiniKasir(g, k)) });
    if (k === 1) continue; const px = KAS_X(k) + 60;
    list.push({ y: 420, f: () => {
      const a = apSlotOf(k);
      if (a) { P.draw(ctx, compLook(a.def), px, 420, 0, false); const nm = personOf(a.def), w = nm.length * 6 + 14; rr(ctx, px - w / 2, 322, w, 14, 7, '#1565c0'); txt(ctx, nm, px, 329, 8.5, '#fff'); return; }
      const s = S.kas.st[k]; if (s) { P.draw(ctx, kasStaffLook(k), px, 420, 0, false); const w = s.name.length * 6 + 14; rr(ctx, px - w / 2, 322, w, 14, 7, locStyle().uniform || '#0b7a5a'); txt(ctx, s.name, px, 329, 8.5, '#fff'); return; }
    } });
    list.push({ y: KASIR.y1 + 1, f: () => { if (kasOpen(k)) return; rr(ctx, KAS_X(k) + 12, KASIR.y0 + 6, 66, 20, 6, '#b71c1c'); txt(ctx, '⛔ TUTUP', KAS_X(k) + 45, KASIR.y0 + 16, 11, '#fff'); } });
  }
}
function kasTap(p) { if (!kasMulti()) return 0; if (p.x < KAS_X(S.kas.n) - 8 || p.y < KASIR.y0 - KASIR.h - 40 || p.y > 654) return 0; for (let k = 1; k <= S.kas.n; k++) if (p.x >= KAS_X(k) - 4 && p.x <= KAS_X(k) + KAS_W + 4) return k; return 0; }
function buyKasir(how) {
  const k = S.kas.n + 1, pr = kasPrice(k); if (!pr) return false; const c = pr.cash, d = diaDisc(pr.dia);
  if (S.cash < c || S.diamonds < d) { SFX.err(); return false; }
  S.cash -= c; S.diamonds -= d; S.stats.diaSpent += d; day.capex += c; S.kas.n = k; spriteCache.clear(); staticKey = ''; SFX.level(); save(); cloudSave(true); float(640, 300, `🛒 Kasir ${k} terpasang! Tugaskan petugas agar buka.`, '#0b7a5a'); return true;
}
function openKasirs() {
  AP.assign = apAssign(); const K = S.kas, nx = kasPrice(K.n + 1), a = activeComp();
  const rows = []; for (let k = 1; k <= K.n; k++) { const s = K.st[k];
    rows.push(`<div class="card row"><span style="font-size:28px">🛒</span><div style="flex:1"><b>Kasir ${k}</b> ${kasOpen(k) ? '<span class="ptag ok">BUKA</span>' : '<span class="ptag">TUTUP — belum ada petugas</span>'}<br><span class="muted" style="font-size:13px">${k === 1 ? 'Kasir utama: kamu (manual)' + AP.assign.list.filter(w => w.k === 1).map(w => ` + 🧑‍⚕️ ${esc(personOf(w.def))}${w.helper ? ' (bantu)' : ''}`).join('') : s ? `👤 ${esc(s.name)} · gaji ${rp(D.kasir.wage)}/hari` : apSlotOf(k) ? `🧑‍⚕️ ${esc(personOf(apSlotOf(k).def))} (APING, otomatis)` : 'Kosong — rekrut kasir / pekerjakan APING lagi'} · antre ${queueOf('kasir').filter(c => (c.kc || 1) === k).length}</span></div>
      ${k > 1 ? (s ? `<button class="btn small sec" data-kf="${k}">Berhentikan</button>` : `<button class="btn small" data-kh="${k}">👤 Rekrut kasir</button>${a ? `<button class="btn small sec" data-kc="${k}">🧑‍⚕️ Tugaskan pendamping</button>` : ''}`) : ''}${k > 1 && K.comp === k ? `<button class="btn small sec" data-kc="0">↩️ Pendamping ke Kasir 1</button>` : ''}</div>`); }
  modal(`<h2>🛒 Kasir — ${esc(storeName())} <span class="muted" style="font-size:14px">${K.n}/${D.kasir.max}</span></h2>
    <div class="card small">🧑‍⚕️ <b>Semua apoteker pendamping (APING) yang kamu punya melayani bersamaan</b>: satu di Kasir 1, sisanya otomatis menjaga kasir kosong (atau membantu Kasir 1). Pelanggan otomatis memilih antrean terpendek di kasir yang <b>buka</b>. Kasir tambahan butuh petugas (kasir rekrutan atau apoteker pendamping); kasir tanpa petugas tutup. Kamu tetap bisa melayani kasir mana pun dengan mengetuknya.</div>${rows.join('')}
    ${nx ? `<div class="card row prem"><div style="flex:1"><b>➕ Pasang Kasir ${K.n + 1}</b><br><span class="muted" style="font-size:13px">Investasi jangka panjang — harga naik tiap kasir & menyesuaikan lokasi (×${kasScale().toFixed(2)}).</span></div><span class="price">${rp(nx.cash)} + 💎 ${diaDisc(nx.dia)}</span><button class="btn gold" id="kbuy" ${S.cash >= nx.cash && S.diamonds >= diaDisc(nx.dia) ? '' : 'disabled'}>Pasang</button></div>` : '<div class="card center muted">Semua 4 kasir sudah terpasang.</div>'}
    <div class="row end"><button class="btn sec" id="back">← Toko</button>${closeBtn()}</div>`);
  if ($('#kbuy')) $('#kbuy').onclick = () => { if (buyKasir()) openKasirs(); };
  $$('[data-kh]').forEach(b => b.onclick = () => { const k = +b.dataset.kh; K.st[k] = { name: uniqueName(baseId(HQ().cur), '', usedNames()), seed: rint(1, 1e9), since: S.day }; if (K.comp === k) K.comp = 0; SFX.ok(); save(); openKasirs(); });
  $$('[data-kf]').forEach(b => b.onclick = () => { delete K.st[+b.dataset.kf]; save(); openKasirs(); });
  $$('[data-kc]').forEach(b => b.onclick = () => { const k = +b.dataset.kc; K.comp = k; if (k) delete K.st[k]; if (comp.task) { comp.task.c.compProg = 0; comp.task = null; } save(); openKasirs(); });
  $('#back').onclick = openToko; bindClose();
}

// ================= v5.3: TEMAN, CHAT 1:1, INTIP APOTEK (profil publik) =================
const SOC = { friends: [], reqs: [], blocks: [], chats: [], at: 0, busy: false };
const socOnline = () => giftOnline() && BK.social;
const chatIdOf = (a, b) => [a, b].sort().join('_');
const BADW = ['anjing', 'anjir', 'bangsat', 'babi', 'kontol', 'memek', 'ngentot', 'entot', 'goblok', 'goblog', 'tolol', 'bego', 'kampret', 'jancok', 'jancuk', 'asu', 'tai', 'bajingan', 'keparat', 'pepek', 'fuck', 'fucking', 'shit', 'bitch', 'asshole', 'dick', 'bastard', 'cunt', 'motherfucker'];
const BADRE = new RegExp('\\b(' + BADW.join('|') + ')\\b', 'gi');
const cleanText = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 200).replace(BADRE, m => m[0] + '*'.repeat(m.length - 1));
function unreadN() { if (!session) return 0; return SOC.chats.filter(c => c.lastFrom && c.lastFrom !== session.uid && c.lastAt > ((S.social.readAt || {})[c.id] || 0)).length; }
const reqInN = () => session ? SOC.reqs.filter(r => r.to === session.uid && r.status === 'pending' && !SOC.blocks.includes(r.from)).length : 0;
async function pollSocial(force) { // polling ringan (hemat kuota): maks 1× / 2 menit kecuali dipaksa
  if (!socOnline() || SOC.busy) return; if (!force && Date.now() - SOC.at < 120000) return; SOC.busy = true; SOC.at = Date.now(); const me = session.uid, X = BK.social;
  try {
    const [reqs, fr, bl, ch] = await Promise.all([X.listReqs(me), X.listFriends(me), X.listBlocks(me), X.listChats(me)]);
    SOC.reqs = reqs; SOC.friends = fr; SOC.blocks = bl; SOC.chats = ch.sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
    for (const r of reqs.filter(r => r.from === me && r.status === 'accepted')) { // permintaanku diterima → tambahkan di daftarku & bersihkan
      if (!fr.some(f => f.uid === r.to)) { const c = await X.getPublic(r.to).catch(() => null); await X.addFriend(me, r.to, { name: (c && c.name) || 'Teman', apotekName: (c && c.apotekName) || 'Apotek', code: (c && c.code) || '' }); SOC.friends.push({ uid: r.to, name: (c && c.name) || 'Teman', apotekName: (c && c.apotekName) || 'Apotek' }); }
      await X.deleteReq(r.id).catch(() => {}); }
    for (const r of reqs.filter(r => r.from === me && r.status === 'declined')) await X.deleteReq(r.id).catch(() => {});
  } catch (e) { console.warn('sosial', e && (e.code || e.message)); }
  SOC.busy = false; hudCache = ''; pushPublic();
}
// ---- profil publik: ringkasan saja (tanpa simpanan), maks 1× / 5 menit ----
function snapStore() { try { const v = $('#cv'), c = document.createElement('canvas'), fh = v.height * BOTTOM / H; c.width = 480; c.height = Math.round(480 * fh / v.width); const g = c.getContext('2d'); g.fillStyle = '#eef3f1'; g.fillRect(0, 0, c.width, c.height); g.drawImage(v, 0, 0, v.width, fh, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.62); } catch (e) { return ''; } }
function publicSummary() {
  const H = HQ(), a = allOmset(), x = H.ipo;
  if (H.cur === 'pusat') { const sn = snapStore(); if (sn) try { localStorage.setItem('asm_snap', sn); } catch (e) {} }
  return { name: (S.playerName || 'Apoteker').slice(0, 24), apotekName: (S.apotekName || 'Apotek').slice(0, 24), level: S.level | 0, frameId: S.frameId || '', logoId: S.logoId || '', code: S.gift.code || '', rep: Math.round(S.rep), rating: +avgRating().toFixed(2),
    branches: Object.keys(H.br).slice(0, 60).map(id => ({ n: storeName(id).slice(0, 32), i: storeIcon(id), m: storeOmset(id).month })), monthKey: monthKey(), monthOmset: a.month,
    lux: (H.lux || []).slice(0, 20), prestige: prestige(), title: prestigeTitle().slice(0, 40), snap: (localStorage.getItem('asm_snap') || '').slice(0, 150000), ipo: x && x.listed ? { t: x.tick, px: Math.round(x.px), own: +x.own.toFixed(3) } : {} };
}
async function pushPublic(force) { if (!socOnline()) return; if (!force && Date.now() - (S.social.lastPub || 0) < 305000) return; S.social.lastPub = Date.now(); try { await BK.social.setPublic(session.uid, publicSummary()); } catch (e) { console.warn('profil publik', e && (e.code || e.message)); } }
// ---- UI teman ----
async function openFriends(msg) {
  if (!socOnline()) { modal(`<h2>👫 Teman & Chat</h2><div class="demo">Butuh akun online (Menu → Daftar / Masuk).</div><div class="row end">${closeBtn()}</div>`); return bindClose(); }
  if (!SOC.at) { modal(`<h2>👫 Teman & Chat</h2><div class="muted">⏳ Memuat…</div>`); await pollSocial(true); }
  const me = session.uid, inc = SOC.reqs.filter(r => r.to === me && r.status === 'pending' && !SOC.blocks.includes(r.from)), out = SOC.reqs.filter(r => r.from === me && r.status === 'pending');
  const chatOf = f => SOC.chats.find(c => c.id === chatIdOf(me, f.uid)), unr = f => { const c = chatOf(f); return c && c.lastFrom && c.lastFrom !== me && c.lastAt > ((S.social.readAt || {})[c.id] || 0); };
  modal(`<h2>👫 Teman & Chat <span class="muted" style="font-size:14px">· kodemu <b>${esc(S.gift.code || '…')}</b></span></h2>
    <div class="card row"><input id="fcode" maxlength="6" placeholder="Kode pemain teman (6 huruf/angka)" style="flex:1;text-transform:uppercase"><button class="btn" id="fadd">➕ Tambah teman</button><button class="btn sec small" id="fref">🔄</button></div><div id="fmsg" class="muted">${msg || ''}</div>
    ${inc.length ? `<h3>📨 Permintaan masuk (${inc.length})</h3>${inc.map(r => `<div class="card row small"><div style="flex:1">🏪 <b>${esc(r.fromApotek)}</b> · ${esc(r.fromName)} <span class="muted">${esc(r.fromCode)}</span></div><button class="btn small" data-fa="${r.id}">✅ Terima</button><button class="btn small sec" data-fd="${r.id}">✖ Tolak</button><button class="btn small sec" data-fb="${r.from}">🚫 Blokir</button></div>`).join('')}` : ''}
    <h3>👥 Teman (${SOC.friends.length})</h3><div class="flist">${SOC.friends.map(f => `<div class="card row small"><div style="flex:1">🏪 <b>${esc(f.apotekName)}</b> · ${esc(f.name)} ${unr(f) ? '<span class="hbad2">baru</span>' : ''}<br><span class="muted" style="font-size:12px">${chatOf(f) ? '💬 ' + esc((chatOf(f).last || '').slice(0, 40)) : 'Belum ada obrolan'}</span></div>
      <button class="btn small" data-fc="${f.uid}">💬 Chat</button><button class="btn small sec" data-fp="${f.uid}">👁️ Intip</button><button class="btn small sec" data-fr="${f.uid}">Hapus</button><button class="btn small sec" data-fb="${f.uid}">🚫</button></div>`).join('') || '<div class="card muted center">Belum ada teman. Tukar kode pemain lalu tambahkan di atas.</div>'}</div>
    ${out.length ? `<div class="muted" style="font-size:13px">⏳ Menunggu: ${out.map(r => `<span class="ptag">${esc(r.to.slice(0, 6))}… <a href="#" data-fx="${r.id}">batal</a></span>`).join(' ')}</div>` : ''}
    ${SOC.blocks.length ? `<div class="muted" style="font-size:13px">🚫 Diblokir: ${SOC.blocks.map(b => `<span class="ptag">${esc(b.slice(0, 6))}… <a href="#" data-fu="${b}">buka</a></span>`).join(' ')}</div>` : ''}
    <div class="muted" style="font-size:12px">Chat hanya dengan teman yang saling menerima. Pesan maks 200 huruf; kata kasar disensor otomatis. Channel global tidak disediakan (boros kuota gratis).</div>
    <div class="row end"><button class="btn sec" id="back">← Profil</button>${closeBtn()}</div>`, true);
  const X = BK.social, act = async (f, ok) => { try { await f(); SOC.at = 0; await pollSocial(true); openFriends(ok); } catch (e) { $('#fmsg').textContent = '⚠️ ' + (e && (e.code || e.message)); SFX.err(); } };
  $('#fadd').onclick = () => act(async () => { const code = $('#fcode').value.trim().toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(code)) throw new Error('Kode 6 huruf/angka'); const t = await BK.gift.getCode(code); if (!t) throw new Error('Kode tidak ditemukan'); if (t.uid === me) throw new Error('Itu kodemu sendiri'); if (SOC.friends.some(f => f.uid === t.uid)) throw new Error('Sudah berteman');
    const back = SOC.reqs.find(r => r.from === t.uid && r.to === me && r.status === 'pending'); if (back) { await X.respond(back.id, 'accepted'); await X.addFriend(me, t.uid, { name: t.name || '', apotekName: t.apotekName || '', code }); return; }
    await X.sendReq(t.uid, { fromName: (S.playerName || 'Apoteker').slice(0, 24), fromApotek: (S.apotekName || 'Apotek').slice(0, 24), fromCode: S.gift.code || '' }); }, '📨 Permintaan pertemanan terkirim.');
  $('#fref').onclick = () => act(async () => {}, '🔄 Diperbarui.');
  $$('[data-fa]').forEach(b => b.onclick = () => act(async () => { const r = SOC.reqs.find(x => x.id === b.dataset.fa); await X.respond(r.id, 'accepted'); await X.addFriend(me, r.from, { name: r.fromName, apotekName: r.fromApotek, code: r.fromCode }); }, '✅ Teman ditambahkan.'));
  $$('[data-fd]').forEach(b => b.onclick = () => act(() => X.respond(b.dataset.fd, 'declined'), 'Permintaan ditolak.'));
  $$('[data-fx]').forEach(b => b.onclick = e => { e.preventDefault(); act(() => X.deleteReq(b.dataset.fx), 'Dibatalkan.'); });
  $$('[data-fu]').forEach(b => b.onclick = e => { e.preventDefault(); act(() => X.unblock(me, b.dataset.fu), 'Blokir dibuka.'); });
  $$('[data-fr]').forEach(b => b.onclick = () => { if (confirm('Hapus teman ini?')) act(() => X.removeFriend(me, b.dataset.fr), 'Teman dihapus.'); });
  $$('[data-fb]').forEach(b => b.onclick = () => { if (confirm('Blokir pemain ini? Dia tidak bisa mengirim pesan / permintaan lagi.')) act(async () => { await X.block(me, b.dataset.fb); await X.removeFriend(me, b.dataset.fb).catch(() => {}); const r = SOC.reqs.find(x => x.from === b.dataset.fb && x.to === me); if (r) await X.deleteReq(r.id).catch(() => {}); }, '🚫 Diblokir.'); });
  $$('[data-fc]').forEach(b => b.onclick = () => openChat(SOC.friends.find(f => f.uid === b.dataset.fc)));
  $$('[data-fp]').forEach(b => b.onclick = () => openPeek(b.dataset.fp));
  $('#back').onclick = openProfilHub; bindClose();
}
let chatUnsub = null, chatWatch = 0, chatLastSend = 0;
function chatStop() { if (chatUnsub) { try { chatUnsub(); } catch (e) {} chatUnsub = null; } clearInterval(chatWatch); }
function openChat(f) {
  if (!f || !socOnline()) return; chatStop(); const me = session.uid, cid = chatIdOf(me, f.uid);
  modal(`<div id="chatbox"><h2>💬 ${esc(f.apotekName)} <span class="muted" style="font-size:14px">· ${esc(f.name)}</span></h2><div class="chatl" id="chl"><div class="muted center">⏳ Memuat…</div></div>
    <div class="row"><input id="chin" maxlength="200" placeholder="Tulis pesan (maks 200)…" style="flex:1"><span id="chc" class="muted">0/200</span><button class="btn" id="chs">Kirim</button></div><div id="chm" class="muted" style="font-size:12px"></div>
    <div class="row between"><div><button class="btn small sec" id="chrep">⚠️ Laporkan</button><button class="btn small sec" id="chblk">🚫 Blokir</button><button class="btn small sec" id="chpk">👁️ Intip apotek</button></div><div><button class="btn sec" id="back">← Teman</button><button class="btn sec" id="cl">Tutup</button></div></div></div>`);
  const render = ms => { const el = $('#chl'); if (!el) return chatStop(); el.innerHTML = ms.length ? ms.map(m => `<div class="msg ${m.from === me ? 'me' : ''}"><span>${esc(cleanText(m.text))}</span><small>${new Date(m.at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })}</small></div>`).join('') : '<div class="muted center">Belum ada pesan — sapa temanmu! 👋</div>'; el.scrollTop = el.scrollHeight; S.social.readAt[cid] = Date.now(); const c = SOC.chats.find(x => x.id === cid); if (c) c.readSeen = 1; hudCache = ''; };
  chatUnsub = BK.social.watchMsgs(cid, render, e => { $('#chm').textContent = '⚠️ ' + (e.code || e.message); });
  chatWatch = setInterval(() => { if (!$('#chatbox') || $('#modal').classList.contains('hidden')) chatStop(); }, 1000); // listener hanya hidup selama chat terbuka (hemat kuota)
  const inp = $('#chin'); inp.oninput = () => { $('#chc').textContent = inp.value.length + '/200'; };
  const send = async () => { const t = cleanText(inp.value); if (!t) return; if (Date.now() - chatLastSend < 1500) { $('#chm').textContent = '⏳ Pelan-pelan… (maks 1 pesan / 1,5 dtk)'; return; } chatLastSend = Date.now(); inp.value = ''; $('#chc').textContent = '0/200';
    try { await BK.social.sendMsg(cid, me, t); $('#chm').textContent = ''; const c = SOC.chats.find(x => x.id === cid); if (c) Object.assign(c, { last: t, lastFrom: me, lastAt: Date.now() }); else SOC.chats.unshift({ id: cid, last: t, lastFrom: me, lastAt: Date.now() }); } catch (e) { $('#chm').textContent = '⚠️ Gagal kirim: ' + (/permission/.test(e.code || '') ? 'pertemanan belum aktif di kedua sisi (temanmu perlu membuka game sekali setelah kamu menerima), diblokir, atau terlalu cepat' : (e.code || e.message)); inp.value = t; } };
  $('#chs').onclick = send; inp.onkeydown = e => { if (e.key === 'Enter') send(); };
  $('#chrep').onclick = async () => { const r = prompt('Alasan laporan: spam / kasar / penipuan / lainnya', 'kasar'); if (!r) return; const reason = ['spam', 'kasar', 'penipuan'].includes(r.trim().toLowerCase()) ? r.trim().toLowerCase() : 'lainnya'; try { await BK.social.report({ from: me, target: f.uid, reason, text: r.slice(0, 300), chatId: cid }); $('#chm').textContent = '✅ Laporan terkirim. Terima kasih.'; } catch (e) { $('#chm').textContent = '⚠️ ' + (e.code || e.message); } };
  $('#chblk').onclick = async () => { if (!confirm('Blokir pemain ini?')) return; try { await BK.social.block(me, f.uid); await BK.social.removeFriend(me, f.uid).catch(() => {}); chatStop(); SOC.at = 0; openFriends('🚫 Diblokir.'); } catch (e) { $('#chm').textContent = '⚠️ ' + (e.code || e.message); } };
  $('#chpk').onclick = () => { chatStop(); openPeek(f.uid); };
  $('#back').onclick = () => { chatStop(); openFriends(); }; $('#cl').onclick = () => { chatStop(); closeModal(); };
}
async function openPeek(uid) {
  if (!socOnline()) return; modal(`<h2>👁️ Intip Apotek</h2><div class="muted">⏳ Memuat profil publik…</div>`);
  let p = null; try { p = await BK.social.getPublic(uid); } catch (e) {}
  if (!p) { modal(`<h2>👁️ Intip Apotek</h2><div class="card muted center">Profil publik belum tersedia (pemain belum main sejak v5.3).</div><div class="row end">${closeBtn()}</div>`); return bindClose(); }
  const lux = (p.lux || []).map(id => D.luxury.find(x => x.id === id)).filter(Boolean), tot = (p.branches || []).reduce((a, b) => a + (b.m || 0), 0);
  modal(`<h2>👁️ ${esc(p.apotekName)} <span class="muted" style="font-size:14px">· milik ${esc(p.name)}</span></h2>
    <div class="row top" style="gap:12px"><div style="flex:1.2">${p.snap ? `<img class="peeksnap" src="${p.snap}" alt="Toko pusat">` : '<div class="card center muted">📷 Belum ada foto toko</div>'}<div class="muted" style="font-size:11px">Foto toko pusat (hanya-baca) · diperbarui ${p.updatedAt ? new Date(p.updatedAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' : '-'}</div></div>
      <div class="card" style="flex:1"><div class="row">${badgeImg(p.frameId, p.logoId, 70)}<div><b style="font-size:18px">Lv ${p.level}</b> · ${esc(p.title || '')}<br>⭐ ${(+p.rating || 0).toFixed(1)} · reputasi ${p.rep}/100 · 👑 prestise ${p.prestige || 0}${p.code ? `<br>kode <b>${esc(p.code)}</b>` : ''}${p.ipo && p.ipo.t ? `<br>📈 ${esc(p.ipo.t)} Rp${(+p.ipo.px).toLocaleString('id-ID')} · milik ${Math.round(p.ipo.own * 100)}%` : ''}</div></div>
        <b>🧾 Omset ${esc(p.monthKey || '')} per toko</b><table class="rep small">${(p.branches || []).map(b => `<tr><td>${esc(b.i || '')} ${esc(b.n)}</td><td>${rpShort(b.m || 0)}</td></tr>`).join('')}<tr><td><b>Σ Total</b></td><td><b>${rpShort(p.monthOmset || tot)}</b></td></tr></table></div></div>
    ${lux.length ? `<div class="card"><b>🏁 Aset mewah (${lux.length})</b><div class="peeklux">${lux.map(x => `<div><img src="assets/luxury/${x.id}.webp" alt=""><small>${esc(x.name)}</small></div>`).join('')}</div></div>` : ''}
    <div class="row end">${uid !== session.uid && !SOC.friends.some(f => f.uid === uid) && p.code ? `<button class="btn sec" id="padd">➕ Tambah teman</button>` : ''}${closeBtn()}</div>`, true);
  if ($('#padd')) $('#padd').onclick = async () => { try { await BK.social.sendReq(uid, { fromName: (S.playerName || 'Apoteker').slice(0, 24), fromApotek: (S.apotekName || 'Apotek').slice(0, 24), fromCode: S.gift.code || '' }); $('#padd').textContent = '📨 Terkirim'; $('#padd').disabled = true; } catch (e) { $('#padd').textContent = '⚠️ ' + (e.code || 'gagal'); } };
  bindClose();
}
// ---- DEV: prompt verifikasi jelas + cek ulang saat fokus ----
function devPrompt() {
  modal(`<h2>🛠️ Hadiah DEV 1.000.000 💎 menunggu</h2><div class="card">Email <b>${esc(session.email)}</b> belum diverifikasi.<ol style="margin:6px 0 0;padding-left:20px"><li>Ketuk <b>Kirim ulang verifikasi</b>.</li><li>Buka email dari Firebase (cek folder <b>Spam</b>), klik link-nya.</li><li>Kembali ke game — hadiah masuk otomatis, atau ketuk <b>Saya sudah verifikasi</b>.</li></ol></div>
    <div class="row"><button class="btn sec" id="resend">📧 Kirim ulang verifikasi</button><button class="btn gold" id="recheck">🔄 Saya sudah verifikasi</button></div><div id="vmsg" class="muted"></div><div class="row end"><button class="btn sec" id="later">Nanti</button></div>`);
  $('#resend').onclick = async () => { try { await BK.sendVerification(); $('#vmsg').textContent = '📧 Email verifikasi dikirim. Cek juga folder spam.'; } catch (e) { $('#vmsg').textContent = authErr(e); } };
  $('#recheck').onclick = async () => { $('#vmsg').textContent = '⏳ Memeriksa…'; try { await BK.reloadUser(); } catch (e) {} if (!devCheck()) $('#vmsg').textContent = '⚠️ Belum terverifikasi. Klik link di email dulu, lalu coba lagi.'; };
  $('#later').onclick = closeModal;
}
let devFocusAt = 0;
async function devRecheck() { // dipanggil saat tab kembali fokus
  if (!session || session.kind !== 'user' || !BK || !BK.currentUser || S.devGrant1M) return; const u = BK.currentUser(); if (!u || (u.email || '').toLowerCase() !== D.devEmail || u.emailVerified) return;
  if (Date.now() - devFocusAt < 8000) return; devFocusAt = Date.now(); try { await BK.reloadUser(); } catch (e) { return; } devCheck();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { devRecheck(); pollSocial(); } });
window.addEventListener('focus', () => devRecheck());

function defaultState() {
  return { v: 5, sv: '5.7', seen55: true, seen56: true, seen57: true, tut56: 0, ul56all: false, recent56: [], newf56: [], wseed: Math.floor(Math.random() * 1e9) + 1, cash: 1500000, diamonds: D.startDiamonds ?? 5, xp: 0, level: 1, rep: 50, day: 1, shelves: 4,
    theme: 'standar', ownedThemes: ['standar'], vehicle: null, ownedVehicles: [],
    stock: freshStock(1), ratings: [], reviews: [], members: 0, muted: false,
    starterBought: false, tutorialDone: false, totalServed: 0, notice: null,
    apotekName: '', playerName: '', spg: [], merch: [], clean: 100, tempDay: 0,
    month: monthKey(), monthOmset: 0, lastMonth: null, claimed: {}, login: { last: '', streak: 0, best: 0 }, quizDay: 0, ach: {},
    stats: { rxOk: 0, referOk: 0, upRel: 0, inspPass: 0, quizOk: 0, totalOmset: 0, podium: 0, diaSpent: 0, scanned: 0 }, reviewCount: 0, savedAt: 0,
    // v5
    shelfCats: D.shelfOrder.slice(), frameId: '', logoId: '', ownedFrames: [], ownedLogos: [], premiumSpg: [],
    boost: { x2Until: 0, autoDay: 0, fastDay: 0, shield: 0, supDay: 0 }, branchPass: false, devGrant1M: false, walletApplied: 0, walletCashApplied: 0, orders: [],
    // v5.1
    comp: { own: { magang: 0, senior: 0, ahli: 0 }, active: '', skins: [], skin: '' }, vipUntil: 0, vipClaim: '', perks: { premShelf: false }, freeDia: { d: '', n: 0 },
    // v5.2
    hq: defaultHQ(),
    // v5.3
    interior: [], impulse: false, mp: newMp(), kas: newKas(), social: { readAt: {}, lastPub: 0 }, album: { got: [] }, gift: { d: '', n: 0, dia: 0, cash: 0, rd: '', rdia: 0, log: [] }, tour53: true };
}
function sanitize(m) {
  m.topup = topupSan(m.topup);
  m.hq = sanitizeHQ(m.hq); syncRnd(m);
  D.products.forEach(p => { if (!Array.isArray(m.stock[p.id])) m.stock[p.id] = batchesFor(p, m.day); });
  m.ownedThemes = (m.ownedThemes || ['standar']).filter(t => D.themes.some(x => x.id === t)); if (!m.ownedThemes.includes('standar')) m.ownedThemes.unshift('standar');
  if (!m.ownedThemes.includes(m.theme)) m.theme = 'standar';
  m.ownedVehicles = (m.ownedVehicles || []).filter(v => D.vehicles.some(x => x.id === v)); if (!m.ownedVehicles.includes(m.vehicle)) m.vehicle = null;
  m.shelves = Math.min(D.maxShelves, Math.max(4, m.shelves || 4));
  const d0 = defaultState(); m.stats = Object.assign(d0.stats, m.stats || {}); m.login = Object.assign(d0.login, m.login || {});
  m.spg = (m.spg || []).filter(x => D.spgRoles.some(r => r.id === x.role)); m.merch = (m.merch || []).filter(id => D.merch.some(x => x.id === id));
  m.reviews = (m.reviews || []).map((r, i) => Object.assign({ id: 'r' + i + '_' + (r.day || 0), ts: Date.now(), tag: '', reply: null }, r)); m.claimed = m.claimed || {}; m.reviewCount = Math.max(m.reviewCount || 0, m.reviews.length);
  // v5
  m.perks = Object.assign({ premShelf: false }, m.perks || {});
  const okCat = c => catById[c] && c !== 'keras' && !catById[c].fixture && !(catById[c].loc && !catById[c].loc.includes(baseId(m.hq.cur))) && !(catById[c].exclusive && !m.perks.premShelf);
  m.shelfCats = Array.from({ length: D.maxShelves }, (_, i) => okCat((m.shelfCats || [])[i]) ? m.shelfCats[i] : D.shelfOrder[i]);
  m.ownedFrames = (m.ownedFrames || []).filter(id => D.frames.some(f => f.id === id)); m.ownedLogos = (m.ownedLogos || []).filter(id => D.logos.some(f => f.id === id));
  if (!m.ownedFrames.includes(m.frameId)) m.frameId = ''; if (!m.ownedLogos.includes(m.logoId)) m.logoId = '';
  m.premiumSpg = (m.premiumSpg || []).filter(id => D.premiumSpg.some(x => x.id === id));
  m.boost = Object.assign(d0.boost, m.boost || {}); m.orders = (m.orders || []).filter(o => o && prodById[o.id] && o.n > 0);
  // v5.1
  m.comp = Object.assign({ own: {}, active: '', skins: [], skin: '' }, m.comp || {}); m.comp.own = Object.assign({ magang: 0, senior: 0, ahli: 0 }, m.comp.own || {});
  D.companions.forEach(d => { m.comp.own[d.id] = Math.max(0, Math.min(d.maxLv, Math.floor(+m.comp.own[d.id] || 0))); });
  if (!(m.comp.own[m.comp.active] > 0)) { const best = [...D.companions].reverse().find(d => m.comp.own[d.id] > 0); m.comp.active = best ? best.id : ''; }
  m.comp.skins = (m.comp.skins || []).filter(id => D.compSkins.some(x => x.id === id)); if (!m.comp.skins.includes(m.comp.skin)) m.comp.skin = '';
  m.vipUntil = Math.max(0, +m.vipUntil || 0); m.vipClaim = m.vipClaim || ''; m.freeDia = Object.assign({ d: '', n: 0 }, m.freeDia || {}); const osv55 = m.sv; const osv57 = osv55; m.sv = '5.7'; sanitize53(m); if (osv55 !== '5.5' && osv55 !== '5.6') m.seen55 = false; sanitize55(m); sanitize56(m, osv55); if (osv57 && osv57 !== '5.7') m.seen57 = false; sanitize57(m); m.coin = coinSan(m.coin); m.pet = petSan(m.pet); m.racik = racikSan(m.racik); m.langka = langkaSan(m.langka); m.celeb = celebSan(m.celeb); m.rival = rivalSan(m.rival); m.wseed = (m.wseed | 0) || Math.floor(Math.random() * 1e9) + 1; m.seen54 = !!m.seen54; m.mp = mpSan(m.mp); m.kas = kasSan(m.kas); m.social = Object.assign({ readAt: {}, lastPub: 0 }, m.social || {}); Object.values(m.hq.stores).forEach(st => { st.mp = mpSan(st.mp); st.kas = kasSan(st.kas); }); m.hq.ipo = ipoSan(m.hq.ipo); ensureAllStocks(m);
  m.v = 5; return m;
}
function readKey(k) { try { const s = JSON.parse(localStorage.getItem(k)); if (s && (s.v === 5 || s.v === 4)) { const old = !['5.4', '5.5', '5.6', '5.7'].includes(s.sv), m = sanitize(Object.assign(defaultState(), s)); if (old) m.notice = noticeFor(s.sv); return m; } } catch (e) {} return null; }
const V52_NOTICE = 'Update v5.2! 🏛️ Kantor Pusat baru (tombol HQ): buka cabang di Bandung, Surabaya, Bali & lainnya, kelola omset lewat investasi, bisnis sampingan, marketing, CSR, R&D, pinjaman & aset, plus event acak dan tender. Progresmu tetap aman.';
const V51_NOTICE = 'Game diperbarui ke v5.1! Baru: 🧑‍⚕️ Apoteker Pendamping yang menangani kasir sendiri (menu 👥 Tim), 👑 Prime Pass, Koleksi Premium eksklusif, dan 💎 kini 3× lebih bernilai (tukar ke kas hanya 1 💎 = Rp12.500). Top-up sementara "Segera hadir" dan tidak ada permata gratis lagi. Progresmu tetap aman.';
function readLegacy() { // simpanan versi lama di perangkat ini → { state, key } (tidak dihapus di sini)
  try { const s = JSON.parse(localStorage.getItem(LEGACY_KEYS[0])); if (s && s.v === 3) { const m = sanitize(Object.assign(defaultState(), s, { v: 4 })); m.notice = 'Progres v3 kamu dipindahkan ke v4: akun, SPG, merchandise, ulasan & peringkat bulanan.'; return { state: m, key: LEGACY_KEYS[0] }; } } catch (e) {}
  try { const o = JSON.parse(localStorage.getItem(LEGACY_KEYS[1]));
    if (o && o.v === 2) { const m = sanitize(Object.assign(defaultState(), o, { v: 4, stock: Object.assign(freshStock(o.day || 1), o.stock || {}) })); m.tutorialDone = false;
      m.notice = 'Game diperbarui ke v4. Progres v2 kamu tetap aman.'; return { state: m, key: LEGACY_KEYS[1] }; } } catch (e) {}
  try { const o = JSON.parse(localStorage.getItem(LEGACY_KEYS[2]));
    if (o && o.stock) { const d = defaultState(); Object.assign(d, { level: o.level || 1, rep: o.rep ?? 50, day: o.day || 1, diamonds: o.diamonds || 20, shelves: o.shelves, ownedThemes: o.ownedThemes, theme: o.theme, ownedVehicles: o.ownedVehicles, vehicle: o.vehicle });
      d.cash = 1500000 + (d.level - 1) * 250000; d.stock = freshStock(d.day); sanitize(d);
      d.notice = 'Simpanan versi lama dipindahkan: level, hari, permata, rak, tema & kendaraan tetap. Uang kini Rupiah dan stok diisi ulang.'; return { state: d, key: LEGACY_KEYS[2] }; } } catch (e) {}
  return null;
}
let session = null; // { kind: 'guest'|'user', uid, email, key }
let cloudDirty = false, lastCloud = 0, lastAuto = 0, syncState = '', autoT = 0;
function save() { if (!session) return; S.savedAt = Date.now(); if (S.hq) S.hq.lastTs = S.savedAt; try { localStorage.setItem(session.key, JSON.stringify(S)); } catch (e) {} cloudDirty = true; }
let S = defaultState();

// ---------- STOK (FEFO) ----------
const qty = id => S.stock[id].reduce((s, b) => s + b.q, 0);
const expiredQty = id => S.stock[id].filter(b => b.ed < S.day).reduce((s, b) => s + b.q, 0);
const nextBatch = id => S.stock[id].filter(b => b.q > 0).sort((a, b) => a.ed - b.ed)[0];
function take(id, n) { let exp = 0; const bs = S.stock[id].sort((a, b) => a.ed - b.ed); for (const b of bs) { if (n <= 0) break; const k = Math.min(n, b.q); b.q -= k; n -= k; if (b.ed < S.day) exp += k; } S.stock[id] = bs.filter(b => b.q > 0); return exp; }
function addStock(id, n) { S.stock[id].push({ q: n, ed: S.day + rint(5, 12) }); }
const pendingQty = id => (S.orders || []).filter(o => o.id === id).reduce((a, o) => a + o.n, 0);
function orderStock(id, n) { S.orders.push({ id, n, eta: day ? day.t + D.restockDelay * (1 + fxSum('slow')) : 0 }); }
function deliverOrders(all) { const now = day ? day.t : 1e9; let got = 0; S.orders = S.orders.filter(o => { if (all || o.eta <= now) { addStock(o.id, o.n); got += o.n; return false; } return true; }); if (got && floats && !all) { float(160, 600, `🚚 Stok tiba +${got}`, '#0277bd'); SFX.pop(); } return got; }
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
  if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; // jangan mengecil saat keyboard HP muncul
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
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { // v5.14.1: update di latar belakang, tidak memblokir/memuat ulang saat app dibuka
  let wantReload = false, reloaded = false;
  const swToast = (reg) => {
    if (!reg || !reg.waiting || !navigator.serviceWorker.controller || document.getElementById('swupd')) return;
    const t = document.createElement('button'); t.id = 'swupd'; t.type = 'button';
    t.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:97;background:#0b7a5a;color:#fff;border:2px solid #ffd54f;border-radius:14px;padding:9px 14px;font:600 15px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3)';
    t.textContent = '🆕 Update siap — ketuk untuk pakai (atau otomatis saat app dibuka lagi)';
    t.onclick = () => { wantReload = true; try { if (session) save(); } catch (e) {} t.textContent = '⏳ Memperbarui…'; reg.waiting.postMessage('skipWaiting'); setTimeout(() => { if (!reloaded) location.reload(); }, 4000); };
    document.body.appendChild(t); setTimeout(() => { if (t.parentNode && !wantReload) t.remove(); }, 15000);
  };
  const reg0 = () => navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then(r => {
    swToast(r);
    r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') swToast(r); }); });
    setTimeout(() => { try { r.update(); } catch (e) {} }, 8000); // cek versi baru setelah game jalan, bukan saat membuka
  }).catch(() => {});
  // daftar SW setelah game & Firebase termuat → unduhan cache tidak berebut jaringan dgn pembukaan pertama (dan memakai cache HTTP yg sudah ada)
  let regd = false; const regLater = () => { if (regd) return; regd = true; setTimeout(reg0, 1500); };
  if (window.Backend) regLater(); else { addEventListener('backend-ready', regLater, { once: true }); setTimeout(regLater, 20000); }
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (wantReload && !reloaded) { reloaded = true; location.reload(); } });
}

// ---------- LAYOUT 2.5D (proyeksi kabinet: belakang = ke atas & sedikit ke kanan) ----------
const TOP = 56, WALL_B = 150, BOTTOM = 654, SKEW = 0.4;
const SH = { w: 112, depth: 35, h: 95, dx: 14 };
const DOOR = { x: 46, y: 612 };
const AISLE = [298, 478];
const CORR_X = 905;
const COUNTER = { x: 960, y0: 192, y1: 225, w: 290, h: 46 };
const KASIR = { x: 1000, y0: 440, y1: 475, w: 240, h: 46 };
function shelfRect(i) { const row = i < 6 ? 0 : 1, col = i % 6, y0 = row ? 385 : 215; return { x: 90 + col * 134, y0, y1: y0 + SH.depth, w: SH.w, h: SH.h, row }; }
const shelfCat = i => (S.shelfCats || D.shelfOrder)[i];
const unlockedCats = () => [...new Set((S.shelfCats || D.shelfOrder).slice(0, S.shelves))];
const catAvailable = c => c.id !== 'keras' && !c.fixture && !(c.loc && !c.loc.includes(baseId(HQ().cur))) && (c.exclusive ? !!(S.perks && S.perks.premShelf) : (!c.lvl || S.level >= c.lvl)); // kategori yang boleh dipasang di rak
const kasirQueuePos = i => ({ x: 1100 - i * 50, y: 606 });
const counterQueuePos = i => ({ x: 1110 - i * 50, y: 345 });

// ---------- HARI ----------
const WEATHER = D.weather;
const MISSIONS = [
  { key: 'served', text: n => `Layani ${n} pelanggan`, n: () => rint(10, 16), reward: { cash: 150000 } },
  { key: 'rxOk', text: n => `Resep tepat ${n}x`, n: () => rint(2, 3), reward: { cash: 150000 } },
  { key: 'swOk', text: n => `Swamedikasi/rujukan tepat ${n}x`, n: () => rint(2, 4), reward: { cash: 120000 } },
  { key: 'referOk', text: () => 'Rujuk 1 kasus bahaya dengan benar', n: () => 1, reward: { cash: 150000 } },
  { key: 'promoSold', text: n => `Jual ${n} produk promo`, n: () => rint(4, 7), reward: { cash: 100000 } },
  { key: 'newMembers', text: n => `Dapatkan ${n} member baru`, n: () => 2, reward: { cash: 100000 } },
  { key: 'upAccepted', text: n => `Upsell produk pendamping diterima ${n}x`, n: () => rint(2, 4), reward: { cash: 150000 } },
  { key: 'expRemoved', text: () => 'Buang produk kedaluwarsa dari rak', n: () => 1, reward: { cash: 80000 } }
];
let day, customers, floats, flies, paused = false, lastT = 0, spawnT = 2, nextId = 1, delivery, doorOpen = 0;
const staff = { apoteker: P.make('apoteker'), kasir: P.make('kasir') };
function newDay() {
  if (delivery && delivery.busy > 0) S.cash += delivery.reward;
  if (S.orders && S.orders.length) deliverOrders(true);
  mpNewDay();
  const ev = curEvent(); let w = S.day === 1 ? 'cerah' : weatherFor(S.day); if (ev && ev.rain && Math.random() < ev.rain) w = 'hujan';
  S.clean = Math.min(100, (S.clean ?? 100) + 30);
  const promoCat = pickPromo();
  const hasExp = D.products.some(p => expiredQty(p.id) > 0);
  let pool = shuffle(MISSIONS.filter(m => m.key !== 'expRemoved' || hasExp));
  if (!pool.slice(0, 3).some(m => m.key === 'upAccepted') && Math.random() < 0.6) pool = [MISSIONS.find(m => m.key === 'upAccepted'), ...pool.filter(m => m.key !== 'upAccepted')];
  day = { t: 0, len: 150, ended: false, reportShown: false, income: 0, spent: 0, served: 0, rxOk: 0, rxBad: 0, swOk: 0, swBad: 0, referOk: 0,
    lost: 0, repStart: S.rep, delivered: 0, promoSold: 0, newMembers: 0, expRemoved: 0, expiredSold: 0, upOffered: 0, upAccepted: 0, upRevenue: 0,
    celebAt: Math.random() < D.celebRules.chance ? rnd(18, 115) : 0, weather: w, promoCat, rushShown: false, todayReviews: [], counted: 0, capex: 0, compServed: 0, compEsc: 0, spgStat: {}, dirt: [], inspAt: S.day >= 4 && Math.random() < 0.2 ? rnd(40, 120) : null, inspDone: false,
    missions: pool.slice(0, 3).map(m => { const n = m.n(); return { key: m.key, n, text: m.text(n), reward: m.reward, done: false }; }) };
  customers = []; floats = []; flies = []; spawnT = 1.5;
  delivery = { orders: makeOrders(), busy: 0, current: null }; hqDue = true; daySegInit();
  if (S.pet && S.coin && S.rival && S.racik) { petNewDay(); coinNewDay(); rivalNewDay(); racikCheck(); }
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
  const r = Math.random(), ev = curEvent(), swRate = (0.19 + (D.weather[day.weather] || {}).sw) + (ev && ev.sw || 0);
  const lm = curLoc().mix, rxA = Math.max(0.05, swRate + (lm.rx || 0)), swB = Math.max(0.08, 0.2 + (lm.sw || 0));
  const type = force || (r < 1 - swB - rxA ? 'shop' : r < 1 - swB ? 'rx' : 'sw');
  const c = { id: nextId++, type, x: -30, y: DOOR.y, path: [], state: 'enter', patience: 0, maxPatience: 34 * (1 + petPat() + eliksirB('patience') + mod('patience') + (vipOn() ? D.vip.patience : 0) + 0.05 * brLv('tim') + fxSum('patience') + (HQ().morale - 50) / 500), items: [], wait: 0, phase: Math.random() * 6, reach: 0, member: Math.random() < Math.min(0.6, 0.2 + S.members * 0.01) };
  if (type === 'shop') {
    c.look = localLook(); c.vip = Math.random() < 0.08; if (c.vip) c.maxPatience = 20;
    if (vipOn() && Math.random() < D.vip.sultan) { c.sultan = true; c.vip = false; c.maxPatience = 28; float(150, 560, '👑 Pelanggan Sultan datang!', '#7b1fa2'); }
    let s = Math.floor(Math.random() * S.shelves);
    const idx = cat => [...Array(S.shelves).keys()].filter(i => shelfCat(i) === cat);
    if (idx(day.promoCat).length && Math.random() < 0.3) s = pick(idx(day.promoCat));
    if (day.weather === 'panas' && idx('minuman').length && Math.random() < 0.3) s = pick(idx('minuman'));
    if (wetDay() && Math.random() < 0.25) s = 0;
    if (ev && ev.prefer && Math.random() < 0.25) { const ix = ev.prefer.flatMap(idx); if (ix.length) s = pick(ix); }
    { const dm = demandCats(); if (dm.length && Math.random() < 0.35) { const ix = dm.flatMap(idx); if (ix.length) s = pick(ix); } }
    for (const sp of S.spg) { const role = spgRole(sp.role); if (role.cat && idx(role.cat).length && Math.random() < 0.2) { s = idx(role.cat)[0]; c.spg = sp.role; } }
    if (c.sultan) { const px = idx('premium'); if (px.length && Math.random() < 0.7) s = pick(px); }
    const sr = shelfRect(s); c.shelf = s; c.toPick = c.sultan ? rint(4, 6) : c.vip ? rint(3, 5) : rint(1, 3);
    const boost = S.spg.find(sp => spgRole(sp.role).cat === shelfCat(s));
    if (boost && Math.random() < 0.5) { c.toPick++; c.spgBoost = boost.role; }
    if (Math.random() < mod('impulse')) c.toPick++;
    c.path = [{ x: DOOR.x, y: DOOR.y }, { x: DOOR.x, y: AISLE[sr.row] }, { x: sr.x + sr.w / 2 + rnd(-30, 30), y: AISLE[sr.row] + rnd(-4, 4) }];
  } else {
    if (type === 'rx') { c.case = pickCase56(D.prescriptions); c.look = P.random(); c.patient = c.case.pt || pick(['Ny. Rahma, 42 th', 'Tn. Bagus, 51 th', 'Ny. Fitri, 30 th', 'Tn. Haris, 63 th', 'Ny. Ratna, 47 th', 'Tn. Yusuf, 39 th']); }
    else { const pool = D.complaints.flatMap(cs => Array(wetDay() && cs.tag === 'flu' ? (day.weather === 'badai' ? 5 : 3) : day.weather === 'panas' && cs.tag === 'panas' ? 3 : 1).fill(cs)); c.case = pickCase56(pool); c.look = P.make(c.case.look); }
    c.path = [{ x: DOOR.x, y: DOOR.y }, { x: DOOR.x, y: AISLE[0] }, { x: CORR_X, y: AISLE[0] }];
    c.state = 'toCounter';
  }
  customers.push(c);
}
function pickOne(c) { // pelanggan mengambil 1 barang dari rak (FEFO)
  const cats = [shelfCat(c.shelf), shelfCat(c.shelf), ...shuffle(unlockedCats()).slice(0, 1)];
  const pool = D.products.filter(p => cats.includes(p.cat) && p.cat !== 'keras' && qty(p.id) > 0 && (p.id !== 'tensi' || Math.random() < 0.12));
  if (!pool.length) return false;
  const p = pickProd59(pool), exp = take(p.id, 1), it = { id: p.id, exp };
  if (c.spg && p.cat === spgRole(c.spg).cat) it.spg = c.spg; else if (c.spgBoost && c.items.length >= c.toPick - 1 && p.cat === shelfCat(c.shelf)) it.spg = c.spgBoost;
  c.items.push(it);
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
        else if (!c.items.length) { float(c.x, c.y - 80, 'Stok habis! 😞', '#d84343'); changeRep(-2); rate(2, c, 'stok'); day.lost++; leave(c, 'sad'); }
        else { impulseGrab(c); c.state = 'kasir'; c.qAt = performance.now() + Math.random(); kasAssign(c); c.path = [{ x: CORR_X, y: c.y }, { x: CORR_X, y: 606 }]; }
      }
    } else if (c.state === 'toCounter') { c.state = 'counter'; c.qAt = performance.now() + Math.random(); }
    if (c.state === 'kasir' || c.state === 'counter') {
      const q = c.state === 'kasir' ? queueOf('kasir').filter(x => (x.kc || 1) === (c.kc || 1)) : queueOf(c.state), i = q.indexOf(c), pos = c.state === 'kasir' ? kasPos(c.kc || 1, i) : deskPos59(c);
      if (Math.abs(pos.x - c.x) > 2 || Math.abs(pos.y - c.y) > 2) c.path = [pos];
      else { c.patience += dt; if (c.patience > c.maxPatience) { float(c.x, c.y - 90, 'Kelamaan! 😠', '#d84343'); changeRep(-3); rate(1, c, 'antre'); day.lost++; SFX.err(); if (c.type === 'shop') c.items.forEach(i => addStock(i.id, 1)); leave(c, 'angry'); } }
    }
  }
  customers = customers.filter(c => !(c.state === 'leave' && !c.path.length));
  for (const f of flies) f.t += dt / 0.4; flies = flies.filter(f => f.t < 1);
}
function staticDirty() { /* sprite rak dihitung ulang otomatis dari tanda tangan stok */ }

// ---------- REWARD / STATUS ----------
function float(x, y, text, color = '#0b7a5a') { floats.push({ x, y, text, color, t: 0 }); }
const boostX2 = () => S.boost && S.boost.x2Until > Date.now();
function earn(n, x, y) {
  const k = (boostX2() ? 2 : 1) * (vipOn() ? 1 + D.vip.sales : 1) * (1 + salesBonus()), got = Math.round(n * k); // booster/Prime: kas naik — omset peringkat TETAP dihitung normal (adil)
  S.cash += got; day.income += got; S.stats.totalOmset += n;
  const add = Math.max(0, Math.min(n, D.omsetDayCap(S.level) - day.counted)); day.counted += add; S.monthOmset += add; // batas wajar per hari (anti-curang dasar)
  if (x != null) float(x, y, '+' + rp(got) + (boostX2() ? ' ⚡×2' : vipOn() ? ' 👑' : ''), '#b07d00');
}
const xpNeed = l => Math.round(80 + l * 60);
function addXP(n) { if (boostX2()) n *= 2; S.xp += n; while (S.xp >= xpNeed(S.level)) { S.xp -= xpNeed(S.level); S.level++; const g = freeDia(2); S.cash += 100000; float(640, 330, `NAIK LEVEL ${S.level}! ${g ? '+' + g + ' 💎 ' : ''}+Rp100.000`, '#7b1fa2'); SFX.level(); } }
let shieldT = 0;
function useShield() { // asuransi reputasi 💎: menahan 1 penurunan berikutnya
  if (performance.now() < shieldT) return true;
  if (!S.boost || S.boost.shield <= 0) return false;
  S.boost.shield--; shieldT = performance.now() + 400; if (floats) float(640, 280, `🛡️ Asuransi reputasi melindungi! (sisa ${S.boost.shield})`, '#1565c0'); return true;
}
function changeRep(n) { if (n < 0 && useShield()) return; S.rep = Math.max(0, Math.min(100, S.rep + n)); }
function rate(stars, c, tag) {
  if (stars <= 2 && useShield()) return;
  S.ratings.push(stars); if (S.ratings.length > 40) S.ratings.shift();
  if (!tag) tag = stars >= 5 ? pick(['ramah', 'cepat', 'lengkap', ...(S.clean >= 85 ? ['bersih', 'bersih'] : [])]) : stars === 4 ? pick(['lengkap', 'cepat', 'antre_sedang']) : stars === 3 ? (S.clean < 50 ? 'kotor' : 'biasa') : stars === 2 ? 'antre_sedang' : 'antre';
  if (stars <= 2 || Math.random() < 0.45) {
    const who = c && c.case && c.case.who ? c.case.who.split(/[,(]/)[0].trim() : pick(D.reviewNames);
    const rv = { id: 'r' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), stars, tag, text: pick(D.reviewText[tag] || D.reviewText.biasa), name: who, ts: Date.now(), day: S.day, reply: null };
    S.reviews.unshift(rv); S.reviews = S.reviews.slice(0, 40); S.reviewCount++; day.todayReviews.push(rv);
  }
}
const avgRating = () => S.ratings.length ? S.ratings.reduce((a, b) => a + b, 0) / S.ratings.length : 4;
function checkMissions() {
  for (const m of day.missions) if (!m.done && day[m.key] >= m.n) {
    m.done = true; const mb = (curEvent() || {}).missionBonus || 1; if (m.reward.cash) S.cash += Math.round(m.reward.cash * mb); const gd = m.reward.diamonds ? freeDia(m.reward.diamonds) : 0;
    float(640, 300, `🎯 Misi selesai! ${m.reward.cash ? '+' + rp(Math.round(m.reward.cash * mb)) : gd ? '+' + gd + ' 💎' : '(batas 💎 harian)'}`, '#6a1b9a'); SFX.level();
  }
  checkAch();
}
const price = id => Math.round(prodById[id].sell * (prodById[id].cat === day.promoCat ? 0.85 : 1) / 100) * 100;

// ---------- KASIR v5: keranjang per pelanggan, scan, promo/member, upsell ----------
const listPrice = id => Math.round(prodById[id].sell / 100) * 100;
const kasirQ = () => kasirQk(1);
function addChillerDrink(c) {
  if (hasMerch('chiller') && !c.chillDone && Math.random() < (day.weather === 'panas' ? 0.5 : 0.3)) { c.chillDone = true; const dr = ['air', 'isotonik', 'kedelai'].filter(id => qty(id) > 0); if (dr.length) { const id = pick(dr); c.items.push({ id, exp: take(id, 1), chill: true }); float(c.x, c.y - 130, '🧊 +minuman dingin', '#0277bd'); } }
  c.chillDone = true;
}
function cartTotals(c, o) {
  const good = c.items.filter(i => !i.exp), sub = c.items.reduce((s, i) => s + listPrice(i.id), 0);
  const promoItems = c.items.filter(i => prodById[i.id].cat === day.promoCat);
  const promoDisc = promoItems.reduce((s, i) => s + listPrice(i.id) - price(i.id), 0);
  let total = good.reduce((s, i) => s + price(i.id), 0); if (custMult(c) !== 1) total = Math.round(total * custMult(c) / 100) * 100;
  return { good, sub, promoItems, promoDisc, total };
}
// o = { promo: bool (diskon promo diterapkan), member: bool (kartu member discan), auto: bool }
function finalizeCheckout(c, o = {}) {
  const { good, promoItems, total } = cartTotals(c, o), bad = c.items.filter(i => i.exp);
  good.filter(i => i.spg).forEach(i => { const st = spgStat(i.spg); st.sales += price(i.id); st.margin += price(i.id) - prodById[i.id].buy; });
  dirty(0.7); S.stats.scanned += c.items.length;
  day.promoSold += good.filter(i => prodById[i.id].cat === day.promoCat).length;
  const promoMiss = promoItems.length && !o.promo, memberMiss = c.member && !o.member;
  if (bad.length) { changeRep(-8); day.expiredSold += bad.length; rate(1, c, 'ed'); SFX.err(); float(c.x, c.y - 110, `⚠️ ${bad.length} barang KEDALUWARSA! Reputasi -8`, '#d84343'); }
  else if (promoMiss) { changeRep(-2); rate(2, c, 'promo_lupa'); float(c.x, c.y - 110, '😒 Diskon promo lupa diterapkan! (-2)', '#d84343'); }
  else { changeRep((c.vip || c.sultan ? 2 : 1) + (o.member && c.member ? 1 : 0)); const waited = c.patience / c.maxPatience;
    if (memberMiss) rate(3, c, 'member_lupa'); else if (S.clean < 45) rate(3, c, 'kotor'); else if (waited > 0.6) rate(3, c, 'antre_sedang');
    else rate(c.vip || c.sultan || avgRating() > 4 ? 5 : rint(4, 5), c, o.comp && Math.random() < 0.3 ? 'comp_ok' : good.some(i => i.spg) && Math.random() < 0.5 ? 'spg' : good.some(i => prodById[i.id].cat === day.promoCat) && Math.random() < 0.4 ? 'promo' : !o.auto && Math.random() < 0.25 ? 'scan_cepat' : null); }
  if (total) { earn(total, c.x, c.y - 90); SFX.ding(); }
  if (c.member && o.member) float(c.x + 40, c.y - 60, `💳 +${Math.floor(total / 10000)} poin`, '#1565c0');
  else if (!c.member && !bad.length && Math.random() < 0.18 + mod('member') + (hasSpg('umum') ? 0.06 : 0)) { S.members++; day.newMembers++; float(c.x + 40, c.y - 60, '💳 Daftar member!', '#1565c0'); }
  addXP(3 + c.items.length + (c.vip ? 5 : 0) + (c.sultan ? 8 : 0) + (o.auto ? 0 : 1)); day.served++; S.totalServed++; leave(c, bad.length ? 'angry' : promoMiss ? 'sad' : 'happy'); checkMissions(); if (c.celeb) celebReveal(c, total, bad.length || promoMiss);
}
// otomatis & sempurna (dipakai Auto-Kasir 💎 dan uji otomatis)
function checkout() { const c = kasirQ()[0]; if (!c) return; addChillerDrink(c); finalizeCheckout(c, { promo: true, member: true, auto: true }); }
function swapFresh(c, k) { // tukar barang ED di keranjang dengan batch baru
  const it = c.items[k]; if (!it || !it.exp) return false;
  if (qty(it.id) - expiredQty(it.id) <= 0) return false;
  S.stock[it.id].push({ q: 1, ed: S.day - 1 }); // barang ED dikembalikan ke rak (lalu dibuang lewat Stok)
  const bs = S.stock[it.id].filter(b => b.ed >= S.day && b.q > 0).sort((a, b) => a.ed - b.ed)[0]; bs.q--; S.stock[it.id] = S.stock[it.id].filter(b => b.q > 0);
  it.exp = 0; it.swapped = true; return true;
}
function openKasir(k = 1) {
  const c = kasirQk(k)[0] || kasirQ()[0]; if (!c) return; if (kasRun[c.kc]) { kasRun[c.kc].c.compProg = 0; delete kasRun[c.kc]; }
  addChillerDrink(c);
  const st = c.kst || (c.kst = { scanned: new Set(), promo: false, member: false, offered: {} });
  function render() {
    const t = cartTotals(c), all = c.items.length, done = c.items.every((_, k) => st.scanned.has(k));
    const promoNeeded = t.promoItems.length > 0;
    const rows = c.items.map((it, k) => { const p = prodById[it.id], sc = st.scanned.has(k);
      return `<div class="kitem ${sc ? 'done' : ''}" data-k="${k}" data-id="${k}">${img(it.id, 'mini')}<div style="flex:1"><b>${p.name}</b><br><span class="muted">${rp(listPrice(it.id))}${p.cat === day.promoCat ? ' · <span class="promo">PROMO -15%</span>' : ''}${it.chill ? ' · 🧊' : ''}${it.upsell ? ' · 🛍️ upsell' : ''}</span>
        ${it.exp ? `<br><span class="ed bad">KEDALUWARSA</span> <button class="btn red tiny" data-swap="${k}">🔁 Tukar baru</button>` : it.swapped ? '<br><span class="ed">diganti batch baru ✅</span>' : ''}</div><b>${sc ? '✅' : '📦'}</b></div>`; }).join('');
    const receipt = c.items.filter((_, k) => st.scanned.has(k)).map(it => `<div class="rline"><span>${prodById[it.id].name}</span><span>${rp(listPrice(it.id))}</span></div>`).join('') || '<div class="muted center">Belum ada barang discan</div>';
    const ups = D.kasirUpsell.filter(id => qty(id) > 0 && !c.items.some(i => i.id === id) && (unlockedCats().includes(prodById[id].cat) || prodById[id].cat === 'minuman')).slice(0, 4);
    const finalTotal = (st.promo ? t.total : (custMult(c) !== 1 ? Math.round((t.total + t.promoDisc) * custMult(c) / 100) * 100 : t.total + t.promoDisc));
    modal(`<div class="kasir">
      <div class="kleft"><h2>🛒 Kasir — ${c.sultan ? '💎👑 SULTAN · ' : c.vip ? '👑 VIP · ' : ''}${c.member ? '💳 Member' : 'Pelanggan umum'}</h2>
        <div class="muted">Keranjang pelanggan (${all} barang). <b>Tarik</b> barang ke scanner atau <b>ketuk</b> untuk scan.</div>
        <div class="klist">${rows}</div></div>
      <div class="kmid"><div id="scanner" class="scanner drop"><div class="laser"></div>📟 SCANNER<br><span class="muted">${st.scanned.size}/${all} discan</span></div>
        <div class="receipt"><div class="rhead">STRUK · ${esc(S.apotekName || 'Apotek Sehat Mart')}</div>${receipt}
          <div class="rline sub"><span>Subtotal</span><span>${rp(t.sub)}</span></div>
          ${promoNeeded ? `<div class="rline ${st.promo ? 'okc' : 'noc'}"><span>Diskon promo ${catById[day.promoCat].name}</span><span>${st.promo ? '-' + rp(t.promoDisc) : 'belum'}</span></div>` : ''}
          ${c.sultan ? '<div class="rline"><span>Layanan Sultan +35%</span><span>✓</span></div>' : c.vip ? '<div class="rline"><span>Layanan VIP +20%</span><span>✓</span></div>' : ''}
          <div class="rline tot"><span>TOTAL</span><span>${rp(finalTotal)}</span></div></div></div>
      <div class="kright"><h3>Langkah kasir</h3>
        <button class="btn small ${st.promo ? '' : 'sec'}" id="kpromo" ${promoNeeded ? '' : 'disabled'}>🏷️ ${promoNeeded ? (st.promo ? 'Promo diterapkan ✓' : 'Terapkan diskon promo') : 'Tidak ada barang promo'}</button>
        <button class="btn small ${st.member ? '' : 'sec'}" id="kmember" ${c.member ? '' : 'disabled'}>💳 ${c.member ? (st.member ? 'Kartu member discan ✓' : 'Scan kartu member') : 'Bukan member'}</button>
        ${ups.length ? `<h3>🛍️ Tawarkan di kasir</h3><div class="kups">${ups.map(id => `<button class="kup" data-up="${id}" ${st.offered[id] ? 'disabled' : ''}>${img(id, 'mini')}<span>${prodById[id].name.split(' ').slice(0, 2).join(' ')}<br><b>${rp(price(id))}</b>${st.offered[id] ? `<br>${st.offered[id] === 'ok' ? '✅' : '❌'}` : ''}</span></button>`).join('')}</div>` : ''}
        <button class="btn gold" id="kpay" ${done ? '' : 'disabled'}>💰 Tagih ${rp(finalTotal)}</button>
        ${done ? '' : '<div class="muted" style="font-size:13px">Scan semua barang dulu.</div>'}</div></div>`, true);
    $$('.kitem').forEach(el => { const k = +el.dataset.k; if (st.scanned.has(k)) return; el.onclick = e => { if (e.target.closest('[data-swap]')) return; scan(k); }; makeDraggable(el, '#scanner', () => scan(k)); });
    $$('[data-swap]').forEach(b => b.onclick = e => { e.stopPropagation(); if (swapFresh(c, +b.dataset.swap)) { SFX.ok(); float(640, 300, '🔁 Ditukar dengan stok baru', '#0b7a5a'); } else { SFX.err(); alert('Tidak ada stok baru (non-ED) untuk produk ini.'); } render(); });
    $('#kpromo').onclick = () => { st.promo = !st.promo; SFX.click(); render(); };
    $('#kmember').onclick = () => { st.member = true; SFX.pop(); render(); };
    $$('[data-up]').forEach(b => b.onclick = () => { const id = b.dataset.up, n = Object.keys(st.offered).length;
      let p = (D.generalUpsell.includes(id) ? 0.4 : 0.25) + (day.weather === 'panas' && prodById[id].cat === 'minuman' ? 0.25 : 0) + mod('upsell') * 0.5 - n * 0.15;
      if (Math.random() < Math.max(0.05, p)) { const exp = take(id, 1); c.items.push({ id, exp, upsell: true }); st.scanned.add(c.items.length - 1); st.offered[id] = 'ok'; day.upOffered++; day.upAccepted++; day.upRevenue += price(id); SFX.ding(); }
      else { st.offered[id] = 'no'; day.upOffered++; if (n >= 2) { changeRep(-1); float(640, 300, '😒 Terlalu banyak tawaran', '#d84343'); } SFX.click(); }
      checkMissions(); render(); });
    $('#kpay').onclick = () => { closeModal(); finalizeCheckout(c, { promo: st.promo, member: st.member }); };
  }
  function scan(k) { if (st.scanned.has(k)) return; st.scanned.add(k); tone(1800, 0.07, 'square', 0.06); render(); }
  render();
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
  const head = isRx ? `<div class="resep">dr. Sinta Lestari (fiktif)<br><b>R/ ${cs.r}</b><br><b>${cs.s}</b><br><span style="font-size:15px">Pro: ${c.patient}</span></div>${cs.note ? `<div class="rxnote">${cs.note}</div>` : ''}<button class="btn sec small" id="abbr">📖 Kamus singkatan</button>`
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
      if (ok) { day.rxOk++; S.stats.rxOk++; } else day.rxBad++;
    } else {
      if (cs.need === null) {
        if (action === 'refer') { ok = true; rep = 4; xp = 25; msg = '🏥 Tepat! Kasus ini harus dirujuk.'; day.referOk++; S.stats.referOk++; }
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
    addXP(xp); changeRep(rep); day.served++; S.totalServed++; dirty(0.4);
    rate(exp ? 1 : ok ? 5 : rep < -3 ? 1 : 3, c, exp ? 'ed' : !ok && rep <= -3 ? 'salah' : ok ? (isRx ? 'rx_ok' : action === 'refer' ? 'rujuk_ok' : 'ramah') : 'biasa');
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
      changeRep(-4); addXP(2); rate(1, c, 'darurat_upsell'); SFX.err(); leave(c, 'angry');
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
      if (isRel || isGen) { if (hasSpg('umum')) p += 0.08; if (prodById[id].cat === 'vitamin') p += mod('upsell') + ((curEvent() || {}).upsell || 0); }
      if (count > 2) p -= 0.12 * (count - 2);
      if (spent + price(id) * n > budget) p *= 0.4;
      const acc = Math.random() < Math.max(0.03, p);
      if (acc) { spent += price(id) * n; exp += take(id, n); gained += price(id) * n; if (isRel) { relAcc++; S.stats.upRel++; } day.upAccepted++; }
      rows.push(`<div class="bitem">${img(id, 'mini')}<span class="bname">${prodById[id].name} ×${n}</span><b class="${acc ? 'okc' : 'noc'}">${acc ? '✅ Dibeli' : '❌ Ditolak'}</b><span class="tagc ${isRel ? 'rel' : isGen ? 'gen' : 'irr'}">${isRel ? 'relevan' : isGen ? 'umum' : 'tidak nyambung'}</span></div>`);
    });
    const pushy = count > 3 || irrel >= 2;
    let rep = 0, xp = relAcc * 6, note;
    if (pushy) { rep = -2; note = '😒 Pasien merasa dipaksa beli. Tawarkan 1–2 produk yang benar-benar nyambung.'; rate(2, c, 'paksa'); }
    else if (relAcc) { rep = 1; xp += 4; note = '👍 Upsell yang relevan & sopan — pasien terbantu!'; rate(5, c, 'upsell_ok'); }
    else note = irrel ? '🤔 Produk yang ditawarkan kurang nyambung dengan kebutuhan pasien.' : '🙂 Pasien belum tertarik kali ini.';
    if (exp) { rep -= 8; day.expiredSold += exp; note += ` ⚠️ ${exp} unit kedaluwarsa ikut terjual (-8)!`; }
    if (gained) { earn(gained, c.x, c.y - 120); day.upRevenue += gained; if (hasSpg('umum')) { const st = spgStat('umum'); st.sales += Math.round(gained * 0.25); st.margin += Math.round(gained * 0.25 * 0.3); } SFX.ding(); } else SFX.click();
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
    if (e.target.closest('button')) return;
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
// v5.7: render ulang modal yang sama (mis. setelah beli) → posisi scroll dipertahankan
const SCROLLSEL57 = '.luxg,.garage,.lb,.klist,.mpl,.flist,.autog,.basket,.chatl,.cfeed,.brl';
const modalKey57 = box => { const h = box.querySelector('h2'); return (h ? h.textContent : box.textContent.slice(0, 40)).replace(/[\d.,]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 60); };
function modal(html, wide) {
  paused = true; tourHide(); const box = $('#mbox'), wasOpen = !$('#modal').classList.contains('hidden');
  const prevTop = box.scrollTop, prevKey = wasOpen ? modalKey57(box) : null, prevIn = wasOpen ? [...box.querySelectorAll(SCROLLSEL57)].map(e => [e.className, e.scrollTop]) : [];
  box.className = 'box' + (wide ? ' wide' : ''); box.innerHTML = html;
  $('#modal').classList.remove('hidden'); // tampilkan dulu: scrollTop saat tersembunyi tidak berlaku
  if (wasOpen && prevKey !== null && modalKey57(box) === prevKey) {
    box.scrollTop = prevTop;
    [...box.querySelectorAll(SCROLLSEL57)].forEach((e, i) => { if (prevIn[i] && prevIn[i][0] === e.className) e.scrollTop = prevIn[i][1]; });
  } else box.scrollTop = 0;
}
function closeModal() { $('#modal').classList.add('hidden'); paused = false; save(); if (pendingNext) { const f = pendingNext; pendingNext = null; f(); } }
const closeBtn = () => `<button class="btn sec" id="x">Tutup</button>`;
function bindClose() { const x = $('#x'); if (x) x.onclick = closeModal; }

// ---------- STOK ----------
function openStock(cat) {
  const cats = [...unlockedCats(), 'keras', ...(S.impulse ? ['impuls'] : [])]; cat = cats.includes(cat) ? cat : cats[0];
  const prods = D.products.filter(p => p.cat === cat), anyExp = D.products.some(p => expiredQty(p.id) > 0);
  const need = p => Math.max(0, 15 - (qty(p.id) - expiredQty(p.id)) - pendingQty(p.id)), fillCost = Math.round(prods.reduce((s, p) => s + p.buy * need(p), 0) * buyMult());
  modal(`<h2>📦 Stok, Kedaluwarsa & Restock</h2>
    <div class="tabs wrap">${cats.map(c => `<button class="btn small ${c === cat ? '' : 'sec'}" data-c="${c}">${catById[c].name}${catExpired(c) ? ' ⚠️' : ''}</button>`).join('')}</div>
    <div class="grid">${prods.map(p => { const e = expiredQty(p.id); return `<div class="card row">${img(p.id, 'mid')}
      <div style="flex:1"><b>${p.name}</b> <span class="muted">${p.unit}</span><br><span class="muted">Stok <b>${qty(p.id)}</b>${pendingQty(p.id) ? ` <span class="ontheway">🚚 +${pendingQty(p.id)} dikirim</span>` : ''} · Beli ${rp(p.buy)} · Jual <span class="price">${rp(p.sell)}</span></span><br>${edLabel(p.id)} ${e ? `<b style="color:#d84343">${e} unit kedaluwarsa</b>` : ''}</div>
      <div class="col">${e ? `<button class="btn red small" data-e="${p.id}">🗑️ Buang ED</button>` : ''}<button class="btn small" data-b="${p.id}" ${S.cash < Math.round(p.buy * 10 * buyMult()) ? 'disabled' : ''}>+10 (${rpShort(Math.round(p.buy * 10 * buyMult()))})</button></div></div>`; }).join('')}</div>
    <p class="muted">💰 Kas: <b>${rp(S.cash)}</b>. Prinsip <b>FEFO</b>: yang ED-nya paling dekat terjual duluan. Produk kedaluwarsa wajib dibuang. 🚚 Beli tunai dikirim supplier ±${D.restockDelay} detik; <b>bayar 💎 = tiba instan + ${Math.round(D.diamond.stockBonus * 100)}% bonus stok</b>.</p>
    <div class="row between"><div class="row"><span class="muted"><b>📦 Isi rak ke 15</b>:</span>${fillCost ? payBtns('fill', fillCost, '🚚 ', '⚡ Instan ', true) : '<span class="muted">sudah penuh / sedang dikirim</span>'}${anyExp ? '<button class="btn red" id="expall">🗑️ Buang semua yang kedaluwarsa</button>' : ''}</div>${closeBtn()}</div>`, true);
  $$('[data-c]').forEach(b => b.onclick = () => openStock(b.dataset.c));
  $$('[data-b]').forEach(b => b.onclick = () => { if (buyStock(prodById[b.dataset.b], 10)) SFX.click(); openStock(cat); });
  $$('[data-e]').forEach(b => b.onclick = () => { if (removeExpired(b.dataset.e)) { day.expRemoved++; checkMissions(); SFX.click(); } openStock(cat); });
  bindPay({ fill: { cost: fillCost, stock: true, ok: pm => prods.forEach(p => { const n = need(p); if (n) pm === 'dia' ? addStock(p.id, Math.ceil(n * (1 + D.diamond.stockBonus))) : orderStock(p.id, n); }), after: () => openStock(cat) } });
  if ($('#expall')) $('#expall').onclick = () => { let n = 0; D.products.forEach(p => n += removeExpired(p.id)); if (n) { day.expRemoved++; checkMissions(); } openStock(cat); };
  bindClose();
}
function buyStock(p, n) { const cost = Math.round(p.buy * n * buyMult()); if (n <= 0 || S.cash < cost) return false; S.cash -= cost; day.spent += cost; orderStock(p.id, n); return true; }

// ---------- UPGRADE ----------
const shelfCost = () => D.shelfCost(S.shelves);
function openUpgrade(tab = 'rak') {
  let body = ''; const pays = {};
  if (tab === 'rak') {
    const next = S.shelves < D.maxShelves ? catById[shelfCat(S.shelves)] : null;
    const opts = i => D.categories.filter(c => c.id !== 'keras' && !c.fixture).map(c => `<option value="${c.id}" ${shelfCat(i) === c.id ? 'selected' : ''} ${catAvailable(c) ? '' : 'disabled'}>${c.local ? '⭐ ' : ''}${c.name}${catAvailable(c) ? (c.local ? ' (lokal)' : '') : c.exclusive ? ' 🔒 💎 Fitur Khusus' : c.loc ? ' 🔒 ' + c.local : ' 🔒 Lv ' + c.lvl}</option>`).join('');
    body = `<div class="card"><b>Rak terpasang: ${S.shelves}/${D.maxShelves}</b><br><span class="muted">Rak baru membuat pelanggan lebih ramai. Kategori tiap rak bisa diatur bebas (gratis).</span>
      ${next ? `<p>Rak berikutnya: <b>${next.name}</b></p><div class="row">${payBtns('shelf', shelfCost())}</div>` : '<p>✅ Rak sudah maksimal.</p>'}</div>${impulseCard(pays)}
      <h3>🗂️ Atur kategori rak</h3><div class="grid shelfset">${[...Array(S.shelves).keys()].map(i => `<label class="card small">Rak ${i + 1}<select data-sc="${i}">${opts(i)}</select></label>`).join('')}</div>
      <p class="muted" style="font-size:13px">Kategori baru terbuka per level: ${D.categories.filter(c => c.lvl).map(c => `${c.name} (Lv ${c.lvl})`).join(' · ')}.</p>${diaNote()}`;
    pays.shelf = { cost: shelfCost(), ok: () => S.shelves++ };
  } else if (tab === 'renov') {
    body = `<div class="grid">${D.themes.map(t => { const owned = S.ownedThemes.includes(t.id), active = S.theme === t.id; pays['t_' + t.id] = { cost: t.price, dia: t.premium ? t.dia : 0, ok: () => { S.ownedThemes.push(t.id); S.theme = t.id; staticKey = ''; } };
      return `<div class="card ${t.premium ? 'prem' : ''}"><div style="height:46px;border-radius:10px;background:repeating-conic-gradient(${t.floor1} 0 25%,${t.floor2} 0 50%) 0 0/24px 24px;border-top:14px solid ${t.wall}"></div><b>${t.name}</b>${t.premium ? ' <span class="ptag">💎 EKSKLUSIF</span>' : ''}
        <div class="row">${active ? '✅ Dipakai' : owned ? `<button class="btn small" data-use="${t.id}">Pakai</button>` : t.premium ? diaBtn('t_' + t.id, t.dia) : payBtns('t_' + t.id, t.price)}</div></div>`; }).join('')}</div>${diaNote()}`;
  } else if (tab === 'merch') {
    body = `<p class="muted">Display & merchandise menarik lebih banyak pengunjung dan menaikkan penjualan. Dibayar dari kas (omset) atau 💎.</p><div class="grid">${D.merch.map(m => { const owned = hasMerch(m.id), lock = S.level < m.lvl; pays['m_' + m.id] = { cost: m.price, ok: () => S.merch.push(m.id) };
      return `<div class="card row"><span class="micon">${MERCH_ICON[m.id]}</span><div style="flex:1"><b>${m.name}</b><br><span class="muted">${m.desc}</span><div class="row" style="margin-top:6px">${owned ? '✅ Terpasang' : lock ? `<span class="muted">🔒 Buka di Level ${m.lvl}</span>` : payBtns('m_' + m.id, m.price)}</div></div></div>`; }).join('')}</div>${diaNote()}`;
  } else {
    body = `<p class="muted">Kendaraan membuka <b>Pesanan Antar</b>: kirim produk dari stok ke rumah pelanggan + ongkir.</p><div class="grid3">${D.vehicles.map(v => { const owned = S.ownedVehicles.includes(v.id), active = S.vehicle === v.id; pays['v_' + v.id] = { cost: v.price, ok: () => { S.ownedVehicles.push(v.id); S.vehicle = v.id; if (!delivery.orders.length) delivery.orders = makeOrders(); } };
      return `<div class="card center"><div style="font-size:50px">${v.emoji}</div><b>${v.name}</b><div class="muted">${v.orders} pesanan/hari · ${v.time} dtk · ongkir ${rp(v.fee)}</div>
        <div class="row center">${active ? '✅ Dipakai' : owned ? `<button class="btn small" data-vu="${v.id}">Pakai</button>` : payBtns('v_' + v.id, v.price)}</div></div>`; }).join('')}</div>${diaNote()}`;
  }
  modal(`<h2>🛠️ Upgrade Apotek</h2><div class="tabs"><button class="btn small ${tab === 'rak' ? '' : 'sec'}" data-t="rak">🗄️ Tambah Rak</button>
    <button class="btn small ${tab === 'renov' ? '' : 'sec'}" data-t="renov">🎨 Renovasi</button><button class="btn small ${tab === 'merch' ? '' : 'sec'}" data-t="merch">🪧 Merchandise</button><button class="btn small ${tab === 'kend' ? '' : 'sec'}" data-t="kend">🛵 Kendaraan</button>
    <span class="pill dark">💰 ${rp(S.cash)} · 💎 ${S.diamonds}</span></div>${body}<div class="row end">${closeBtn()}</div>`, tab === 'merch');
  $$('[data-t]').forEach(b => b.onclick = () => openUpgrade(b.dataset.t));
  Object.values(pays).forEach(h => h.after = () => openUpgrade(tab));
  bindPay(pays);
  $$('[data-use]').forEach(b => b.onclick = () => { S.theme = b.dataset.use; staticKey = ''; save(); openUpgrade('renov'); });
  $$('[data-vu]').forEach(b => b.onclick = () => { S.vehicle = b.dataset.vu; save(); openUpgrade('kend'); });
  $$('[data-sc]').forEach(sel => sel.onchange = () => { const i = +sel.dataset.sc, c = catById[sel.value]; if (!c || !catAvailable(c)) return SFX.err(); S.shelfCats[i] = c.id; staticKey = ''; SFX.ok(); save(); openUpgrade('rak'); });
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
    <h3>Hari ini</h3>${curEvent() ? `<div class="card ev">${curEvent().icon} <b>Event minggu ini: ${curEvent().name}</b><br><span class="muted">${curEvent().desc}</span></div>` : ''}<div class="card">${WEATHER[day.weather].icon} ${WEATHER[day.weather].name}<br>🏷️ Promo: <b>${catById[day.promoCat].name} diskon 15%</b><br>⏰ Jam sibuk sekitar 14:00–16:00 · 👑 Pelanggan VIP bayar +20%<br>🛍️ Upsell hari ini: ${day.upAccepted}/${day.upOffered} diterima (${rp(day.upRevenue)})</div>
    <div class="row between">${S.quizDay !== S.day ? '<button class="btn gold" id="quiz">🎓 Kuis Farmasi Harian (+Rp50.000)</button>' : '<span class="muted">🎓 Kuis hari ini sudah dijawab.</span>'}${closeBtn()}</div>`);
  if ($('#quiz')) $('#quiz').onclick = openQuiz;
  bindClose();
}

// ---------- TOKO PERMATA v5: paket, fitur khusus 💎, bingkai & logo ----------
const frameById = id => D.frames.find(f => f.id === id), logoById = id => D.logos.find(l => l.id === id);
const badgeImg = (f, l, size = 64, cls = 'badge') => `<img class="${cls}" src="${A.badgeImage(f || '', l || '', size)}" alt="">`;
const devVerified = () => { const u = BK && BK.currentUser && BK.currentUser(); return !!(u && u.emailVerified && (u.email || '').toLowerCase() === D.devEmail); };
function buyPremium(id) {
  const it = D.premium.find(x => x.id === id); if (!it) return;
  if (id === 'shield' && S.boost.shield >= 3) return SFX.err();
  if (id === 'branch' && S.branchPass) return SFX.err();
  if (id === 'autokasir' && (autoKasirOn() || S.comp.own.senior > 0 || S.comp.own.ahli > 0)) return SFX.err();
  if (id === 'premshelf' && S.perks.premShelf) return SFX.err();
  if (id === 'supplier' && S.boost.supDay === S.day) return SFX.err();
  const cost = diaDisc(it.dia);
  if (S.diamonds < cost) return openDiamond('paket');
  S.diamonds -= cost; S.stats.diaSpent += cost; addXP(cost * D.diamond.bonusXpPerDia);
  if (id === 'x2') S.boost.x2Until = Math.max(Date.now(), S.boost.x2Until) + 3600e3;
  if (id === 'autokasir') S.boost.autoDay = S.day;
  if (id === 'fast') S.boost.fastDay = S.day;
  if (id === 'skip') { if (!day.ended) day.t = Math.max(day.t, day.len); }
  if (id === 'shield') S.boost.shield++;
  if (id === 'branch') S.branchPass = true;
  if (id === 'supplier') S.boost.supDay = S.day;
  if (id === 'premshelf') { S.perks.premShelf = true; const cats = S.shelfCats.slice(0, S.shelves); if (!cats.includes('premium')) S.shelfCats[S.shelves - 1] = 'premium'; staticKey = ''; }
  SFX.level(); float(640, 300, `${it.icon} ${it.name} aktif! -${cost} 💎`, '#7b1fa2'); checkAch(); save(); cloudSave(true);
}
function premiumStatus(id) {
  if (id === 'x2' && boostX2()) return `aktif · sisa ${Math.ceil((S.boost.x2Until - Date.now()) / 60000)} mnt`;
  if (id === 'autokasir' && autoKasirOn()) return 'disewa hari ini';
  if (id === 'fast' && fastOn()) return 'aktif hari ini';
  if (id === 'shield' && S.boost.shield) return `${S.boost.shield}/3 tersimpan`;
  if (id === 'branch' && S.branchPass) return '✅ slot dipesan';
  if (id === 'premshelf' && S.perks.premShelf) return '✅ terbuka';
  if (id === 'supplier' && S.boost.supDay === S.day) return 'aktif hari ini';
  return '';
}
function openDiamond(tab = 'paket') {
  if (tab === 'interior') return openInterior(); if (tab === 'lux') return openLux();
  const ex = D.diamond.exchangeValue, dv = D.diamond.directValue, live = !!(window.Payment && window.Payment.configured);
  const tabs = `<div class="tabs">${[['paket', '💎 Top Up'], ['riwayat', '🧾 Riwayat'], ['prime', '👑 Prime'], ['premium', '⚡ Fitur Khusus'], ['interior', '🛋️ Interior'], ['lux', '🏎️ Aset Mewah'], ['gaya', '🖼️ Bingkai & Logo']].map(([k, l]) => `<button class="btn small ${tab === k ? '' : 'sec'}" data-dt="${k}">${l}</button>`).join('')}<span class="pill dark">💎 ${S.diamonds.toLocaleString('id-ID')}</span></div>`;
  let body = ''; TU58.tab = tab;
  if (tab === 'paket' || tab === 'riwayat') { body = '<div data-tu58="1">' + (tab === 'paket' ? tuPaketHtml58() : tuRiwayatHtml58()) + '</div>'; } else if (tab === 'paket_lama') {
    body = `${live ? '<div class="card small">💳 Bayar via <b>QRIS</b> atau <b>Virtual Account</b>. Permata masuk otomatis setelah pembayaran terverifikasi server.</div>' : '<div class="demo">🔒 <b>Top-up segera hadir</b> — pembayaran QRIS/Virtual Account belum aktif. Tombol beli dinonaktifkan dan <b>tidak memberi permata apa pun</b> (tidak ada permata gratis).</div>'}
    <div class="card small cmp"><b>💎 Kenapa 💎 jauh lebih berharga dari uang?</b><div class="row between" style="margin-top:6px"><span>Bayar langsung: <b>1 💎 = ${rp(dv)}</b></span><span>Tukar ke kas: <b>1 💎 = ${rp(ex)}</b></span><span class="ptag">${(dv / ex).toFixed(0)}× lebih bernilai</span></div>
      <div class="muted" style="font-size:13px">+ bonus XP tiap bayar 💎 · restock instan +${Math.round(D.diamond.stockBonus * 100)}% stok · harga kas semua item +${Math.round((D.cashSurcharge - 1) * 100)}% · fitur EKSKLUSIF 💎: Apoteker Senior & Ahli, Prime Pass, Koleksi Premium, tema, SPG Premium, bingkai & logo.</div></div>
    <div class="grid">${D.diamondPackages.map(p => { const sold = p.once && S.starterBought;
      return `<div class="card row"><span style="font-size:38px">💎</span><div style="flex:1"><b>${p.label}</b> ${p.tag ? `<span class="muted">(${p.tag})</span>` : ''}<br><b>${p.diamonds} permata</b> <span class="muted">· Rp${Math.round(p.idr / p.diamonds)}/💎 · = ${rpShort(p.diamonds * dv)} nilai belanja (kalau ditukar kas hanya ${rpShort(p.diamonds * ex)})</span></div>${live ? `<button class="btn gold" data-pk="${p.id}" ${sold ? 'disabled' : ''}>${sold ? 'Terbeli' : p.price}</button>` : `<button class="btn sec" disabled>${sold ? 'Terbeli' : 'Segera hadir'}</button>`}</div>`; }).join('')}</div>
    <h3>Tukar permata → modal <span class="muted" style="font-size:13px">(kurang untung, tidak disarankan)</span></h3><div class="row"><button class="btn sec" id="ex" ${S.diamonds < 10 ? 'disabled' : ''}>10 💎 → ${rp(ex * 10)}</button><span class="muted">💎 gratis kecil (maks ${D.freeDiaDailyCap}/hari): naik level, misi, login, hari sempurna; prestasi & juara bulanan.</span></div>`;
  } else if (tab === 'prime') {
    const on = vipOn(), left = on ? Math.max(1, Math.ceil((S.vipUntil - Date.now()) / 86400e3)) : 0, V = D.vip, w = V.plans[0], m = V.plans[1];
    body = `<div class="card prem"><div class="row"><span style="font-size:52px">👑</span><div style="flex:1"><h3 style="margin:0">${V.name} ${on ? `<span class="ptag ok">AKTIF · ${left} hari lagi (s.d. ${fmtDate(S.vipUntil)})</span>` : '<span class="ptag">💎 EKSKLUSIF</span>'}</h3><span class="muted">Langganan untuk pemain yang ingin berkembang lebih cepat. Bukan paywall: semua tetap bisa dicapai dengan kas.</span></div></div>
      <ul>${V.perks.map(x => `<li>${x}</li>`).join('')}</ul>
      ${on ? (S.vipClaim === wibDate() ? '<div class="muted">✅ Bonus harian hari ini sudah diklaim.</div>' : `<button class="btn gold" id="vclaim">🎁 Klaim bonus harian ${rp(V.dailyCash)}</button>`) : ''}
      <div class="row" style="margin-top:8px">${V.plans.map(pl => `<button class="btn gold" data-vp="${pl.id}" ${S.diamonds < pl.dia ? 'disabled' : ''}>👑 ${pl.label} · 💎 ${pl.dia}${pl.days === 30 ? ' (hemat ' + Math.round((1 - (m.dia / m.days) / (w.dia / w.days)) * 100) + '%)' : ''}</button>`).join('')}</div>
      <p class="muted" style="font-size:13px">Membeli lagi saat aktif = memperpanjang. ≈ ${rp(Math.round(V.dailyCash * m.days / 1000) * 1000)} bonus kas per ${m.days} hari + kas penjualan +12% + harga 💎 −10%.</p></div>`;
  } else if (tab === 'premium') {
    body = `<p class="muted">Fitur khusus — <b>hanya bisa dibeli dengan 💎</b>.</p><div class="grid">${D.premium.map(it => { const stt = premiumStatus(it.id), full = (it.id === 'shield' && S.boost.shield >= 3) || (it.id === 'branch' && S.branchPass) || (it.id === 'autokasir' && (autoKasirOn() || S.comp.own.senior > 0 || S.comp.own.ahli > 0)) || (it.id === 'premshelf' && S.perks.premShelf) || (it.id === 'supplier' && S.boost.supDay === S.day) || (it.id === 'skip' && day.ended);
      return `<div class="card row prem"><span style="font-size:34px">${it.icon}</span><div style="flex:1"><b>${it.name}</b>${stt ? ` <span class="ptag ok">${stt}</span>` : ''} <span class="save excl">Eksklusif 💎</span><br><span class="muted">${it.desc}</span></div><button class="btn gold small" data-prem="${it.id}" ${full || S.diamonds < diaDisc(it.dia) ? 'disabled' : ''}>💎 ${diaDisc(it.dia)}</button></div>`; }).join('')}</div>
      <p class="muted" style="font-size:13px">Juga khusus 💎: Apoteker Senior & Ahli + seragam (menu 👥 Tim), tema renovasi eksklusif (Upgrade → Renovasi), SPG Premium & Legendaris, restock instan +20% (Stok), Prime Pass, bingkai & logo pemain.</p>`;
  } else {
    const fr = D.frames.map(f => { const own = S.ownedFrames.includes(f.id), on = S.frameId === f.id;
      return `<div class="card center gitem ${on ? 'on' : ''}">${badgeImg(f.id, S.logoId, 84)}<b>${f.name}</b><div class="row center">${on ? '<button class="btn sec tiny" data-unf="1">Lepas</button>' : own ? `<button class="btn tiny" data-eqf="${f.id}">Pakai</button>` : `<button class="btn gold tiny" data-bf="${f.id}" ${S.diamonds < diaDisc(f.dia) ? 'disabled' : ''}>💎 ${diaDisc(f.dia)}</button>`}</div></div>`; }).join('');
    const lg = D.logos.map(l => { const own = S.ownedLogos.includes(l.id), on = S.logoId === l.id;
      return `<div class="card center gitem ${on ? 'on' : ''}">${badgeImg(S.frameId, l.id, 84)}<b>${l.name}</b><div class="row center">${on ? '<button class="btn sec tiny" data-unl="1">Lepas</button>' : own ? `<button class="btn tiny" data-eql="${l.id}">Pakai</button>` : `<button class="btn gold tiny" data-bl="${l.id}" ${S.diamonds < diaDisc(l.dia) ? 'disabled' : ''}>💎 ${diaDisc(l.dia)}</button>`}</div></div>`; }).join('');
    body = `<div class="row">${badgeImg(S.frameId, S.logoId, 96, 'badge big')}<div><b>Gaya pemain eksklusif</b> <span class="ptag">💎 KHUSUS PERMATA</span><br><span class="muted">Tampil di profil, papan nama toko, dan baris papan peringkat semua pemain.</span></div></div>
      <h3>🖼️ Bingkai</h3><div class="ggrid">${fr}</div><h3>🔰 Logo</h3><div class="ggrid">${lg}</div>`;
  }
  modal(`<h2>💎 Toko Permata</h2>${tabs}${body}<div class="row end">${closeBtn()}</div>`, true);
  $$('[data-dt]').forEach(b => b.onclick = () => openDiamond(b.dataset.dt));
  tuBind58();
  $$('[data-vp]').forEach(b => b.onclick = () => { const pl = D.vip.plans.find(x => x.id === b.dataset.vp); if (!pl || S.diamonds < pl.dia) return SFX.err();
    S.diamonds -= pl.dia; S.stats.diaSpent += pl.dia; S.vipUntil = Math.max(Date.now(), S.vipUntil || 0) + pl.days * 86400e3; addXP(pl.dia * D.diamond.bonusXpPerDia); SFX.level(); float(640, 300, `👑 Prime aktif ${pl.label}!`, '#7b1fa2'); checkAch(); save(); cloudSave(true); openDiamond('prime'); });
  if ($('#vclaim')) $('#vclaim').onclick = () => { claimVip(); openDiamond('prime'); };
  if ($('#ex')) $('#ex').onclick = () => { if (S.diamonds >= 10) { S.diamonds -= 10; S.cash += ex * 10; save(); } openDiamond('paket'); };
  $$('[data-prem]').forEach(b => b.onclick = () => { buyPremium(b.dataset.prem); openDiamond('premium'); });
  const buyStyle = (list, own, id, after) => { const it = list.find(x => x.id === id); const cost = it ? diaDisc(it.dia) : 0; if (!it || own.includes(id) || S.diamonds < cost) return SFX.err(); S.diamonds -= cost; S.stats.diaSpent += cost; addXP(cost * D.diamond.bonusXpPerDia); own.push(id); after(id); staticKey = ''; SFX.level(); checkAch(); save(); cloudSave(true); lbDirty(); };
  $$('[data-bf]').forEach(b => b.onclick = () => { buyStyle(D.frames, S.ownedFrames, b.dataset.bf, id => S.frameId = id); openDiamond('gaya'); });
  $$('[data-bl]').forEach(b => b.onclick = () => { buyStyle(D.logos, S.ownedLogos, b.dataset.bl, id => S.logoId = id); openDiamond('gaya'); });
  $$('[data-eqf]').forEach(b => b.onclick = () => { S.frameId = b.dataset.eqf; staticKey = ''; save(); lbDirty(); openDiamond('gaya'); });
  $$('[data-eql]').forEach(b => b.onclick = () => { S.logoId = b.dataset.eql; staticKey = ''; save(); lbDirty(); openDiamond('gaya'); });
  if ($('[data-unf]')) $('[data-unf]').onclick = () => { S.frameId = ''; staticKey = ''; save(); lbDirty(); openDiamond('gaya'); };
  if ($('[data-unl]')) $('[data-unl]').onclick = () => { S.logoId = ''; staticKey = ''; save(); lbDirty(); openDiamond('gaya'); };
  bindClose();
}
// ---- PROFIL (bingkai/logo, DEV, verifikasi email) ----
function openProfile() {
  const user = session && session.kind === 'user', u = user && BK && BK.currentUser ? BK.currentUser() : null, isDev = user && devVerified();
  const devPending = user && u && (u.email || '').toLowerCase() === D.devEmail && !u.emailVerified;
  modal(`<h2>👤 Profil Pemain</h2><div class="row profile">${badgeImg(S.frameId, S.logoId, 120, 'badge huge')}<div style="flex:1"><h2 style="margin:0">${esc(S.playerName || 'Apoteker')} ${isDev || S.devGrant1M ? '<span class="devtag">DEV</span>' : ''}</h2>
      <div>🏪 <b>${esc(S.apotekName || 'Apotek Sehat Mart')}</b> · Lv ${S.level}</div>
      <div class="muted">${frameById(S.frameId) ? '🖼️ ' + frameById(S.frameId).name : 'Tanpa bingkai'} · ${logoById(S.logoId) ? '🔰 ' + logoById(S.logoId).name : 'Logo standar'}</div>
      <div class="muted">${user ? `📧 ${esc(session.email)} · ${u && u.emailVerified ? '✅ email terverifikasi' : '⚠️ email belum diverifikasi'}` : '👤 Mode tamu'}</div></div></div>
    ${devPending ? `<div class="demo">🛠️ <b>Hadiah DEV 1.000.000 💎 tertunda</b>: email akun ini belum diverifikasi. Buka email dari Firebase (cek folder spam), klik link verifikasi, lalu ketuk <b>Saya sudah verifikasi</b>.</div>` : ''}
    ${user && u && !u.emailVerified ? `<div class="row"><button class="btn sec small" id="resend">📧 Kirim ulang verifikasi</button><button class="btn small" id="recheck">🔄 Saya sudah verifikasi</button><span id="vmsg" class="muted"></span></div>` : ''}
    ${user ? `<div class="card small">🎁 Kode pemainmu: <b style="font-size:20px;letter-spacing:2px">${esc(S.gift.code || '…')}</b> <span class="muted">— bagikan ke teman agar bisa menerima hadiah.</span> <button class="btn small" id="gsend1">🎁 Kirim</button><button class="btn small sec" id="ginb1">📬 Kotak (${giftInboxN})</button></div>` : '<div class="card small muted">🎁 Kirim/terima hadiah butuh akun online.</div>'}<div class="row"><button class="btn gold" id="style">🖼️ Bingkai & Logo (💎)</button><button class="btn sec" id="ach">🏅 Prestasi & Cabang</button></div>
    <div class="row end">${closeBtn()}</div>`);
  $('#style').onclick = () => openDiamond('gaya'); $('#ach').onclick = openAchievements; if ($('#gsend1')) { $('#gsend1').onclick = () => openGiftSend(); $('#ginb1').onclick = () => openGiftInbox(); }
  if ($('#resend')) $('#resend').onclick = async () => { try { await BK.sendVerification(); $('#vmsg').textContent = '📧 Email verifikasi dikirim. Cek juga folder spam.'; } catch (e) { $('#vmsg').textContent = authErr(e); } };
  if ($('#recheck')) $('#recheck').onclick = async () => { $('#vmsg').textContent = '⏳ Memeriksa…'; try { await BK.reloadUser(); } catch (e) {} const g = devCheck(); if (g) return; openProfile(); };
  bindClose();
}
// Akun DEV: +1.000.000 💎 SEKALI, hanya bila email cocok & sudah terverifikasi (flag devGrant1M di dokumen pemain)
let devPromptShown = false;
function devCheck() {
  if (!session || session.kind !== 'user' || !BK || !BK.currentUser) return false;
  const u = BK.currentUser(); if (!u || (u.email || '').toLowerCase() !== D.devEmail) return false;
  if (!u.emailVerified) {
    if (!devPromptShown) { devPromptShown = true; setTimeout(() => { if ($('#modal').classList.contains('hidden')) devPrompt(); else float(640, 260, '🛠️ Hadiah DEV tertunda: verifikasi email dulu (Profil)', '#e65100'); }, 900); }
    return false;
  }
  if (S.devGrant1M) return false;
  S.diamonds += 1000000; S.devGrant1M = true; save(); cloudSave(true); lbDirty(); SFX.level();
  modal(`<h2>🛠️ Akun DEV terverifikasi</h2><div class="card center"><div style="font-size:54px">💎</div><b>+1.000.000 permata</b> ditambahkan (sekali saja).<br><span class="devtag">DEV</span> tampil di profil & papan peringkat.</div><div class="row end"><button class="btn gold" id="x">Mantap!</button></div>`); bindClose();
  return true;
}
// Permata hasil pembayaran asli dikreditkan SERVER (webhook) ke players/{uid}.wallet — klien hanya membaca.
function applyWallet(doc) { return false; } // v5.8: field wallet Firestore TIDAK dipercaya (bisa ditulis klien). Top up = klaim server DOKU (tuClaimAll58).
async function pollWallet(n) { return false; }

// ---------- MENU / TUTORIAL / LAPORAN ----------
const starsTxt = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
function openMenu() {
  const ss = BK && BK.syncStatus ? BK.syncStatus() : { state: 'primary', pending: 0 };
  const acct = session && session.kind === 'user' ? `👤 <b>${esc(session.email)}</b>${S.devGrant1M ? ' <span class="devtag">DEV</span>' : ''} · ${ss.state === 'primary' ? (ss.pending ? '⏳ menyinkron…' : '☁️ tersimpan online') : ss.state === 'secondary' ? '🛟 server cadangan aktif' : '📴 server sibuk — progres disimpan di HP & akan disinkron'}` : `👤 <b>Mode tamu</b> — progres hanya di perangkat ini.`;
  modal(`<h2>☰ Lainnya</h2>
    <div class="card row"><div style="flex:1">${acct}<br><span class="muted">🏪 ${esc(S.apotekName || 'Apotek Sehat Mart')} · pemilik ${esc(S.playerName || 'Apoteker')}</span></div>
      ${session && session.kind === 'user' ? '<button class="btn sec small" id="logout">Keluar</button>' : (BK && BK.mode !== 'local' ? '<button class="btn small" id="login">🔐 Daftar / Masuk (simpan online)</button>' : '<span class="muted">Server akun belum tersedia</span>')}</div>
    <div class="disc">Game ini hiburan/edukasi, bukan acuan medis. Semua merek obat & produk fiktif; harga hanya perkiraan untuk game. Untuk masalah kesehatan, tanyakan dokter atau apoteker.</div>
    ${menuGrid56()}<details class="howto"><summary>📖 Cara main (lengkap)</summary><ul>
    <li>🧺 Tiap pelanggan membawa <b>keranjang</b>. Di <b>Kasir</b>: scan semua barang, terapkan promo, scan kartu member, tawarkan produk, lalu tagih. 📄💬 Resep/keluhan di <b>Meja Apoteker</b> → tarik produk ke keranjang.</li>
    <li>🛍️ Tawarkan <b>produk pendamping</b> yang relevan. 👥 Rekrut <b>SPG</b> & pasang <b>merchandise</b> pakai omset. 🧹 Ketuk noda lantai untuk membersihkan. 🌡️ Catat suhu tiap hari (cek termometer di dinding).</li>
    <li>🧑‍⚕️ <b>Apoteker Pendamping</b> (menu 👥 Tim) menangani kasir sendiri; Magang dari omset, Senior & Ahli eksklusif 💎. 👑 <b>Prime Pass</b> di 💎 Permata.</li>
    <li>🏛️ <b>Kantor Pusat (HQ)</b>: buka cabang di kota lain, investasi, bisnis sampingan, marketing, CSR, R&D, pinjaman, aset & gaya hidup — plus event acak & tender. Cabang berjalan otomatis saat kamu tidak di sana.</li>
    <li>📍 Balas ulasan pelanggan. 🏆 Kejar peringkat omset bulanan: juara 1/2/3 dapat bonus 30%/20%/15% omset + 50/30/20 💎.</li></ul></details>
    <div class="row"><button class="btn gold" id="lbm">🏆 Peringkat Bulanan</button><button class="btn sec" id="autom">👔 Manajer & Auto</button>${canInstallUi() ? '<button class="btn" id="instm">📲 Instal Aplikasi</button>' : ''}<button class="btn sec" id="helpm">❓ Bantuan</button></div><div class="row"><button class="btn" id="prof">👤 Profil, Bingkai & Logo</button><button class="btn sec" id="ach">🏅 Prestasi & Cabang</button><button class="btn sec" id="home">📲 Layar penuh / Layar Utama</button></div>
    <p class="muted">Versi ${GAME_VERSION} · Hari ke-${S.day}, total dilayani ${S.totalServed}.</p>
    <div class="row between"><button class="btn red" id="reset">Ulang dari awal</button>${closeBtn()}</div>`);
  $('#reset').onclick = () => { if (confirm('Hapus semua progres apotek ini? (nama apotek, 💎, bingkai/logo, Prime, seragam, slot cabang 💎 & koleksi 💎 tetap)')) { const keep = { apotekName: S.apotekName, playerName: S.playerName, claimed: S.claimed, month: S.month, diamonds: S.diamonds, ownedFrames: S.ownedFrames, ownedLogos: S.ownedLogos, frameId: S.frameId, logoId: S.logoId, vipUntil: S.vipUntil, vipClaim: S.vipClaim, devGrant1M: S.devGrant1M, freeDia: S.freeDia, login: S.login, perks: S.perks, comp: { own: {}, active: '', skins: S.comp.skins, skin: S.comp.skin }, branchPass: S.branchPass, walletApplied: S.walletApplied, walletCashApplied: S.walletCashApplied, starterBought: S.starterBought, topup: S.topup }; const hq0 = defaultHQ(); hq0.slotsBought = S.hq.slotsBought; hq0.life = S.hq.life.filter(id => (D.lifestyle.find(x => x.id === id) || {}).dia); keep.hq = hq0; S = Object.assign(defaultState(), keep); syncRnd(S); ensureAllStocks(S); newDay(); staticKey = ''; save(); cloudSave(true); closeModal(); } };
  $('#home').onclick = () => homeHint(true); $('#lbm').onclick = () => openLeaderboard(); $('#autom').onclick = openAuto; $('#helpm').onclick = openHelp; if ($('#instm')) $('#instm').onclick = () => installPrompt(true);
  $('#ach').onclick = openAchievements; $('#prof').onclick = openProfile; bindMenuGrid56();
  if ($('#logout')) $('#logout').onclick = logout;
  if ($('#login')) $('#login').onclick = () => { save(); authScreen(); };
  bindClose();
}
function tutorial(next) {
  modal(`<h2>🏪 Selamat datang di Apotek Sehat Mart!</h2>${S.notice ? `<div class="demo">${S.notice}</div>` : ''}
    <p>Kamu mengelola <b>${esc(S.apotekName || 'apotek')}</b>, sebuah <b>apotek supermarket</b>: obat bebas, vitamin, minuman di kulkas, makanan sehat, alkes, perawatan tubuh, ibu & bayi, sampai gantungan kunci.</p>
    <ul><li>Ketuk <b>Kasir</b> → <b>scan</b> isi keranjang pelanggan (tarik/ketuk), terapkan <b>promo</b> & kartu <b>member</b>, lalu tagih.</li>
    <li>Ketuk <b>Meja Apoteker</b> → <b>tarik produk ke keranjang</b>. Salah ambil = penalti!</li>
    <li>Kasus bahaya (bayi, ibu hamil, tanda bahaya) → <b>Rujuk ke dokter</b>.</li>
    <li>Tawarkan <b>produk pendamping</b> yang relevan untuk omset tambahan — jangan memaksa.</li>
    <li>Pakai omset untuk <b>SPG, renovasi & merchandise</b>. Kas kurang? <b>Bayar pakai 💎</b>.</li></ul>
    <div class="disc">Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.</div>
    <div class="row end"><button class="btn sec" id="fs1">⛶ Layar penuh</button><button class="btn" id="st">Buka Apotek ▶</button></div>`);
  $('#fs1').onclick = () => toggleFullscreen();
  $('#st').onclick = () => { S.tutorialDone = true; S.notice = null; audio(); SFX.chime(); closeModal(); if (!homeHint(false) && next) next(); else if (next) pendingNext = next; };
}
function endDayReport() {
  day.reportShown = true; segClose();
  const ops = rentToday() + 60000 + S.shelves * 12000 + (S.vehicle ? 25000 : 0) + S.merch.length * 8000, wages = Math.round((S.spg.reduce((a, sp) => a + spgRole(sp.role).salary, 0) + compWage() + kasWage()) * (vipOn() ? 1 - D.vip.wages : 1)); S.cash -= ops + wages;
  const hqr = hqEndDay(ops, wages);
  const perfect = day.rxBad + day.swBad === 0 && day.lost === 0 && day.expiredSold === 0 && day.served >= 5, pg = perfect ? freeDia(1) : 0;
  const profit = day.income - day.spent - ops - wages;
  const roi = S.spg.map(sp => { const r = spgRole(sp.role), st = spgStat(sp.role); return r.staff ? `<tr><td>🧹 ${esc(sp.name)} (${r.name})</td><td>kebersihan ${Math.round(S.clean)}% · gaji ${rp(r.salary)}</td></tr>` : `<tr><td>👥 ${esc(sp.name)} (${r.name})</td><td>terbantu ${rp(st.sales)} · laba kotor ${rp(st.margin)} · gaji ${rp(r.salary)} → ROI <span style="color:${st.margin >= r.salary ? '#0b7a5a' : '#d84343'}">${Math.round((st.margin - r.salary) / r.salary * 100)}%</span></td></tr>`; }).join('');
  modal(`<h2>🌙 Laporan Hari ${S.day} ${WEATHER[day.weather].icon}</h2><div class="muted" style="font-size:12px">Prakiraan besok: ${WEATHER[weatherFor(S.day + 1)].icon} ${WEATHER[weatherFor(S.day + 1)].name}</div>
    <div class="row top" style="gap:20px"><table class="rep" style="flex:1">
      <tr><td>Omset${Object.keys(day.incBy).filter(k => day.incBy[k] > 0).length > 1 ? ' (semua toko yang kamu mainkan)' : ' ' + esc(storeName())}</td><td>${rp(day.income)}</td></tr>${Object.keys(day.incBy).filter(k => day.incBy[k] > 0).length > 1 ? Object.entries(day.incBy).filter(([, v]) => v > 0).map(([k, v]) => `<tr><td class="muted">… ${storeIcon(k)} ${esc(storeName(k))}</td><td class="muted">${rp(v)}</td></tr>`).join('') : ''}<tr><td>…dari upsell pendamping</td><td>${rp(day.upRevenue)}</td></tr><tr><td>Belanja stok</td><td>${rp(-day.spent)}</td></tr>
      <tr><td>Operasional (listrik, gaji kasir, sewa)</td><td>${rp(-ops)}</td></tr>${wages ? `<tr><td>Gaji SPG, staf & apoteker pendamping${vipOn() ? ' (Prime −20%)' : ''}</td><td>${rp(-wages)}</td></tr>` : ''}${day.capex ? `<tr><td class="muted">Investasi (rak/renovasi/merch/SPG)</td><td>${rp(-day.capex)}</td></tr>` : ''}
      <tr><td><b>Laba hari ini</b></td><td style="color:${profit >= 0 ? '#0b7a5a' : '#d84343'}">${rp(profit)}</td></tr><tr><td>Kas sekarang</td><td>${rp(S.cash)}</td></tr><tr><td>🏆 Omset ${monthName(S.month)}</td><td>${rp(S.monthOmset)}</td></tr></table>
    <table class="rep" style="flex:1">
      <tr><td>Pelanggan dilayani / kabur</td><td>${day.served} / ${day.lost}</td></tr><tr><td>Resep tepat / salah</td><td>${day.rxOk} / ${day.rxBad}</td></tr>
      <tr><td>Swamedikasi tepat / salah</td><td>${day.swOk} / ${day.swBad}</td></tr><tr><td>Upsell diterima / ditawarkan</td><td>${day.upAccepted} / ${day.upOffered}</td></tr>
      <tr><td>Barang ED terjual</td><td style="color:${day.expiredSold ? '#d84343' : 'inherit'}">${day.expiredSold}</td></tr>
      <tr><td>🧑‍⚕️ Ditangani apoteker pendamping${day.compEsc ? ' · diserahkan ke kamu' : ''}</td><td>${day.compServed}${day.compEsc ? ' · ' + day.compEsc : ''}</td></tr><tr><td>Misi selesai · Rating</td><td>${day.missions.filter(m => m.done).length}/3 · ⭐${avgRating().toFixed(1)}</td></tr></table></div>
    ${roi ? `<table class="rep small">${roi}</table><div class="muted" style="font-size:13px">ROI SPG = (laba kotor penjualan yang dibantu − gaji) ÷ gaji. Angka perkiraan.</div>` : ''}
    ${day.todayReviews.slice(-2).map(r => `<div class="card review"><span class="stars">${starsTxt(r.stars)}</span> <b>${esc(r.name)}</b>: ${esc(r.text)}</div>`).join('')}
    ${hqr.html}
    ${perfect ? `<p class="demo">🌟 Hari sempurna!${pg ? ' +' + pg + ' 💎' : ''}</p>` : ''}
    <div class="row end"><button class="btn sec" id="hqb">🏛️ Kantor Pusat</button><button class="btn sec" id="stk">📦 Cek Stok</button><button class="btn" id="nx">Hari Berikutnya ▶</button></div>`, true);
  S.day++; rollMonth(); checkAch(); save(); cloudSave(); submitLB();
  $('#nx').onclick = () => { newDay(); closeModal(); SFX.chime(); };
  $('#stk').onclick = () => { newDay(); openStock(); };
  $('#hqb').onclick = () => { newDay(); openHQ('ringkas'); };
}

// ---------- INPUT ----------
function toGame(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * LW / r.width - PADX, y: (e.clientY - r.top) * LH / r.height - PADY }; }
cv.addEventListener('pointerdown', e => {
  audio(); if (paused) return;
  const p = toGame(e), inR = (x, y, w, h, pad = 0) => p.x >= x - pad && p.x <= x + w + pad && p.y >= y - pad && p.y <= y + h + pad;
  if (petTap(p)) return;
  if (tapFloor(p)) return;
  if (p.x >= 900 && p.x <= 950 && p.y >= TOP && p.y <= TOP + 92) return openTemp();
  { const kk = kasTap(p); if (kk) return openKasir(kk); }
  if (inR(KASIR.x, KASIR.y0 - KASIR.h, KASIR.w, KASIR.h + 35, 20) || (p.x > 860 && p.y > 525 && p.y < 654)) return openKasir();
  if (inR(COUNTER.x, COUNTER.y0 - COUNTER.h, COUNTER.w, COUNTER.h + 33, 20) || (p.x > 905 && p.y > 240 && p.y < 400)) return openCounter(p);
  for (let i = 0; i < D.maxShelves; i++) { const r = shelfRect(i); if (inR(r.x, r.y0 - r.h, r.w + SH.dx, r.h + SH.depth)) { if (i < S.shelves) openStock(shelfCat(i)); else openUpgrade('rak'); return; } }
  if (p.x > 955 && p.y < 150) openStock('keras');
});
$$('#toolbar button').forEach(b => b.onclick = () => { SFX.click(); ({ toko: openToko, stok: () => openStock(), upgrade: () => openUpgrade(), spg: openSPG, antar: openDelivery, misi: openMissions, ulasan: openReviews, rank: openLeaderboard, diamond: () => openDiamond(), hq: () => openHQ(hqTab === 'cabang' ? 'cabang' : 'ringkas'), profil: openProfilHub, lux: () => openLux(), online: () => openOnline(), kasir: openKasirs, teman: () => openFriends(), help: openHelp, menu: openMenu, seru: openSeru, rank: () => openLeaderboard(), auto: () => openAuto() })[b.dataset.act](); });
$('#h-inst').onclick = () => { SFX.click(); installPrompt(true); };
$('#h-mute').onclick = () => { S.muted = !S.muted; save(); if (!S.muted) SFX.click(); };
$('#h-fs').onclick = () => toggleFullscreen();

// ---------- GAMBAR 2.5D ----------
const theme = () => { const t = D.themes.find(t => t.id === S.theme) || D.themes[0], st = S && S.hq && D.locStyle[baseId(S.hq.cur)]; let r = t;
  if (st && st.floor1 && S.theme === 'standar') r = Object.assign({}, t, { floor1: st.floor1, floor2: st.floor2, wall: st.wall, accent: st.accent, shelf: st.shelf, kasir: st.kasir, pattern: st.pattern });
  if (S && S.interior && S.interior.includes('marmer')) r = Object.assign({}, r, { floor1: '#f7f5f2', floor2: '#ebe6df', pattern: 'marmer' }); return r; };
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
  const th = theme(), ev = curEvent(), key = [styleSig(), day.weather, day.promoCat, K, storeName(), ev ? ev.id : '', S.frameId, S.logoId, luxSig()].join('|');
  if (key !== staticKey) {
    staticKey = key; staticCanvas.width = Math.round(W * K); staticCanvas.height = Math.round(H * K);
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
    drawFloorPattern(g, th);
    const lg = g.createRadialGradient(520, 360, 60, 520, 360, 760); lg.addColorStop(0, 'rgba(255,255,255,.38)'); lg.addColorStop(1, 'rgba(0,0,0,.10)'); g.fillStyle = lg; g.fillRect(0, WALL_B, W, BOTTOM - WALL_B);
    const fg = g.createLinearGradient(0, WALL_B, 0, WALL_B + 40); fg.addColorStop(0, 'rgba(0,0,0,.14)'); fg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fg; g.fillRect(0, WALL_B, W, 40);
    // dinding belakang
    const wg = g.createLinearGradient(0, TOP, 0, WALL_B); wg.addColorStop(0, shade(th.wall, 1.05)); wg.addColorStop(1, shade(th.wall, 0.9)); g.fillStyle = wg; g.fillRect(0, TOP, W, WALL_B - TOP);
    const envOn = !!locStyle().env; if (envOn) { drawEnvStatic(g, locStyle().env); drawStorefront(g); drawFrontStatic(g, locStyle().env); }
    g.fillStyle = shade(th.wall, 0.7); g.fillRect(0, WALL_B - 8, W, 8);
    if (th.deco === 'batik') { g.strokeStyle = 'rgba(93,46,12,.35)'; g.lineWidth = 1.5; for (let x = 10; x < W; x += 36) for (let y = TOP + 14; y < WALL_B - 12; y += 30) { g.beginPath(); g.ellipse(x + (y % 60 ? 18 : 0), y, 10, 6, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x + (y % 60 ? 18 : 0), y, 2, 0, 7); g.stroke(); } }
    if (th.deco === 'neon') { ['#ff4dff', '#00e5ff'].forEach((c, i) => { g.save(); g.shadowColor = c; g.shadowBlur = 12; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(0, WALL_B - 14 - i * 8); g.lineTo(W, WALL_B - 14 - i * 8); g.stroke(); g.restore(); }); }
    if (th.deco === 'emerald') { g.fillStyle = '#c9a227'; g.fillRect(0, WALL_B - 12, W, 4); g.fillRect(0, TOP + 4, W, 3); for (let x = 30; x < W; x += 120) { g.fillStyle = '#004d40'; g.beginPath(); g.moveTo(x, TOP + 12); g.lineTo(x + 8, TOP + 20); g.lineTo(x, TOP + 28); g.lineTo(x - 8, TOP + 20); g.fill(); } }
    if (th.deco === 'sakura') { for (let i = 0; i < 40; i++) { const x = (i * 97) % W, y = TOP + 10 + (i * 37) % (WALL_B - TOP - 24); g.fillStyle = i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(194,24,91,.35)'; for (let k = 0; k < 5; k++) { const a = k * 1.256; g.beginPath(); g.ellipse(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4, 2, a, 0, 7); g.fill(); } } }
    if (!envOn) for (let i = 0; i < 9; i++) { const lx = 60 + i * 140; const lgr = g.createRadialGradient(lx, TOP + 2, 2, lx, TOP + 2, 70); lgr.addColorStop(0, 'rgba(255,255,240,.55)'); lgr.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = lgr; g.fillRect(lx - 70, TOP, 140, 80); rr(g, lx - 18, TOP, 36, 5, 2, '#fffde7'); }
    if (!envOn) [20, 118].forEach(x => { rr(g, x, TOP + 12, 84, 62, 6, '#eceff1'); const sky = wetDay() ? ['#78909c', '#b0bec5'] : day.weather === 'panas' ? ['#ffb74d', '#ffe0b2'] : ['#4fc3f7', '#b3e5fc']; const sg = g.createLinearGradient(0, TOP + 16, 0, TOP + 70); sg.addColorStop(0, sky[0]); sg.addColorStop(1, sky[1]); rr(g, x + 5, TOP + 17, 74, 52, 3, sg); g.fillStyle = '#eceff1'; g.fillRect(x + 40, TOP + 17, 4, 52); g.fillStyle = 'rgba(255,255,255,.35)'; poly(g, [[x + 10, TOP + 66], [x + 24, TOP + 20], [x + 32, TOP + 20], [x + 18, TOP + 66]]); });
    if (envOn) { g.strokeStyle = '#78909c'; g.lineWidth = 1.5; [250, 530].forEach(x => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, TOP + 8); g.stroke(); }); }
    rr(g, 222, TOP + 8, 336, 46, 12, th.accent); rr(g, 222, TOP + 8, 336, 18, [12, 12, 0, 0], 'rgba(255,255,255,.15)');
    { const hasB = S.frameId || S.logoId, nm = (hasB ? '' : '✚ ') + storeName().toUpperCase(), maxW = hasB ? 276 : 318; let fs = 24; g.font = `800 ${fs}px Nunito,sans-serif`; while (g.measureText(nm).width > maxW && fs > 12) { fs--; g.font = `800 ${fs}px Nunito,sans-serif`; } txt(g, nm, hasB ? 412 : 390, TOP + 31, fs, '#fff');
      if (hasB) A.badge(g, 248, TOP + 31, 21, S.frameId, S.logoId, shade(th.accent, 0.8)); }
    rr(g, 222, TOP + 58, 336, 26, 8, '#e53935'); txt(g, `PROMO: ${catById[day.promoCat].name.toUpperCase()} DISKON 15%`, 390, TOP + 71, 13, '#fff');
    if (!envOn) { rr(g, 688, TOP + 10, 72, 76, 6, '#ffffff', '#cfd8dc'); txt(g, 'CUCI', 724, TOP + 28, 12, '#1565c0'); txt(g, 'TANGAN', 724, TOP + 43, 12, '#1565c0'); A.product(g, 'box', '#4db6ac', 724, TOP + 80, 22);
    if (ev) { rr(g, 772, TOP + 10, 124, 76, 6, '#e8f5e9', '#66bb6a'); txt(g, 'EVENT MINGGU INI', 834, TOP + 19, 8.5, '#2e7d32'); emoji(g, ev.icon, 834, TOP + 34, 15); const wds = ev.name.split(' '), half = Math.ceil(wds.length / 2); txt(g, wds.slice(0, half).join(' '), 834, TOP + 50, 9, '#1b5e20'); txt(g, wds.slice(half).join(' '), 834, TOP + 61, 9, '#1b5e20'); }
    else { rr(g, 772, TOP + 10, 124, 76, 6, '#fff8e1', '#ffcc80'); txt(g, 'MEMBER', 834, TOP + 28, 13, '#e65100'); txt(g, 'Kumpulkan poin', 834, TOP + 46, 11, '#6d4c41', 'center', 700); txt(g, 'tiap belanja!', 834, TOP + 62, 11, '#6d4c41', 'center', 700); } }
    rr(g, 904, TOP + 10, 40, 80, 6, '#ffffff', '#cfd8dc'); rr(g, 920, TOP + 18, 8, 50, 4, '#eceff1', '#b0bec5', 1); g.fillStyle = '#e53935'; g.beginPath(); g.arc(924, TOP + 72, 7, 0, 7); g.fill(); g.fillRect(922, TOP + 40, 4, 30); txt(g, 'SUHU', 924, TOP + 84, 8, '#455a64');
    drawStaticExtras(g);
    // pintu otomatis (dinding kiri)
    rr(g, 0, 548, 26, 104, 3, '#78909c'); rr(g, 28, 572, 46, 76, 6, 'rgba(0,0,0,.08)'); txt(g, 'MASUK', 50, 646, 11, th.accent);
  }
  ctx.drawImage(staticCanvas, 0, 0, W, H);
}
function drawDynamicWall(now) {
  drawEnvDynamic(now);
  rr(ctx, 574, TOP + 14, 94, 42, 10, '#263238'); txt(ctx, clockText(), 621, TOP + 35, 20, '#69f0ae');
  if (locStyle().env) {} else if (wetDay()) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.4; [20, 118].forEach(x => { for (let i = 0; i < 8; i++) { const yy = (now / 6 + i * 23) % 46; ctx.beginPath(); ctx.moveTo(x + 10 + i * 9, TOP + 19 + yy); ctx.lineTo(x + 7 + i * 9, TOP + 25 + yy); ctx.stroke(); } }); }
  else if (day.weather === 'panas') { ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(80, TOP + 34, 10, 0, 7); ctx.fill(); }
  else { ctx.fillStyle = '#fff'; [[62, 40], [72, 36], [82, 40]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, TOP + y, 7, 0, 7); ctx.fill(); }); }
  if (S.tempDay !== S.day && Math.sin(now / 250) > 0) { rr(ctx, 896, TOP + 2, 56, 16, 8, '#d84343'); txt(ctx, 'CATAT!', 924, TOP + 10, 9, '#fff'); }
  // rak obat keras di belakang meja apoteker
  const keras = D.products.filter(p => p.cat === 'keras'), sig = keras.map(p => Math.min(4, Math.ceil(qty(p.id) / 3))).join('');
  sprite('keras', sig + S.theme, 950, TOP, 310, 100, g => {
    rr(g, 958, TOP + 6, 292, 86, 6, '#eceff1', '#90a4ae');
    for (let r = 0; r < 3; r++) { const by = TOP + 34 + r * 20; g.fillStyle = '#b0bec5'; g.fillRect(962, by, 284, 2);
      keras.forEach((p, k) => { const n = Math.min(4, Math.ceil(qty(p.id) / 3)); if ((k % 3) !== r) return; const bx = 966 + Math.floor(k / 3) * 46; for (let j = 0; j < n; j++) { const L = look(p.id); A.product(g, L[0] === 'bottle' || L[0] === 'tube' || L[0] === 'inhaler' ? L[0] : 'box', L[1], bx + 5 + j * 10, by, 16); } }); }
    g.fillStyle = 'rgba(180,220,255,.22)'; g.fillRect(960, TOP + 8, 288, 82); g.fillStyle = 'rgba(255,255,255,.4)'; poly(g, [[980, TOP + 88], [1010, TOP + 10], [1024, TOP + 10], [994, TOP + 88]]);
    rr(g, 1018, TOP + 76, 174, 16, 5, '#b71c1c'); txt(g, 'OBAT KERAS — DENGAN RESEP', 1105, TOP + 84, 10, '#fff');
  });
  drawWallDynamic(now);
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
    rr(g, x, ft, w, 15, [3, 3, 0, 0], cat.color); txt(g, '❄ ' + cat.name.toUpperCase(), x + w / 2, ft + 8, cat.name.length > 14 ? 7 : 8.5, '#fff');
  } else {
    { const sp = theme().shelf || ['#f4f6f7', '#fbfcfc', '#b8c4c9']; box3d(g, x, y0, y1, w, h, sp[0], sp[1], sp[2]); }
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
      g.fillStyle = '#90a4ae'; g.fillRect(x, lip, w, 2); if (hasInt('led')) ledStrip(g, x, lip, w);
    }
    rr(g, x, ft, w, 15, [3, 3, 0, 0], cat.color); txt(g, cat.name.toUpperCase(), x + w / 2, ft + 8, cat.name.length > 20 ? 6.5 : cat.name.length > 14 ? 7.5 : 9, '#fff');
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
  const cat = catById[shelfCat(i)];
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
  { const kc = theme().kasir || ['#6d4c41', '#8d6e63', '#4e342e']; box3d(g, c.x, c.y0, c.y1, c.w, c.h, kc[0], kc[1], kc[2]); }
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
  if (wetDay() && (c.state === 'enter' || c.state === 'leave')) emoji(ctx, '☂️', c.x + 2, headY - 14, 22);
  if (c.celeb) { const tt = performance.now() / 400; ctx.fillStyle = `rgba(171,71,188,${0.22 + 0.1 * Math.sin(tt)})`; ctx.beginPath(); ctx.ellipse(c.x, c.y + 2, 26, 8, 0, 0, 7); ctx.fill(); emoji(ctx, '🕶️', c.x - 1, headY + 12, 17); rr(ctx, c.x + 8, headY - 28, 20, 20, 10, '#8e24aa'); txt(ctx, '?', c.x + 18, headY - 18, 15, '#fff'); }
  if (c.vip) emoji(ctx, '👑', c.x, headY - 6, 18);
  if (c.sultan) { emoji(ctx, '💎', c.x - 11, headY - 4, 15); emoji(ctx, '👑', c.x + 6, headY - 8, 19); }
  if (c.member && c.type === 'shop') { rr(ctx, c.x + 10, c.y - 36, 13, 9, 2, '#1565c0'); ctx.fillStyle = '#ffd54f'; ctx.fillRect(c.x + 12, c.y - 34, 4, 3); }
  if (c.type === 'shop' && c.items.length && c.state !== 'leave' && !((c.state === 'kasir') && !moving)) { const n = c.items.length; rr(ctx, c.x - 17, headY - 30, 34, 18, 9, 'rgba(255,255,255,.92)', '#0b7a5a', 1.5); txt(ctx, '🧺' + n, c.x, headY - 21, 11, '#0b5a43'); }
  if (c.state === 'leave') { if (c.mood === 'happy') { rr(ctx, c.x + 10, c.y - 30, 14, 16, 2, '#fff', '#0b7a5a', 1.5); } emoji(ctx, c.mood === 'happy' ? '😊' : c.mood === 'angry' ? '💢' : '😞', c.x + 18, headY, 16); return; }
  if ((c.state === 'kasir' || c.state === 'counter') && !moving) {
    const icon = c.type === 'shop' ? '🧺' : c.type === 'rx' ? '📄' : '💬', by = headY - 46;
    rr(ctx, c.x - 20, by, 40, 36, 10, '#fff', c.sultan ? '#7b1fa2' : c.vip ? '#f5b301' : '#0b7a5a');
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(c.x - 5, by + 36); ctx.lineTo(c.x + 5, by + 36); ctx.lineTo(c.x, by + 42); ctx.fill();
    emoji(ctx, icon, c.x, by + 16, c.type === 'shop' ? 17 : 20); if (c.type === 'shop') txt(ctx, c.items.length + ' brg', c.x, by + 30, 9, '#0b5a43');
    if (c.escalated) emoji(ctx, '🙋', c.x + 24, by + 4, 17);
    if (c.compProg > 0) { rr(ctx, c.x - 24, c.y + 6, 48, 7, 3, 'rgba(0,0,0,.22)'); rr(ctx, c.x - 24, c.y + 6, 48 * c.compProg, 7, 3, '#1565c0'); txt(ctx, '🤝', c.x, c.y + 24, 11, '#1565c0'); }
    const f = 1 - c.patience / c.maxPatience;
    rr(ctx, c.x - 20, by - 8, 40, 5, 3, 'rgba(0,0,0,.15)'); rr(ctx, c.x - 20, by - 8, 40 * Math.max(0, f), 5, 3, f > 0.5 ? '#43a047' : f > 0.25 ? '#f5b301' : '#d84343');
  }
}
function drawScene() {
  drawDirt();
  const list = [];
  for (let i = 0; i < D.maxShelves; i++) { const r = shelfRect(i); list.push({ y: r.y1, f: () => { const pad = 24; if (i < S.shelves) sprite('s' + i, shelfSig(i) + styleSig(), r.x - pad, r.y0 - r.h - pad, r.w + SH.dx + pad * 2 + 10, r.h + SH.depth + pad * 2, g => drawShelf(g, i)); else sprite('l' + i, 'L' + S.shelves + shelfCost() + shelfCat(i), r.x - 10, r.y0 - r.h - 10, r.w + SH.dx + 30, r.h + SH.depth + 20, g => drawLocked(g, i)); } }); }
  list.push({ y: 175, f: () => drawCrewAt('apoteker', staff.apoteker, DESK59.a.cx, 175) }); list.push({ y: 176, f: () => drawKonsulStaff59() });
  list.push({ y: COUNTER.y1, f: () => sprite('counter', styleSig(), COUNTER.x - 10, COUNTER.y0 - COUNTER.h - 30, COUNTER.w + 40, COUNTER.h + 50, drawCounter) });
  list.push({ y: 420, f: () => { const a = apSlotOf(1), px = kasMulti() ? KAS_X(1) + 60 : KASIR.x + 182; if (!a) return drawCrewAt('kasir', staff.kasir, px, 420); const busy = !!AP.tasks[a.key], nh = apHelpersAt1().length, nm = `🧑‍⚕️ ${personOf(a.def)} · Lv${a.lv}${a.rental ? ' (sewa)' : ''}${nh ? ' +' + nh + ' APING' : ''}`, col = compSkin() ? compSkin().uniform : isBranch() ? (locStyle().uniform || a.def.uniform) : a.def.uniform; P.draw(ctx, compLook(a.def), px, 420, 0, false, { reach: busy && Math.sin(performance.now() / 170) > 0.1 }); rr(ctx, px - 62, 420 - 98, 124, 15, 7, col); txt(ctx, nm, px, 420 - 90, 9, '#fff'); if (a.def.tier > 1) txt(ctx, a.def.tier > 2 ? '★★★' : '★★', px, 420 - 108, 10, '#f5b301'); } });
  if (kasMulti()) drawMultiKasir(list); else list.push({ y: KASIR.y1, f: () => sprite('kasir', 'k' + styleSig(), KASIR.x - 10, KASIR.y0 - KASIR.h - 40, KASIR.w + 40, KASIR.h + 60, drawKasir) });
  const v = D.vehicles.find(v => v.id === S.vehicle);
  if (v) list.push({ y: 640, f: () => {
    if (delivery.busy > 0) { rr(ctx, 1110, 612, 160, 36, 10, 'rgba(255,255,255,.88)'); txt(ctx, `${v.emoji} antar ${Math.ceil(delivery.busy)} dtk`, 1190, 630, 16, '#0b5a43'); }
    else { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(1236, 646, 26, 6, 0, 0, 7); ctx.fill(); emoji(ctx, v.emoji, 1235, 624, 42); const left = delivery.orders.filter(o => !o.done).length; if (left) { rr(ctx, 1250, 596, 24, 22, 11, '#d84343'); txt(ctx, String(left), 1262, 607, 13, '#fff'); } } } });
  S.merch.forEach(id => { const m = merchById[id]; list.push({ y: m.id === 'chiller' ? 478 : 575, f: () => sprite('m_' + id, id + S.theme, m.id === 'chiller' ? 900 : m.x - 60, m.id === 'chiller' ? 380 : 470, 130, 120, g => drawMerch(g, m)) }); });
  S.spg.forEach((sp, i) => { const pos = spgPos(sp, i); if (!pos) return; list.push({ y: pos.y, f: () => { P.draw(ctx, sp.look || (sp.look = spgMake(sp)), pos.x, pos.y, pos.phase || 0, !!pos.moving, { reach: !pos.moving && sp.role !== 'cleaner' && Math.sin(performance.now() / 600 + i) > 0.7 }); if (sp.role !== 'cleaner') { rr(ctx, pos.x - 26, pos.y - 92, 52, 13, 6, spgRole(sp.role).uniform); txt(ctx, 'SPG ' + sp.name, pos.x, pos.y - 85, 8.5, '#fff'); } } }); });
  (S.premiumSpg || []).forEach((id, i) => { const r = D.premiumSpg.find(x => x.id === id); if (!r) return; const pos = { x: id === 'legend' ? 612 : 452, y: 548 }; list.push({ y: pos.y, f: () => { const sp = premiumLooks[id] || (premiumLooks[id] = P.make('spg', { uniform: r.uniform })); P.draw(ctx, sp, pos.x, pos.y, 0, false, { reach: Math.sin(performance.now() / 500 + i) > 0.6 }); rr(ctx, pos.x - 34, pos.y - 94, 68, 14, 7, r.uniform); txt(ctx, id === 'legend' ? '★ LEGENDARIS' : '★ PREMIUM', pos.x, pos.y - 87, 8.5, '#fff'); } }); });
  { const now = performance.now(); (S.interior || []).forEach(id => { const it = D.interior.find(x => x.id === id); if (!it || it.kind !== 'floor' || id === 'marmer') return; const pos = FLOOR_ITEMS[id] || LOC_ITEM_POS; list.push({ y: pos[1], f: () => drawFloorItem(id, now) }); });
    if (isBranch()) list.push({ y: 566, f: () => drawBranchProp(now) });
    if (S.impulse) list.push({ y: 478, f: () => sprite('imp', 'i' + D.products.filter(p => p.cat === 'impuls').map(p => qty(p.id) > 0 ? 1 : 0).join(''), 1226, 380, 54, 106, drawImpulseRack) }); }
  extraScene59(list); drawPetScene(list);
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
  if (kq) { const ac = activeComp(); txt(ctx, ac ? `🤝 ${personOf(ac.def)} di kasir · ketuk untuk ambil alih` : '👆 Ketuk untuk scan & bayar', 1272, KASIR.y1 + 18, 15, ac ? '#1565c0' : '#b07d00', 'right'); }
  ctx.globalAlpha = 1;
  if (isRush() && !day.ended) { rr(ctx, 350, 516, 300, 30, 15, '#ff7043'); txt(ctx, '⏰ JAM SIBUK! Pelanggan membludak', 500, 531, 14, '#fff'); }
  if (day.ended && !day.reportShown) { rr(ctx, 440, 300, 400, 60, 16, 'rgba(0,0,0,.65)'); txt(ctx, '🌙 Toko tutup… melayani sisa pelanggan', 640, 330, 19, '#fff'); }
}
let hudCache = '';
function updateHUD() {
  const vals = [`Hari ${S.day} · ${clockText()}`, rp(S.cash), `💎 ${S.diamonds}${vipOn() ? ' 👑' : ''}`, `Lv ${S.level}`, `⭐ ${avgRating().toFixed(1)}`, WEATHER[day.weather].icon + '›' + WEATHER[weatherFor(S.day + 1)].icon, S.muted ? '🔇' : '🔊', (D.vehicles.find(v => v.id === S.vehicle) || { emoji: '🛵' }).emoji + ' Antar', `🎯 Misi ${day.missions.filter(m => m.done).length}/3`];
  $('#h-time').style.width = Math.min(100, day.t / day.len * 100) + '%';
  $('#h-xp').style.width = (S.xp / xpNeed(S.level) * 100) + '%';
  renderBrbar(); const om = omsetHTML(), hb = hudBadges(); vals.push(om, hb); const k = vals.join('|'); if (k === hudCache) return; hudCache = k;
  if ($('#h-oms')) $('#h-oms').innerHTML = om; applyHudBadges(hb); { const hud = $('#hud'), st = locStyle(); hud.classList.toggle('see', !!st.env); hud.style.setProperty('--hudc', st.hud || 'rgba(11,90,67,.62)'); }
  ['#h-day', '#h-cash', '#h-dia', '#h-lvl', '#h-rep', '#h-weather', '#h-mute', '#b-antar', '#b-misi'].forEach((s, i) => { const el = $(s); if (el) el.textContent = vals[i]; });
}

// ================= v4: SPG, MERCHANDISE, PERMATA, ULASAN, PERINGKAT, AKUN =================
const merchById = Object.fromEntries(D.merch.map(m => [m.id, m]));
const premiumLooks = {};
const MERCH_ICON = { standee: '🪧', endcap: '🛒', booth: '🍊', kids: '🧸', tensi: '🩺', chiller: '🧊' };
const spgRole = id => D.spgRoles.find(r => r.id === id);
const hasSpg = id => S.spg.some(s => s.role === id);
const hasMerch = id => S.merch.includes(id);
const spgStat = id => (day.spgStat[id] = day.spgStat[id] || { sales: 0, margin: 0 });
const mod = k => intMod(k) + luxBonus(k) + S.merch.reduce((a, id) => a + (merchById[id][k] || 0), 0) + (S.premiumSpg || []).reduce((a, id) => a + ((D.premiumSpg.find(x => x.id === id) || {})[k] || 0), 0);
const autoKasirOn = () => S.boost && S.boost.autoDay === S.day;
const fastOn = () => S.boost && S.boost.fastDay === S.day;
function curEvent() { const wk = Math.floor((S.day - 1) / 7); return wk >= 1 ? D.events[(wk - 1) % D.events.length] : null; }
function trafficMult() {
  let m = 1 + (avgRating() - 3.5) * 0.15 + mod('traffic') + S.spg.filter(s => s.role !== 'cleaner').length * 0.04 + ((curEvent() || {}).traffic || 0) + (vipOn() ? D.vip.traffic : 0);
  if (S.clean < 50) m -= 0.08; return Math.max(0.6, m) * locTrafficMult() * (1 + mktBonus() + seasonTraffic() + (S.rival && S.rival.cur && S.rival.cur.promo ? D.rival.siasat[0].traffic : 0)) * ((D.weather[day.weather] || {}).traffic || 1);
}
function rollMonth() { const m = monthKey(); if (S.month !== m) { S.lastMonth = { month: S.month, omset: Math.round(S.monthOmset) }; S.month = m; S.monthOmset = 0; } }
const prevMonth = m => { const [y, mo] = m.split('-').map(Number); return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`; };

// ---- bayar pakai kas atau 💎 ----
// ================= v5.1: PRIME PASS, APOTEKER PENDAMPING, EKONOMI 💎 =================
const vipOn = () => (S.vipUntil || 0) > Date.now();
const diaDisc = d => vipOn() ? Math.max(1, Math.round(d * (1 - D.diamond.primeDiscount))) : d;
const diaPrice = cost => diaDisc(Math.max(1, Math.ceil(cost / D.diamond.directValue)));
const cashCost = cost => Math.round(cost * D.cashSurcharge / 1000) * 1000;
const buyMult = () => (S.boost && S.boost.supDay === S.day ? 0.8 : 1) * (1 + Math.min(0.5, fxSum('cost'))) * (1 - 0.04 * brLv('stok'));
function freeDia(n) { // 💎 gratis berulang: dibatasi per hari (WIB). Prestasi sekali-pakai & juara bulanan tidak lewat sini.
  const t = wibDate(); if (!S.freeDia || S.freeDia.d !== t) S.freeDia = { d: t, n: 0 };
  const g = Math.max(0, Math.min(Math.floor(n), D.freeDiaDailyCap - S.freeDia.n)); S.freeDia.n += g; diaAdd510(g, 'free'); return g;
}
function claimVip() {
  if (!vipOn() || S.vipClaim === wibDate()) return false;
  S.vipClaim = wibDate(); S.cash += D.vip.dailyCash; SFX.level(); if (floats) float(640, 300, `👑 Bonus Prime +${rp(D.vip.dailyCash)}`, '#7b1fa2'); save(); if (session && session.kind === 'user') cloudSave(true); return true;
}
function vipDaily(next) {
  if (!vipOn() || S.vipClaim === wibDate()) return next();
  modal(`<h2>👑 Bonus Harian Prime</h2><div class="card center"><div style="font-size:54px">👑</div>Terima kasih sudah jadi member <b>${D.vip.name}</b>!<br><b class="price">+${rp(D.vip.dailyCash)}</b> kas untuk hari ini.</div><div class="row end"><button class="btn gold" id="claim">Ambil bonus</button></div>`);
  $('#claim').onclick = () => { claimVip(); closeModal(); next(); };
}
const custMult = c => c.sultan ? D.vip.sultanMult : c.vip ? 1.2 : 1;

function payBtns(key, cost, cashPre = '', diaPre = '', stock = false) {
  const d = diaPrice(cost), cc = stock ? cost : cashCost(cost), canCash = S.cash >= cc, canDia = S.diamonds >= d;
  const save = Math.max(0, Math.round((1 - d / Math.max(1, cc / D.diamond.exchangeValue)) * 100));
  return `<button class="btn small" data-pay="${key}" data-pm="cash" ${canCash ? '' : 'disabled'}>${cashPre}${rp(cc)}</button>`
    + `<button class="btn gold small ${canCash ? '' : 'pulse'}" data-pay="${key}" data-pm="dia" ${canDia ? '' : 'disabled'}>${diaPre || (canCash ? '' : 'Bayar pakai ')}💎 ${d}</button>`
    + (stock ? `<span class="save">+${Math.round(D.diamond.stockBonus * 100)}% stok · instan</span>` : `<span class="save">Hemat ${save}% pakai 💎</span>`)
    + (!canCash && !canDia ? `<button class="btn sec small" data-topup="1">+💎</button>` : '');
}
function diaBtn(key, d) { // item KHUSUS 💎 (tidak bisa dibeli dengan kas)
  const dd = diaDisc(d);
  return `<button class="btn gold small" data-pay="${key}" data-pm="dia" ${S.diamonds >= dd ? '' : 'disabled'}>💎 ${dd}</button><span class="save excl">Eksklusif 💎</span>` + (S.diamonds < dd ? `<button class="btn sec small" data-topup="1">+💎</button>` : '');
}
const diaNote = () => `<p class="muted" style="font-size:14px">💡 Bayar pakai 💎: 1 💎 = ${rp(D.diamond.directValue)} nilai barang — <b>${(D.diamond.directValue / D.diamond.exchangeValue).toFixed(0)}× lebih bernilai</b> daripada menukar 💎 ke kas (1 💎 = ${rp(D.diamond.exchangeValue)}). Harga kas sudah +${Math.round((D.cashSurcharge - 1) * 100)}%, bayar 💎 dapat bonus XP. Semua item progres tetap bisa dibeli dengan kas — hanya lebih lambat.</p>`;
function bindPay(map) {
  $$('[data-pay]').forEach(b => b.onclick = () => {
    const h = map[b.dataset.pay]; if (!h) return; const d = h.dia ? diaDisc(h.dia) : diaPrice(h.cost), pm = b.dataset.pm;
    if (pm === 'dia') { if (S.diamonds < d) return SFX.err(); S.diamonds -= d; S.stats.diaSpent += d; float(640, 320, `-${d} 💎 · +${d * D.diamond.bonusXpPerDia} XP bonus`, '#7b1fa2'); addXP(d * D.diamond.bonusXpPerDia); }
    else { if (h.dia && !h.cost) return SFX.err(); const cc = h.stock ? h.cost : cashCost(h.cost); if (S.cash < cc) return SFX.err(); S.cash -= cc; if (h.stock) day.spent += cc; else day.capex += cc; }
    SFX.ok(); h.ok(pm); checkAch(); save(); if (pm === 'dia') cloudSave(true); if (h.after) h.after();
  });
  $$('[data-topup]').forEach(b => b.onclick = () => openDiamond('paket'));
}

// ---- apoteker pendamping ----
const compDef = id => D.companions.find(c => c.id === id);
const compInterval = (d, lv) => Math.max(1, d.base - d.step * (lv - 1));
function activeComp() {
  let best = null; const own = (S.comp && S.comp.own) || {}, sel = S.comp && S.comp.active;
  if (sel && own[sel] > 0) best = { def: compDef(sel), lv: own[sel] };
  if (autoKasirOn() && (!best || best.def.tier < 2)) best = { def: compDef('senior'), lv: 1, rental: true }; // Auto-Kasir lama = sewa Senior Lv1 sehari
  return best;
}
const compSkin = () => D.compSkins.find(s => s.id === (S.comp && S.comp.skin));
const compLooks = {};
function compLook(def) {
  if (isBranch()) { const L = crewLook(def.id); if (L) return L; }
  const sk = compSkin(), key = def.id + '|' + (sk ? sk.id : '');
  return compLooks[key] || (compLooks[key] = P.make('pendamping', { uniform: sk ? sk.uniform : def.uniform, trim: sk ? sk.trim : def.trim, skin: def.id === 'ahli' ? '#dca47f' : def.id === 'magang' ? '#f6d5bd' : '#ecbf9c',
    hair: def.id === 'ahli' ? 'short' : null, hijab: def.id === 'senior' ? '#ffffff' : def.id === 'magang' ? '#a5d6a7' : null }));
}
const portraitCache = {};
function compPortrait(def) {
  const sk = compSkin(), key = def.id + '|' + (sk ? sk.id : '') + '|' + (isBranch() ? HQ().cur : '');
  if (!portraitCache[key]) { const c = document.createElement('canvas'); c.width = 84; c.height = 112; const g = c.getContext('2d'); g.fillStyle = 'rgba(255,255,255,.0)'; P.draw(g, compLook(def), 42, 106, 0, false, { size: 1.15 }); portraitCache[key] = c.toDataURL(); }
  return portraitCache[key];
}
const comp = { task: null };
function compWage() { return S.comp && S.comp.own && S.comp.own.magang > 0 ? compDef('magang').salary : 0; } // v5.5: semua APING bekerja → magang selalu digaji
function updateCompanion(dt) {
  const a = activeComp(); if (!a) { if (comp.task) comp.task.c.compProg = 0; comp.task = null; return; }
  const d = a.def, spd = vipOn() ? 1 - D.vip.comp : 1;
  let tk = comp.task;
  if (tk && !(customers.includes(tk.c) && !tk.c.path.length && tk.c.state === tk.kind)) { tk.c.compProg = 0; tk = comp.task = null; }
  if (!tk) {
    const cands = []; const kc = kasirQk((S.kas && S.kas.comp) || 1)[0]; if (kc) cands.push(kc);
    if (d.counter) { const cc = queueOf('counter').filter(c => !c.path.length && !c.escalated)[0]; if (cc) cands.push(cc); }
    if (!cands.length) return;
    const c = cands.sort((x, y) => y.patience / y.maxPatience - x.patience / x.maxPatience)[0];
    const dur = (c.state === 'kasir' ? compInterval(d, a.lv) * (0.5 + 0.2 * c.items.length) : d.cBase - d.cStep * (a.lv - 1)) * spd;
    tk = comp.task = { c, t: 0, dur, kind: c.state };
  }
  tk.t += dt; tk.c.compProg = Math.min(1, tk.t / tk.dur);
  if (tk.t >= tk.dur) { comp.task = null; tk.c.compProg = 0; if (tk.kind === 'kasir') compCheckout(tk.c, a); else compServeCounter(tk.c, a); }
}
function compCheckout(c, a) {
  const d = a.def, lv = a.lv; addChillerDrink(c);
  if (d.edCheck) for (let k = c.items.length - 1; k >= 0; k--) { const it = c.items[k]; if (it.exp && !swapFresh(c, k)) { c.items.splice(k, 1); float(c.x, c.y - 120, '🗑️ barang ED dibatalkan', '#6d4c41'); } }
  if (d.upsell) {
    const ids = D.kasirUpsell.filter(id => expiredQty(id) === 0 && qty(id) > 0 && !c.items.some(i => i.id === id) && (unlockedCats().includes(prodById[id].cat) || prodById[id].cat === 'minuman'));
    if (ids.length) { const id = pick(ids), p = d.upsell + d.upStep * (lv - 1) + mod('upsell') * 0.5 + (day.weather === 'panas' && prodById[id].cat === 'minuman' ? 0.15 : 0); day.upOffered++;
      if (Math.random() < p) { c.items.push({ id, exp: take(id, 1), upsell: true }); day.upAccepted++; day.upRevenue += price(id); float(c.x + 30, c.y - 140, '🛍️ upsell!', '#0b7a5a'); } }
  }
  const pm = Math.min(1, d.member + d.memberStep * (lv - 1));
  day.compServed++; finalizeCheckout(c, { promo: true, member: Math.random() < pm, auto: d.tier < 2, comp: true });
}
function compServeCounter(c, a) { // hanya Apoteker Ahli. Ragu / stok kurang → diserahkan ke pemain (tanpa penalti).
  const d = a.def, cs = c.case, acc = d.acc + d.accStep * (a.lv - 1), esc = why => { c.escalated = true; day.compEsc++; float(c.x, c.y - 120, '🙋 ' + why, '#e65100'); SFX.click(); };
  if (cs.need === null) { // kasus rujuk
    if (Math.random() > acc) return esc('Perlu dicek Anda');
    day.compServed++; day.referOk++; S.stats.referOk++; changeRep(2); addXP(15); day.served++; S.totalServed++; rate(5, c, 'rujuk_ok'); SFX.ok(); float(c.x, c.y - 100, '🏥 Dirujuk ke dokter', '#0b7a5a'); leave(c, 'happy'); checkMissions(); return;
  }
  const lines = c.type === 'rx' ? [[cs.ok[0], cs.qty]] : (cs.need || []).map(slot => [slot[0], 1]);
  if (!lines.length || Math.random() > acc) return esc('Perlu dicek Anda');
  if (lines.some(([id, n]) => qty(id) - expiredQty(id) < n)) return esc('Stok kurang');
  let paid = 0; lines.forEach(([id, n]) => { removeExpired(id); take(id, n); paid += price(id) * n; });
  if (c.type === 'rx') { paid += 5000; day.rxOk++; S.stats.rxOk++; changeRep(2); addXP(14); } else { day.swOk++; changeRep(1); addXP(10); }
  if (paid > 0) earn(paid, c.x, c.y - 90);
  day.compServed++; day.served++; S.totalServed++; dirty(0.3); rate(5, c, c.type === 'rx' ? 'rx_ok' : 'ramah'); SFX.ok(); float(c.x, c.y - 120, '✅ ' + personOf(a.def) + ' melayani', '#1565c0'); leave(c, 'happy'); checkMissions();
}
function hireComp(id) { const d = compDef(id); S.comp.own[id] = 1; if (!S.comp.active || compDef(S.comp.active).tier < d.tier) S.comp.active = id; float(640, 330, `🧑‍⚕️ ${personOf(d)} bergabung!`, '#1565c0'); checkAch(); }
function upgradeComp(id) { const d = compDef(id); if (S.comp.own[id] < d.maxLv) S.comp.own[id]++; float(640, 330, `⬆️ ${personOf(d)} naik ke Lv ${S.comp.own[id]}`, '#1565c0'); }
const teamTabs = t => `<div class="tabs">${[['apoteker', '🧑‍⚕️ Apoteker Pendamping'], ['spg', '👥 SPG & Staf'], ['auto', '👔 Manajer & Auto']].map(([k, l]) => `<button class="btn small ${t === k ? '' : 'sec'}" data-tt="${k}">${l}</button>`).join('')}<span class="pill dark">💰 ${rp(S.cash)} · 💎 ${S.diamonds.toLocaleString('id-ID')}</span></div>`;
function openComp() {
  const pays = {}, a = activeComp(), own = S.comp.own;
  const cards = D.companions.map(d => {
    const lv = own[d.id] || 0, owned = lv > 0, L = Math.max(1, lv), sec = compInterval(d, L), nxt = owned && lv < d.maxLv ? compInterval(d, lv + 1) : null, isAct = a && !a.rental && a.def.id === d.id;
    const pm = Math.round(Math.min(1, d.member + d.memberStep * (L - 1)) * 100), up = Math.round((d.upsell + d.upStep * (L - 1)) * 100);
    const abil = [`🛒 Kasir otomatis: <b>${sec.toFixed(1)} dtk</b>/pelanggan (±${Math.round(60 / sec)}/menit)${nxt ? ` → Lv${lv + 1}: ${nxt.toFixed(1)} dtk` : ''}`, `🏷️ Promo selalu benar · 💳 Kartu member ${pm}%`, d.upsell ? `🛍️ Upsell otomatis ±${up}%` : '🚫 Tanpa upsell', d.edCheck ? '🔁 Menukar barang kedaluwarsa otomatis' : '⚠️ Tidak mengecek kedaluwarsa',
      d.counter ? `💊 Meja apoteker: resep & keluhan, akurasi ${Math.round((d.acc + d.accStep * (L - 1)) * 100)}% · ${(d.cBase - d.cStep * (L - 1)).toFixed(1)} dtk/pelanggan` : ''].filter(Boolean);
    let act = '';
    if (d.tier === 1) {
      pays['ch_' + d.id] = { cost: d.hire, ok: () => hireComp(d.id) };
      if (!owned) act = S.level < d.minLevel ? `<span class="muted">🔒 Buka di Level ${d.minLevel}</span>` : payBtns('ch_' + d.id, d.hire);
    } else { pays['ch_' + d.id] = { dia: d.dia, ok: () => hireComp(d.id) }; if (!owned) act = diaBtn('ch_' + d.id, d.dia); }
    if (owned) {
      const u = d.up[lv - 1];
      if (u) { pays['cu_' + d.id] = u.cash ? { cost: u.cash, ok: () => upgradeComp(d.id) } : { dia: u.dia, ok: () => upgradeComp(d.id) }; act = (u.cash ? payBtns('cu_' + d.id, u.cash, '⬆️ Lv' + (lv + 1) + ' ') : diaBtn('cu_' + d.id, u.dia)); act = `<span class="muted">⬆️ ke Lv ${lv + 1}:</span> ` + act; }
      else act = '<span class="price">✅ Level maksimal</span>';
      act += isAct ? ' <span class="ptag ok">BERTUGAS</span>' : ` <button class="btn small sec" data-ca="${d.id}">Jadikan bertugas</button>`;
    }
    return `<div class="card row ${d.tier > 1 ? 'prem' : ''}"><img class="cport" src="${compPortrait(d)}" alt=""><div style="flex:1"><b>${d.name}</b> <span class="muted">· ${esc(personOf(d))}</span> ${d.tier > 1 ? '<span class="ptag">💎 EKSKLUSIF</span>' : '<span class="ptag ok">DARI OMSET</span>'} ${owned ? `<span class="muted">Lv ${lv}/${d.maxLv}</span>` : ''}
      <br><span class="muted">${d.desc}</span><br><span class="muted" style="font-size:13px">${abil.join(' · ')} · ${d.salary ? 'gaji ' + rp(d.salary) + '/hari' : 'tanpa gaji'}${d.hire && !owned ? ' · rekrut ' + rp(d.hire) : ''}${d.dia && !owned ? ' · ' + d.dia + ' 💎' : ''}</span>
      <div class="row" style="margin-top:6px">${act}</div></div></div>`;
  }).join('');
  const rent = D.premium.find(x => x.id === 'autokasir'), rentOff = own.senior > 0 || own.ahli > 0 || autoKasirOn();
  const skins = D.compSkins.map(s => { const has = S.comp.skins.includes(s.id), on = S.comp.skin === s.id; pays['sk_' + s.id] = { dia: s.dia, ok: () => { S.comp.skins.push(s.id); S.comp.skin = s.id; } };
    return `<div class="card center gitem ${on ? 'on' : ''}"><span class="swatch" style="background:${s.uniform};border:3px solid ${s.trim}">🧑‍⚕️</span><b>${s.name}</b><div class="row center">${on ? '<button class="btn sec tiny" data-sk="">Lepas</button>' : has ? `<button class="btn tiny" data-sk="${s.id}">Pakai</button>` : diaBtn('sk_' + s.id, s.dia)}</div></div>`; }).join('');
  modal(`<h2>👥 Tim</h2>${teamTabs('apoteker')}
    <p class="muted">Apoteker pendamping <b>berdiri di kasir</b> dan memindai + menagih pelanggan sendiri supaya antrean cepat. Kecepatan kamu sendiri ±10 dtk/pelanggan. Hanya <b>satu</b> yang bertugas; kamu tetap bisa ketuk kasir untuk mengambil alih. ${a ? `Bertugas sekarang: <b>${a.def.person}</b> Lv ${a.lv}${a.rental ? ' (sewa 1 hari)' : ''}.` : '<b>Belum ada yang bertugas.</b>'}</p>
    <div class="grid">${cards}</div>
    <div class="card prem row"><span style="font-size:34px">${rent.icon}</span><div style="flex:1"><b>${rent.name}</b> <span class="ptag">💎 EKSKLUSIF</span><br><span class="muted">${rent.desc}</span></div><button class="btn gold small" data-rent="1" ${rentOff || S.diamonds < diaDisc(rent.dia) ? 'disabled' : ''}>💎 ${diaDisc(rent.dia)}</button></div>
    <h3>🎽 Seragam Pendamping <span class="ptag">💎 EKSKLUSIF</span></h3><div class="ggrid" style="grid-template-columns:repeat(3,1fr)">${skins}</div>${diaNote()}<div class="row end">${closeBtn()}</div>`, true);
  $$('[data-tt]').forEach(b => b.onclick = () => openSPG(b.dataset.tt));
  Object.values(pays).forEach(h => h.after = openComp); bindPay(pays);
  $$('[data-ca]').forEach(b => b.onclick = () => { S.comp.active = b.dataset.ca; SFX.click(); save(); openComp(); });
  $$('[data-sk]').forEach(b => b.onclick = () => { S.comp.skin = b.dataset.sk; SFX.click(); save(); openComp(); });
  if ($('[data-rent]')) $('[data-rent]').onclick = () => { buyPremium('autokasir'); openComp(); };
  bindClose();
}

// ---- SPG & petugas kebersihan ----
const cleanerBot = { x: 860, y: 540, target: null, t: 0, moving: false, phase: 0 };
function spgPos(sp) {
  const r = spgRole(sp.role);
  if (sp.role === 'cleaner') return cleanerBot;
  if (!r.cat) return { x: 120, y: 528 };
  const ix = [...Array(S.shelves).keys()].find(k => shelfCat(k) === r.cat); if (ix == null) return null;
  const sr = shelfRect(ix); return { x: sr.x + sr.w - 4, y: AISLE[sr.row] + 18 };
}
function updateCleaner(dt) {
  if (!hasSpg('cleaner')) return; const b = cleanerBot;
  if (!b.target && day.dirt.length) b.target = day.dirt.reduce((a, d) => Math.hypot(d.x - b.x, d.y - b.y) < Math.hypot(a.x - b.x, a.y - b.y) ? d : a);
  const tg = b.target || { x: 860, y: 540 }, dx = tg.x - b.x, dy = tg.y - b.y, dd = Math.hypot(dx, dy);
  if (dd > 3) { b.moving = true; b.phase += dt * 10; const sp = 85 * dt; b.x += dx / dd * Math.min(sp, dd); b.y += dy / dd * Math.min(sp, dd); b.t = 0; }
  else { b.moving = false; if (b.target) { b.t += dt; if (b.t > 1.2) { day.dirt = day.dirt.filter(d => d !== b.target); b.target = null; S.clean = Math.min(100, S.clean + 10); float(b.x, b.y - 80, '✨', '#0277bd'); } } }
}
function openSPG(tab = 'apoteker') {
  if (tab === 'auto') return openAuto();
  if (tab !== 'spg') return openComp();
  const slots = D.spgSlots(S.level), used = S.spg.filter(s => !spgRole(s.role).staff).length, nextLv = [3, 6, 10, 15].find(l => l > S.level);
  const pays = {};
  const cards = D.spgRoles.map(r => {
    const hired = S.spg.find(s => s.role === r.id), catOk = !r.cat || unlockedCats().includes(r.cat), slotOk = r.staff ? S.level >= 2 : used < slots;
    pays['h_' + r.id] = { cost: r.hire, ok: () => { const used = new Set(S.spg.map(s => s.name)); S.spg.push({ role: r.id, name: uniqueName(baseId(HQ().cur), '') || 'Rina', since: S.day }); float(640, 330, `👋 ${r.name} siap bekerja!`, '#0b7a5a'); }, after: () => openSPG('spg') };
    const status = hired ? `<span class="price">✅ ${esc(hired.name)} bekerja sejak hari ${hired.since}</span><button class="btn red small" data-fire="${r.id}">Berhentikan</button>`
      : !catOk ? `<span class="muted">🔒 Butuh rak ${catById[r.cat].name}</span>` : !slotOk ? `<span class="muted">🔒 ${r.staff ? 'Buka di Level 2' : nextLv ? 'Slot penuh — slot baru di Level ' + nextLv : 'Slot penuh'}</span>` : payBtns('h_' + r.id, r.hire);
    return `<div class="card row"><span class="swatch" style="background:${r.uniform}">${r.staff ? '🧹' : '👩‍💼'}</span><div style="flex:1"><b>${r.name}</b> <span class="muted">· rekrut ${rp(r.hire)} · gaji ${rp(r.salary)}/hari</span><br><span class="muted">${r.desc}</span><div class="row" style="margin-top:6px">${status}</div></div></div>`;
  }).join('');
  modal(`<h2>👥 Tim</h2>${teamTabs('spg')}<div class="row"><span class="pill dark" style="margin-left:0">Slot SPG ${used}/${slots}${nextLv ? ` · slot berikutnya di Lv ${nextLv}` : ''}</span><span class="pill dark">💰 ${rp(S.cash)} · 💎 ${S.diamonds}</span></div>
    <p class="muted">SPG berdiri di lorong rak kategorinya, menarik pembeli & menambah item belanja. Gaji dipotong dari kas tiap tutup toko. Lihat <b>ROI</b> tiap SPG di laporan harian.</p>
    <div class="grid">${cards}</div>
    <h3>⭐ SPG Premium <span class="ptag">💎 EKSKLUSIF</span></h3><div class="grid">${D.premiumSpg.map(r => { const own = S.premiumSpg.includes(r.id); pays['ps_' + r.id] = { dia: r.dia, ok: () => { S.premiumSpg.push(r.id); float(640, 330, `🌟 ${r.name} bergabung!`, '#7b1fa2'); }, after: () => openSPG('spg') };
      return `<div class="card row prem"><span class="swatch" style="background:${r.uniform}">🌟</span><div style="flex:1"><b>${r.name}</b><br><span class="muted">${r.desc}</span><div class="row" style="margin-top:6px">${own ? '<span class="price">✅ Bekerja di tokomu</span>' : diaBtn('ps_' + r.id, r.dia)}</div></div></div>`; }).join('')}</div>
    ${diaNote()}<div class="row end">${closeBtn()}</div>`, true);
  bindPay(pays); $$('[data-tt]').forEach(b => b.onclick = () => openSPG(b.dataset.tt));
  $$('[data-fire]').forEach(b => b.onclick = () => { if (confirm('Berhentikan ' + spgRole(b.dataset.fire).name + '?')) { S.spg = S.spg.filter(s => s.role !== b.dataset.fire); save(); openSPG('spg'); } });
  bindClose();
}

// ---- kebersihan lantai ----
function dirty(n) { S.clean = Math.max(0, S.clean - n * (wetDay() ? 1.6 : 1)); updateDirt(); }
function updateDirt() {
  const target = Math.min(8, Math.floor((100 - S.clean) / 10));
  const bands = [[305, 335, 120, 860], [488, 515, 120, 860], [588, 640, 300, 850]];
  while (day.dirt.length < target) { const b = pick(bands); day.dirt.push({ x: rnd(b[2], b[3]), y: rnd(b[0], b[1]), r: rnd(9, 15), rot: rnd(0, 3) }); }
}
function drawDirt() {
  for (const d of day.dirt) { ctx.fillStyle = 'rgba(121,85,72,.32)'; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r * 1.4, d.r * 0.55, d.rot * 0.2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(d.x + d.r, d.y + 2, d.r * 0.45, d.r * 0.25, 0, 0, 7); ctx.fill(); }
  if (day.dirt.length >= 3 && !paused) { const d = day.dirt[0]; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 300); txt(ctx, '🧹 ketuk', d.x, d.y - 16, 11, '#6d4c41'); ctx.globalAlpha = 1; }
}
function tapFloor(p) {
  const d = day.dirt.find(d => Math.hypot(d.x - p.x, (d.y - p.y) * 1.6) < d.r * 1.4 + 16); if (!d) return false;
  day.dirt = day.dirt.filter(x => x !== d); if (cleanerBot.target === d) cleanerBot.target = null;
  S.clean = Math.min(100, S.clean + 10); addXP(1); SFX.pop(); float(d.x, d.y - 20, '✨ Bersih!', '#0277bd'); return true;
}

// ---- catatan suhu & inspeksi ----
function openTemp() {
  const done = S.tempDay === S.day;
  modal(`<h2>🌡️ Catatan Suhu Penyimpanan</h2><div class="card">Ruang penyimpanan obat: <b>25°C</b> ✅ (sejuk, terhindar matahari langsung)<br>Kulkas obat: <b>5°C</b> ✅ (2–8°C, bukan freezer)</div>
    <p class="muted">Suhu yang salah bisa merusak mutu obat. Catat setiap hari — inspeksi akan memeriksa catatan ini.</p>
    <div class="row end">${done ? '<span class="price">✅ Sudah dicatat hari ini</span>' : '<button class="btn" id="log">✍️ Catat suhu hari ini (+5 XP)</button>'}${closeBtn()}</div>`);
  if ($('#log')) $('#log').onclick = () => { S.tempDay = S.day; addXP(5); SFX.ok(); closeModal(); };
  bindClose();
}
function runInspectionJudge() {
  day.inspDone = true;
  const expN = D.products.reduce((a, p) => a + expiredQty(p.id), 0);
  const checks = [
    { ok: expN === 0, name: 'Tidak ada produk kedaluwarsa di rak', tip: `${expN} unit kedaluwarsa ditemukan. Buang via 📦 Stok (prinsip FEFO).` },
    { ok: S.clean >= 60, name: 'Kebersihan area penjualan', tip: `Kebersihan ${Math.round(S.clean)}%. Ketuk noda lantai atau rekrut Petugas Kebersihan.` },
    { ok: S.tempDay === S.day, name: 'Catatan suhu penyimpanan hari ini', tip: 'Belum mencatat suhu. Ketuk termometer di dinding setiap hari.' }
  ];
  const fails = checks.filter(c => !c.ok).length;
  let line;
  if (!fails) { S.cash += 300000; changeRep(5); addXP(30); S.stats.inspPass++; line = '🏅 LULUS tanpa temuan! +Rp300.000 · Reputasi +5 · +30 XP'; SFX.level(); }
  else { const fine = 100000 * fails; S.cash -= fine; changeRep(-3 * fails); line = `⚠️ ${fails} temuan · denda ${rp(fine)} · Reputasi -${3 * fails}`; SFX.err(); }
  checkAch();
  modal(`<h2>📋 Inspeksi Pengawas Sarana (simulasi)</h2><p class="muted">Petugas pengawas datang tanpa pemberitahuan untuk memeriksa apotek.</p>
    ${checks.map(c => `<div class="card row"><b style="font-size:24px">${c.ok ? '✅' : '❌'}</b><div style="flex:1"><b>${c.name}</b>${c.ok ? '' : `<br><span class="muted">${c.tip}</span>`}</div></div>`).join('')}
    <p><b>${line}</b></p><div class="disc">Simulasi edukasi; bukan prosedur resmi.</div><div class="row end"><button class="btn" id="x">Lanjut</button></div>`);
  bindClose();
}

// ---- ulasan pelanggan ----
const AV_COL = ['#e57373', '#64b5f6', '#81c784', '#ba68c8', '#ffb74d', '#4db6ac', '#f06292', '#9575cd', '#a1887f', '#4dd0e1'];
const avCol = n => AV_COL[[...n].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AV_COL.length];
function reviewHtml(r) {
  return `<div class="rv"><div class="av" style="background:${avCol(r.name)}">${esc(r.name.replace(/^(Bu|Pak|Mas|Kak|Mbak|Tn\.|Ny\.)\s+/, '')[0] || '?')}</div><div style="flex:1">
    <div><b>${esc(r.name)}</b> <span class="muted">· Pelanggan</span></div>
    <div><span class="stars">${starsTxt(r.stars)}</span> <span class="muted">${fmtDate(r.ts)} · hari ke-${r.day}${r.updated ? ' · diperbarui' : ''}</span></div>
    <div class="rvtext">${esc(r.text)}</div>
    ${r.reply ? `<div class="rv-reply"><b>Balasan dari pemilik</b><br>${esc(r.reply.text)}</div>` : `<div class="row" style="gap:6px;margin-top:4px">${D.replyTemplates.map(t => `<button class="btn sec tiny" data-rp="${r.id}" data-tp="${t.id}">${{ thanks: '🙏 Terima kasih', sorry: '🙇 Maaf & perbaikan', invite: '🎟️ Undang kembali' }[t.id]}</button>`).join('')}</div>`}
  </div></div>`;
}
function openReviews(filter = 'all') {
  const avg = avgRating(), n = S.ratings.length, cnt = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }; S.ratings.forEach(x => cnt[x]++);
  const list = S.reviews.filter(r => filter === 'neg' ? r.stars <= 3 : filter === 'open' ? !r.reply : true);
  modal(`<div class="rv-head"><span class="pin">📍</span><div><h2 style="margin:0">Ulasan Pelanggan</h2><div class="muted">${esc(S.apotekName || 'Apotek Sehat Mart')} · Apotek & toko kesehatan</div></div></div>
    <div class="rv-sum"><div class="rv-big">${avg.toFixed(1).replace('.', ',')}</div><div><span class="stars big">${starsTxt(avg)}</span><div class="muted">${S.reviewCount} ulasan · rata-rata ${n} rating terakhir</div><div class="muted">Pengaruh ke jumlah pengunjung: <b>${trafficMult() >= 1 ? '+' : ''}${Math.round((trafficMult() - 1) * 100)}%</b></div></div>
      <div class="rv-hist">${[5, 4, 3, 2, 1].map(k => `<div class="hrow"><span>${k}</span><div class="hbar"><div style="width:${n ? cnt[k] / n * 100 : 0}%"></div></div></div>`).join('')}</div></div>
    <div class="tabs">${[['all', 'Semua'], ['neg', 'Kritik (≤3★)'], ['open', 'Belum dibalas']].map(([k, l]) => `<button class="btn small ${filter === k ? '' : 'sec'}" data-f="${k}">${l}</button>`).join('')}</div>
    <div class="rv-list">${list.map(reviewHtml).join('') || '<p class="muted">Belum ada ulasan di sini.</p>'}</div>
    <div class="row end">${closeBtn()}</div>`, true);
  $$('[data-f]').forEach(b => b.onclick = () => openReviews(b.dataset.f));
  $$('[data-rp]').forEach(b => b.onclick = () => {
    const r = S.reviews.find(x => x.id === b.dataset.rp), t = D.replyTemplates.find(x => x.id === b.dataset.tp); if (!r || r.reply) return;
    r.reply = { text: t.text, ts: Date.now() };
    if (t.fit(r.stars)) {
      changeRep(1); addXP(2); SFX.ok();
      if (r.stars <= 3 && Math.random() < 0.45) { r.stars++; r.updated = true; S.ratings.push(r.stars); if (S.ratings.length > 40) S.ratings.shift(); float(640, 300, `💬 Pelanggan memperbarui ulasan jadi ${r.stars}★`, '#0b7a5a'); }
      else if (Math.random() < 0.4) { S.ratings.push(Math.min(5, r.stars + 1)); if (S.ratings.length > 40) S.ratings.shift(); }
    } else { changeRep(-1); SFX.err(); float(640, 300, 'Balasan kurang pas dengan ulasannya 😕', '#d84343'); }
    save(); openReviews(filter);
  });
  bindClose();
}

// ---- prestasi, cabang 2, kuis, login harian ----
function checkAch() {
  for (const a of D.achievements) if (!S.ach[a.id] && a.test(S, avgRating())) { S.ach[a.id] = S.day; diaAdd510(a.dia, 'ach:' + a.id); S.cash += a.cash55 || 0; if (floats) float(640, 270, `🏅 Prestasi: ${a.name}! ${a.cash55 ? '+' + rpShort(a.cash55) : '+' + a.dia + ' 💎'}`, '#6a1b9a'); SFX.level(); }
}
function openAchievements() {
  modal(`<h2>🏅 Prestasi</h2><div class="grid3">${D.achievements.map(a => `<div class="card ach ${S.ach[a.id] ? 'got' : ''}"><span class="aicon">${a.icon}</span><div><b>${a.name}</b><br><span class="muted">${a.desc} · ${a.cash55 ? '+' + rpShort(a.cash55) : '+' + a.dia + ' 💎'}</span></div></div>`).join('')}</div>
    <h3>🏛️ Kantor Pusat & Cabang</h3><div class="card">Cabang dibuka: <b>${branchesOpen().length}</b> · Kekayaan bersih: <b>${rp(netWorth().total)}</b> · ${prestigeTitle()}<br><button class="btn small" id="gohq">Buka Kantor Pusat</button></div>
    <div class="row end"><button class="btn sec" id="bk">Kembali</button>${closeBtn()}</div>`, true);
  $('#bk').onclick = openMenu; $('#gohq').onclick = () => openHQ(); bindClose();
}
function openQuiz() {
  if (S.quizDay === S.day) return openMissions();
  const q = D.quiz[(S.day * 7 + (S.stats.quizOk || 0)) % D.quiz.length], order = shuffle([0, 1, 2]);
  modal(`<h2>🎓 Kuis Farmasi Harian</h2><p><b>${q.q}</b></p>${order.map(i => `<button class="opt" data-qa="${i}">${q.a[i]}</button>`).join('')}<div class="disc">Edukasi umum, bukan acuan medis.</div>`);
  $$('[data-qa]').forEach(b => b.onclick = () => {
    const ok = +b.dataset.qa === q.c; S.quizDay = S.day;
    if (ok) { S.cash += 50000; addXP(10); S.stats.quizOk++; SFX.ok(); } else SFX.err();
    checkAch(); save();
    modal(`<h2>${ok ? '✅ Benar! +Rp50.000 · +10 XP' : '❌ Kurang tepat'}</h2><div class="card">Jawaban: <b>${q.a[q.c]}</b><br>${q.e}</div><div class="row end"><button class="btn" id="x">Lanjut</button></div>`); bindClose();
  });
}
function loginReward(next) {
  const today = wibDate(); if (S.login.last === today) return next();
  const streak = S.login.last === prevDate(today) ? S.login.streak % 7 + 1 : 1, r = D.loginRewards[streak - 1];
  modal(`<h2>📅 Hadiah Login Harian</h2><p>Buka apotek tiap hari berturut-turut — hadiah pasti, tanpa undian. <span class="muted">(💎 gratis dibatasi ${D.freeDiaDailyCap}/hari)</span></p><div class="streak">${D.loginRewards.map((x, i) => `<div class="sday ${i + 1 < streak ? 'past' : i + 1 === streak ? 'now' : ''}"><b>Hari ${i + 1}</b><span>${x.cash ? rpShort(x.cash) : ''}${x.cash && x.diamonds ? '<br>' : ''}${x.diamonds ? x.diamonds + ' 💎' : ''}</span></div>`).join('')}</div>
    <div class="row end"><button class="btn gold" id="claim">Ambil hadiah hari ke-${streak}</button></div>`);
  $('#claim').onclick = () => { S.login = { last: today, streak, best: Math.max(S.login.best, streak) }; S.cash += r.cash || 0; freeDia(r.diamonds || 0); SFX.level(); checkAch(); save(); closeModal(); next(); };
}

// ---- merchandise (gambar) ----
function drawMerch(g, m) {
  const x = m.x, b = 575;
  if (m.id === 'standee') { g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(x, b, 26, 6, 0, 0, 7); g.fill(); rr(g, x - 3, b - 30, 6, 30, 2, '#90a4ae'); rr(g, x - 26, b - 96, 52, 70, 6, '#e53935'); rr(g, x - 22, b - 92, 44, 18, 4, '#fff'); txt(g, 'PROMO', x, b - 83, 10, '#e53935'); A.product(g, 'bottle', '#ffb300', x - 8, b - 34, 26); A.product(g, 'box', '#43a047', x + 10, b - 34, 22); txt(g, 'HEMAT!', x, b - 66, 8, '#fff'); }
  else if (m.id === 'endcap') { box3d(g, x - 45, b - 26, b, 90, 62, '#eceff1', '#fafafa', '#b0bec5'); rr(g, x - 45, b - 62, 90, 12, [3, 3, 0, 0], '#ef6c00'); txt(g, 'PILIHAN SEHAT', x, b - 56, 7.5, '#fff'); for (let t = 0; t < 2; t++) for (let k = 0; k < 6; k++) A.product(g, ['box', 'bottle', 'jar'][k % 3], ['#ef6c00', '#43a047', '#1e88e5', '#8d6e63', '#d81b60', '#00897b'][k], x - 37 + k * 15, b - 26 - t * 20 + 22 - 22, 15); }
  else if (m.id === 'booth') { box3d(g, x - 50, b - 22, b, 100, 34, '#ef6c00', '#ffcc80', '#e65100'); rr(g, x - 54, b - 110, 6, 80, 2, '#bf360c'); rr(g, x + 48, b - 110, 6, 80, 2, '#bf360c'); rr(g, x - 58, b - 116, 116, 24, 8, '#ffb300'); txt(g, '🍊 BOOTH VITAMIN', x, b - 104, 10, '#3e2723'); for (let k = 0; k < 5; k++) A.product(g, 'bottle', ['#ff9800', '#fdd835', '#ef6c00', '#ffa726', '#f57c00'][k], x - 36 + k * 18, b - 56, 20); txt(g, 'GRATIS KONSULTASI', x, b - 16, 8, '#fff'); }
  else if (m.id === 'kids') { poly(g, [[x - 56, b], [x + 50, b], [x + 62, b - 30], [x - 44, b - 30]], '#81d4fa'); for (let k = 0; k < 4; k++) poly(g, [[x - 56 + k * 26.5, b], [x - 30 + k * 26.5, b], [x - 18 + k * 26.5 + 0, b - 30], [x - 44 + k * 26.5, b - 30]], k % 2 ? '#ffcc80' : '#a5d6a7'); rr(g, x - 30, b - 34, 14, 14, 2, '#e53935'); rr(g, x - 14, b - 34, 14, 14, 2, '#1e88e5'); rr(g, x - 22, b - 48, 14, 14, 2, '#fdd835'); g.fillStyle = '#8d6e63'; g.beginPath(); g.arc(x + 24, b - 30, 10, 0, 7); g.fill(); g.beginPath(); g.arc(x + 17, b - 39, 4, 0, 7); g.arc(x + 31, b - 39, 4, 0, 7); g.fill(); rr(g, x - 40, b - 82, 80, 18, 8, '#ab47bc'); txt(g, 'POJOK ANAK', x, b - 73, 9, '#fff'); }
  else if (m.id === 'tensi') { box3d(g, x - 34, b - 20, b, 68, 30, '#ffffff', '#eceff1', '#b0bec5'); A.product(g, 'device', '#1e88e5', x - 10, b - 30, 22); rr(g, x + 36, b - 30, 20, 30, 4, '#90a4ae'); rr(g, x + 34, b - 48, 24, 20, 4, '#78909c'); rr(g, x - 46, b - 92, 92, 20, 8, '#1565c0'); txt(g, '🩺 CEK TENSI GRATIS', x, b - 82, 8.5, '#fff'); }
  else if (m.id === 'chiller') { const cx = 935, cb = 478; box3d(g, cx, cb - 22, cb, 48, 78, '#cfd8dc', '#eceff1', '#90a4ae'); rr(g, cx + 4, cb - 72, 40, 66, 3, '#0d2b3e'); for (let t = 0; t < 3; t++) { g.fillStyle = '#b0bec5'; g.fillRect(cx + 5, cb - 50 + t * 20, 38, 2); for (let k = 0; k < 4; k++) A.product(g, 'pet', ['#29b6f6', '#66bb6a', '#ffca28', '#ef5350'][k], cx + 10 + k * 9.5, cb - 51 + t * 20, 15); } g.fillStyle = 'rgba(129,212,250,.3)'; g.fillRect(cx + 4, cb - 72, 40, 66); txt(g, '❄ DINGIN', cx + 24, cb - 75, 7, '#0277bd'); }
}

// ---- AKUN, SIMPAN AWAN & PERINGKAT ----
let BK = null, pendingNext = null, authEmail = '', walletDoc = null, bkPending = false;
const AUTH_ERR = { 'auth/invalid-email': 'Format email tidak valid.', 'auth/email-already-in-use': 'Email sudah terdaftar — silakan Masuk.', 'auth/weak-password': 'Password minimal 6 karakter.', 'auth/invalid-credential': 'Email atau password salah.', 'auth/wrong-password': 'Email atau password salah.', 'auth/user-not-found': 'Akun tidak ditemukan.', 'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.', 'auth/network-request-failed': 'Tidak ada koneksi internet.', 'auth/missing-password': 'Isi password.', 'auth/operation-not-allowed': 'Login email belum diaktifkan di server.', 'local/unavailable': 'Server akun belum tersedia. Main sebagai tamu dulu.' };
const authErr = e => AUTH_ERR[e && e.code] || ('Gagal: ' + ((e && (e.code || e.message)) || 'coba lagi'));
function loading(msg) { modal(`<div class="center" style="padding:40px"><div class="spinner"></div><h2>${msg}</h2></div>`); }
function validateName(raw, min = 3) {
  const n = String(raw || '').replace(/\s+/g, ' ').trim();
  if (n.length < min) return { err: `Minimal ${min} karakter.` };
  if (n.length > 24) return { err: 'Maksimal 24 karakter.' };
  if (!/^[\p{L}\p{N} .,'&-]+$/u.test(n)) return { err: "Hanya huruf, angka, spasi dan . , ' & -" };
  if (!/\p{L}/u.test(n)) return { err: 'Harus mengandung huruf.' };
  const norm = n.toLowerCase().replace(/[4@]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[5$]/g, 's').replace(/7/g, 't');
  const tokens = norm.split(/[^a-z]+/).filter(Boolean), joined = tokens.join('');
  if (D.badWords.some(w => w.length <= 4 ? tokens.includes(w) : joined.includes(w))) return { err: 'Nama mengandung kata yang tidak pantas.' };
  return { ok: n };
}
function authScreen(tab = 'masuk', msg = '') {
  const local = !BK || BK.mode === 'local';
  modal(`<div class="auth"><div class="aleft"><div class="logo">✚</div><h1>Apotek Sehat Mart</h1><p>Simulator apotek supermarket: layani resep & swamedikasi, tawarkan produk pendamping, rekrut SPG, renovasi, dan kejar <b>peringkat omset bulanan</b> melawan semua pemain!</p>
      <ul><li>☁️ Progres tersimpan di akun — main di HP mana pun</li><li>🏆 Juara 1/2/3 tiap bulan: bonus omset 30/20/15% + 50/30/20 💎</li><li>🚫 Tanpa iklan</li></ul><div class="disc">Game ini hiburan/edukasi, bukan acuan medis.</div><p class="muted">Versi ${GAME_VERSION}${BK && BK.mode === 'mock' ? ' · MOCK (uji lokal)' : ''}</p></div>
    <div class="aright">${local ? (bkPending && !BK ? `<div class="demo">⏳ Menghubungkan server akun… Sambil menunggu, kamu bisa langsung <b>main sebagai tamu</b>.</div>` : `<div class="demo">📴 ${BK && BK.reason === 'offline' ? 'Sedang offline' : 'Server akun belum tersedia'} — kamu tetap bisa <b>main sebagai tamu</b>; progres disimpan di perangkat ini.</div>`) : ''}
      <div class="tabs"><button class="btn small ${tab === 'masuk' ? '' : 'sec'}" data-at="masuk">🔐 Masuk</button><button class="btn small ${tab === 'daftar' ? '' : 'sec'}" data-at="daftar">📝 Daftar akun baru</button></div>
      <label class="lbl">Email<input class="inp" id="em" type="email" autocomplete="email" inputmode="email" placeholder="nama@email.com" value="${esc(authEmail)}"></label>
      <label class="lbl">Password<input class="inp" id="pw" type="password" autocomplete="${tab === 'daftar' ? 'new-password' : 'current-password'}" placeholder="minimal 6 karakter"></label>
      ${tab === 'daftar' ? '<label class="lbl">Ulangi password<input class="inp" id="pw2" type="password" autocomplete="new-password"></label>' : ''}
      <div id="amsg" class="amsg">${esc(msg)}</div>
      <button class="btn" id="go" ${local ? 'disabled' : ''}>${tab === 'daftar' ? '📝 Daftar & buat apotek' : '🔐 Masuk'}</button>
      ${tab === 'masuk' ? `<button class="link" id="forgot" ${local ? 'disabled' : ''}>Lupa password?</button>` : ''}
      <div class="or"><span>atau</span></div>
      <button class="btn sec" id="guest">👤 Main sebagai tamu</button>
      <div class="muted" style="font-size:13px">Progres tamu hanya di browser ini & bisa hilang bila data browser dihapus. Nanti bisa daftar email dari Menu — progres tamu ikut dipindahkan.</div></div></div>`, true);
  const say = (t, bad = true) => { const m = $('#amsg'); m.textContent = t; m.className = 'amsg ' + (bad ? 'bad' : 'good'); };
  $$('[data-at]').forEach(b => b.onclick = () => { authEmail = $('#em').value; authScreen(b.dataset.at); });
  const go = async () => {
    const email = $('#em').value.trim(), pw = $('#pw').value; authEmail = email;
    if (!/^\S+@\S+\.\S+$/.test(email)) return say('Isi email yang valid.');
    if (pw.length < 6) return say('Password minimal 6 karakter.');
    if (tab === 'daftar' && pw !== $('#pw2').value) return say('Ulangi password tidak sama.');
    $('#go').disabled = true; say('⏳ Memproses…', false);
    try { const u = tab === 'daftar' ? await BK.signUp(email, pw) : await BK.signIn(email, pw); startUser(u); }
    catch (e) { say(authErr(e)); $('#go').disabled = false; }
  };
  $('#go').onclick = go;
  $$('.inp').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') go(); });
  if ($('#forgot')) $('#forgot').onclick = async () => {
    const email = $('#em').value.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) return say('Isi email dulu, lalu ketuk Lupa password.');
    try { await BK.resetPassword(email); say('📧 Jika email terdaftar, link reset password sudah dikirim. Cek juga folder spam.', false); } catch (e) { say(authErr(e)); }
  };
  $('#guest').onclick = () => {
    modal(`<h2>👤 Main sebagai tamu?</h2><div class="demo">Progres tamu hanya disimpan di browser perangkat ini dan bisa <b>hilang</b> bila data browser dihapus, ganti HP, atau mode penyamaran. Tamu tidak ikut peringkat bulanan.</div>
      <p>Kamu bisa daftar email kapan saja dari <b>☰ Menu</b>; progres tamu akan dipindahkan ke akunmu.</p>
      <div class="row end"><button class="btn sec" id="back">Kembali</button><button class="btn" id="ok">Lanjut sebagai tamu</button></div>`);
    $('#back').onclick = () => authScreen(tab); $('#ok').onclick = startGuest;
  };
}
function nameScreen(st, cb) {
  modal(`<h2>🏪 Beri nama apotekmu</h2><p>Bebas sesuai keinginanmu! Nama tampil di papan toko & papan peringkat semua pemain.</p>
    <label class="lbl">Nama apotek (3–24 karakter)<input class="inp" id="an" maxlength="24" value="${esc(st.apotekName)}" placeholder="mis. Apotek Sumber Sehat"></label>
    <label class="lbl">Nama pemilik / apoteker (opsional)<input class="inp" id="pn" maxlength="24" value="${esc(st.playerName)}" placeholder="Apoteker"></label>
    <div class="signprev" id="prev"></div><div id="amsg" class="amsg"></div>
    <div class="row end"><button class="btn" id="ok">Buka Apotek ▶</button></div>`);
  const upd = () => { const v = $('#an').value.replace(/\s+/g, ' ').trim(); $('#prev').textContent = '✚ ' + (v || 'Nama Apotekmu').toUpperCase(); };
  $('#an').oninput = upd; upd();
  $('#ok').onclick = () => {
    const a = validateName($('#an').value), pnRaw = $('#pn').value.trim(), b = pnRaw ? validateName(pnRaw, 2) : { ok: 'Apoteker' };
    if (a.err) { $('#amsg').textContent = 'Nama apotek: ' + a.err; $('#amsg').className = 'amsg bad'; return; }
    if (b.err) { $('#amsg').textContent = 'Nama pemilik: ' + b.err; $('#amsg').className = 'amsg bad'; return; }
    st.apotekName = a.ok; st.playerName = b.ok; SFX.ok(); cb(st);
  };
}
function importable() {
  const g = readKey(KEY_GUEST); if (g) return { state: g, keys: [KEY_GUEST], label: 'progres tamu' };
  const l = readLegacy(); return l ? { state: l.state, keys: [l.key], label: 'progres versi lama' } : null;
}
function startGuest() {
  session = { kind: 'guest', key: KEY_GUEST }; localStorage.setItem('asm_guest', '1');
  let st = readKey(KEY_GUEST);
  if (!st) { const l = readLegacy(); if (l) { st = l.state; localStorage.removeItem(l.key); } }
  if (!st || !st.apotekName) return nameScreen(st || defaultState(), begin);
  begin(st);
}
async function startUser(u) {
  loading('☁️ Memuat progres akun…');
  let cloud = null, failed = false;
  const cache = readKey(KEY_USER(u.uid)); let st = null;
  // v5.14.1: ada simpanan akun ini di HP → tunggu server maks 2,5 dtk, sisanya dilanjutkan di latar (cloudHold mencegah menimpa progres server)
  const lp = Promise.race([BK.loadPlayer(u.uid), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 12000))]);
  const FAST = {};
  try { cloud = await (cache && cache.apotekName ? Promise.race([lp, new Promise(r => setTimeout(() => r(FAST), 2500))]) : lp); } catch (e) { failed = true; console.warn('loadPlayer gagal', e && (e.code || e.message)); }
  if (cloud === FAST) { cloud = null; cloudHold = true; lateCloud(u, lp, cache); }
  if (cloud && cloud.stateJson) { try { const raw = JSON.parse(cloud.stateJson), old = !['5.4', '5.5', '5.6', '5.7'].includes(raw.sv); st = sanitize(Object.assign(defaultState(), raw)); if (old) st.notice = noticeFor(raw.sv); } catch (e) {} }
  if (cache && (!st || (cache.savedAt || 0) > (st.savedAt || 0))) st = cache;
  if (st && cloud && cloud.devGrant1M) st.devGrant1M = true; // jangan pernah beri hadiah DEV dua kali
  walletDoc = cloud;
  if (!st && failed) {
    modal(`<h2>⚠️ Gagal memuat progres</h2><p>Tidak bisa menghubungi server (offline?). Agar progres akunmu tidak tertimpa, coba lagi saat online.</p><div class="row end"><button class="btn sec" id="out">Keluar</button><button class="btn" id="again">Coba lagi</button></div>`);
    $('#again').onclick = () => startUser(u); $('#out').onclick = logout; return;
  }
  session = { kind: 'user', uid: u.uid, email: u.email, key: KEY_USER(u.uid) }; localStorage.removeItem('asm_guest');
  if (st) return st.apotekName ? begin(st) : nameScreen(st, begin);
  const imp = importable();
  if (!imp) return nameScreen(defaultState(), begin);
  modal(`<h2>📦 Pindahkan progres ke akun?</h2><p>Ditemukan <b>${imp.label}</b> di perangkat ini:</p>
    <div class="card">🏪 ${esc(imp.state.apotekName || '(belum bernama)')} · Lv ${imp.state.level} · Hari ${imp.state.day} · Kas ${rp(imp.state.cash)} · 💎 ${imp.state.diamonds}</div>
    <p class="muted">Jika dipindahkan, progres ini menjadi milik akun <b>${esc(u.email)}</b> dan dihapus dari mode tamu.</p>
    <div class="row end"><button class="btn sec" id="fresh">Mulai baru</button><button class="btn" id="imp">📦 Pindahkan</button></div>`);
  $('#imp').onclick = () => { imp.keys.forEach(k => localStorage.removeItem(k)); imp.state.notice = imp.state.notice || null; nameScreen(imp.state, begin); };
  $('#fresh').onclick = () => nameScreen(defaultState(), begin);
}
let cloudHold = false; // v5.14.1: true selama data server belum dicek (mulai cepat dari simpanan HP)
function lateCloud(u, lp, cache) {
  lp.then(cloud => {
    if (!session || session.uid !== u.uid) return;
    let raw = null; if (cloud && cloud.stateJson) { try { raw = JSON.parse(cloud.stateJson); } catch (e) {} }
    if (cloud && cloud.devGrant1M && S) S.devGrant1M = true;
    const cs = raw ? (+cloud.clientSavedAt || +raw.savedAt || 0) : 0;
    if (raw && cs > (cache.savedAt || 0)) { // perangkat lain menyimpan lebih baru → tawarkan, jangan ditimpa diam-diam
      modal('<h2>☁️ Progres di server lebih baru</h2><p>Akun ini terakhir dimainkan di perangkat lain (Lv ' + (+raw.level || '?') + ', Hari ' + (+raw.day || '?') + '). Pakai progres server?</p><div class="row end"><button class="btn sec" id="keepl">Pakai yang di HP ini</button><button class="btn" id="usec">☁️ Pakai progres server</button></div>');
      $('#usec').onclick = () => { try { const old = !['5.4', '5.5', '5.6', '5.7'].includes(raw.sv); const st = sanitize(Object.assign(defaultState(), raw)); if (old) st.notice = noticeFor(raw.sv); localStorage.setItem(KEY_USER(u.uid), JSON.stringify(Object.assign(st, { savedAt: Date.now() }))); } catch (e) {} session = null; location.reload(); };
      $('#keepl').onclick = () => { closeModal(); cloudHold = false; cloudSave(true); };
      return;
    }
    cloudHold = false; cloudSave(true);
  }, () => { if (session && session.uid === u.uid) { cloudHold = false; cloudSave(true); } });
}
function begin(st) {
  S = sanitize(st); rollMonth(); staticKey = ''; spriteCache.clear(); const offR = hqCatchUp(); S.hq.lastTs = Date.now(); coinCatchUp(); coinStartTimer(); newDay(); save();
  if (session.kind === 'user') { cloudSave(true); submitLB(); }
  closeModal();
  if (session.kind === 'user' && walletDoc) { applyWallet(walletDoc); walletDoc = null; }
  const steps = [n => (!S.tutorialDone || S.notice) ? tutorial(n) : n(), rewardCheck, loginReward, n => offR ? offlineModal(offR, n) : n(), vipDaily, whatsNew55, whatsNew56, whatsNew57, installReminder, n => { if (!S.tour53) { S.tour53 = true; save(); setTimeout(() => startTour(0), 600); } n(); }, n => { if (session.kind === 'user') registerCode().then(refreshInbox).then(() => pollSocial(true)).then(() => { hudCache = ''; }); n(); }, n => { if (!devCheck()) n(); else pendingNext = n; }];
  const go = () => { const f = steps.shift(); if (f) f(go); }; go();
  setTimeout(tuOnBegin58, 2500);
}
async function logout() {
  if (session && session.kind === 'user') { save(); loading('☁️ Menyimpan…'); await Promise.race([cloudSave(true), new Promise(r => setTimeout(r, 5000))]); }
  try { if (BK) await BK.signOut(); } catch (e) {}
  session = null; localStorage.removeItem('asm_guest'); location.reload();
}
async function cloudSave(force) {
  if (!session || session.kind !== 'user' || !BK) return false;
  if (cloudHold) { cloudDirty = true; return false; }
  if (!cloudDirty && !force) return true;
  cloudDirty = false; lastCloud = performance.now();
  try {
    // masuk antrean tulis (WAL) di backend.js — dikirim dgn retry & failover; paling sering tiap 20 dtk kecuali force
    let sj = JSON.stringify(S); if (sj.length > 360000) { compactStocks(); sj = JSON.stringify(S); } if (sj.length > 398000) { console.warn('simpanan terlalu besar', sj.length); float(640, 300, '⚠️ Simpanan cloud terlalu besar — kurangi jumlah cabang', '#d84343'); }
    await BK.savePlayer(session.uid, { stateJson: sj, apotekName: S.apotekName, name: S.playerName || 'Apoteker', level: S.level, clientSavedAt: S.savedAt, version: GAME_VERSION, claimed: S.claimed, devGrant1M: !!S.devGrant1M && devVerified() }, !!force);
    syncState = 'ok'; return true;
  } catch (e) { cloudDirty = true; syncState = 'err'; console.warn('Sinkron gagal', e && (e.code || e.message)); return false; }
}
const lbEntry = () => ({ name: S.playerName || 'Apoteker', apotekName: S.apotekName, omset: Math.min(3000000000, Math.round(S.monthOmset)), level: S.level, frameId: S.frameId || '', logoId: S.logoId || '', dev: !!(S.devGrant1M && devVerified()) });
async function submitLB() { // antrean; backend mengirim paling sering 1× per 5 menit
  if (!session || session.kind !== 'user' || !BK) return false;
  try { await BK.submitLeaderboard(S.month, session.uid, lbEntry()); return true; }
  catch (e) { console.warn('Peringkat gagal', e && (e.code || e.message)); return false; }
}
function lbDirty() { lbCache = {}; submitLB(); }
let lbCache = {};
async function rewardCheck(next) {
  const lm = S.lastMonth;
  if (!lm || S.claimed[lm.month] || !session || session.kind !== 'user') return next();
  let top; try { top = await BK.getTop(lm.month, 3); } catch (e) { return next(); }
  const i = (top || []).findIndex(e => e.uid === session.uid);
  if (i < 0 || i > 2) { S.claimed[lm.month] = 'checked'; save(); cloudSave(true); return next(); }
  const r = D.leaderboardRewards[i], base = Math.min(top[i].omset, lm.omset || top[i].omset), bonus = Math.round(base * r.pct / 1000) * 1000;
  S.cash += bonus; diaAdd510(r.diamonds, 'rank:' + lm.month); S.claimed[lm.month] = 'rank' + (i + 1); S.stats.podium++; checkAch(); save(); cloudSave(true); SFX.level();
  modal(`<h2>🏆 Selamat! Juara ${i + 1} ${monthName(lm.month)}</h2><div class="card center"><div style="font-size:60px">${['🥇', '🥈', '🥉'][i]}</div>Omset bulananmu ${rp(base)}<br>Bonus <b>${Math.round(r.pct * 100)}%</b> = <b class="price">${rp(bonus)}</b> + <b>${r.diamonds} 💎</b></div><div class="row end"><button class="btn gold" id="ok">Ambil hadiah</button></div>`);
  $('#ok').onclick = () => { closeModal(); next(); };
}
async function openLeaderboard(tab = 'now') {
  const m = tab === 'now' ? monthKey() : (S.lastMonth ? S.lastMonth.month : prevMonth(monthKey()));
  const today = wibDate(), [yy, mm] = today.split('-').map(Number), daysLeft = new Date(Date.UTC(yy, mm, 0)).getUTCDate() - Number(today.slice(8));
  const head = `<h2>🏆 Peringkat Omset Bulanan</h2><div class="tabs"><button class="btn small ${tab === 'now' ? '' : 'sec'}" data-lt="now">${monthName(monthKey())}</button><button class="btn small ${tab === 'prev' ? '' : 'sec'}" data-lt="prev">Bulan lalu</button>
    <span class="pill dark">🥇 30% + 50💎 · 🥈 20% + 30💎 · 🥉 15% + 20💎</span></div>`;
  const bind = () => { $$('[data-lt]').forEach(b => b.onclick = () => openLeaderboard(b.dataset.lt)); if ($('#login')) $('#login').onclick = () => { save(); authScreen('daftar'); }; bindClose(); };
  if (!session || session.kind !== 'user' || !BK || BK.mode === 'local') {
    modal(`${head}<div class="card">Peringkat online hanya untuk pemain dengan <b>akun email</b>. Omset bulan ini (tamu): <b>${rp(S.monthOmset)}</b>.</div>
      ${BK && BK.mode !== 'local' ? '<div class="row"><button class="btn" id="login">📝 Daftar / Masuk untuk ikut peringkat</button></div>' : '<p class="muted">Server akun belum tersedia / offline.</p>'}<div class="row end">${closeBtn()}</div>`); return bind();
  }
  loading('🏆 Memuat peringkat…');
  try {
    if (tab === 'now') submitLB();
    const ck = lbCache[m]; let top;
    if (ck && Date.now() - ck.t < 60000) top = ck.top; else { top = await BK.getTop(m, 50); lbCache[m] = { t: Date.now(), top }; } // hemat kuota baca
    top = top.map(e => ({ ...e }));
    if (tab === 'now') { const mine = top.find(e => e.uid === session.uid); if (mine) Object.assign(mine, lbEntry(), { omset: Math.max(mine.omset, Math.round(S.monthOmset)) }); else if (S.monthOmset > 0 && (top.length < 50 || S.monthOmset > top[top.length - 1].omset)) top.push({ uid: session.uid, ...lbEntry() }); top.sort((a, b) => b.omset - a.omset); top = top.slice(0, 50); }
    const meIdx = top.findIndex(e => e.uid === session.uid);
    let myRank = meIdx >= 0 ? meIdx + 1 : null, myEntry = meIdx >= 0 ? top[meIdx] : await BK.getEntry(m, session.uid);
    if (!myRank && myEntry) myRank = await BK.getMyRank(m, session.uid, myEntry.omset);
    const okF = id => D.frames.some(f => f.id === id) ? id : '', okL = id => D.logos.some(l => l.id === id) ? id : '';
    const row = (e, k) => `<div class="lrow ${e.uid === session.uid ? 'me' : ''}"><span class="lrank">${k <= 3 ? ['🥇', '🥈', '🥉'][k - 1] : k}</span>${badgeImg(okF(e.frameId), okL(e.logoId), 56, 'badge sm')}<div style="flex:1"><b>${esc(e.apotekName)}</b>${e.dev ? ' <span class="devtag">DEV</span>' : ''}<br><span class="muted">${esc(e.name)} · Lv ${e.level | 0}</span></div><b class="price">${rp(e.omset)}</b>${e.uid !== session.uid ? `<button class="btn small sec" data-peek="${e.uid}" title="Intip apotek">👁️</button>` : ''}</div>`;
    modal(`${head}<p class="muted">${tab === 'now' ? `Bulan berjalan (WIB) · sisa ${daysLeft} hari. Hadiah dibagikan saat kamu login di bulan berikutnya.` : `Hasil akhir ${monthName(m)}.`} Omset dihitung maksimal ${rpShort(D.omsetDayCap(S.level))}/hari game.</p>
      <div class="lb">${top.map((e, i) => row(e, i + 1)).join('') || '<p class="muted">Belum ada pemain di bulan ini.</p>'}</div>
      ${meIdx < 0 && myEntry ? `<div class="lsep">⋯</div>${row({ ...myEntry, uid: session.uid }, myRank || '?')}` : ''}
      <div class="row between"><span class="muted">Peringkatmu: <b>${myRank ? '#' + myRank : '—'}</b></span>${closeBtn()}</div>`, true);
  } catch (e) { modal(`${head}<div class="demo">Gagal memuat peringkat (${esc(e.code || e.message)}). Coba lagi saat online.</div><div class="row end">${closeBtn()}</div>`); }
  bind(); $$('[data-peek]').forEach(b => b.onclick = () => openPeek(b.dataset.peek));
}
function syncChip() {
  const el = $('#sync'); if (!el) return;
  const ss = BK && BK.syncStatus ? BK.syncStatus() : { state: 'primary', pending: 0 }, user = session && session.kind === 'user';
  const t = !session ? '' : !user ? '👤 Tamu (lokal)' : ss.state === 'local' ? '📴 Disimpan di HP' : ss.state === 'secondary' ? '🛟 Server cadangan' : ss.pending ? '⏳ Menyinkron…' : '☁️ Tersimpan online';
  if (el.textContent !== t) { el.textContent = t; el.className = user && ss.state === 'primary' ? 'ok' : 'warn'; }
  const bn = $('#netbanner'); if (!bn) return;
  const show = user && ss.state !== 'primary', bt = ss.state === 'secondary' ? '🛟 Server utama penuh — memakai server cadangan. Progres aman & akan disinkron.' : 'server sibuk, progres disimpan di HP & akan disinkron';
  if (bn.classList.contains('hidden') === show || bn.textContent !== bt) { bn.textContent = bt; bn.classList.toggle('hidden', !show); }
}

// ---------- LOOP ----------
function tickBody(now) {
  let dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
  if (!paused && day && fastOn() && !day.ended) dt *= 2; // ⏩ percepat hari (💎)
  if (!paused) {
    if (S.orders.length) deliverOrders(false);
    mpTick(dt); kasTick(dt); v55Tick(dt);
    updateCompanion(dt);
    if (hqDue && day.t > 1.2 && !day.ended) { hqDue = false; hqStartDay(); }
    day.t += dt;
    if (!day.ended) {
      spawnT -= dt;
      if (spawnT <= 0) {
        const wasEmpty = !customers.some(c => c.x < 110); spawnCustomer(); if (wasEmpty) SFX.chime();
        const base = Math.max(2.4, 7.2 - S.rep / 25 - S.shelves * 0.18 - S.level * 0.1 - Math.min(1.2, S.members * 0.03));
        spawnT = base / trafficMult() * (isRush() ? 0.45 : 1) * rnd(0.7, 1.3);
      }
      if (day.celebAt && day.t >= day.celebAt) { day.celebAt = 0; celebSpawn(); }
      if (isRush() && !day.rushShown) { day.rushShown = true; SFX.chime(); }
      if (day.t >= day.len) day.ended = true;
    } else if (!day.reportShown && (!customers.length || day.t > day.len + 40)) { customers = []; endDayReport(); }
    if (delivery.busy > 0) { delivery.busy -= dt; if (delivery.busy <= 0) { delivery.busy = 0; if (delivery.reward) { earn(delivery.reward, 1190, 590); addXP(12); changeRep(1); day.delivered++; SFX.ding(); } } }
    updateCustomers(dt); updateCleaner(dt); updateDirt();
    if (day.inspAt && !day.inspDone && day.t >= day.inspAt && !day.ended) { float(640, 330, '📋 Inspeksi datang!', '#1565c0'); runInspection(); }
  }
  if (session && now - lastAuto > 60000) { lastAuto = now; save(); if (session.kind === 'user') { cloudSave(); submitLB(); } } // autosave 60 dtk (+ saat event penting)
  syncChip();
  ctx.setTransform(K, 0, 0, K, 0, 0); drawPad57(); ctx.setTransform(K, 0, 0, K, PADX * K, PADY * K);
  drawStatic(); drawDynamicWall(now); drawScene(); { const tc = tintColor(); if (tc) { ctx.fillStyle = tc.replace(/,([\d.]+)\)$/, (m, a) => ',' + (+a * 0.35).toFixed(3) + ')'); ctx.fillRect(0, TOP, W, BOTTOM - TOP); } } drawWeatherFx(now); drawOverlay(); drawFloats(paused ? 0 : dt); updateHUD();
}
function tick(now) { requestAnimationFrame(tick); try { tickBody(now); } catch (e) { loopErr(e); } } // v5.5: frame berikutnya SELALU dijadwalkan dulu

newDay(); fit();
requestAnimationFrame(t => { lastT = t; tick(t); });
(async function boot() { // tunggu backend.js (ES module), lalu login / tamu
  loading('Menyiapkan apotek…');
  // v5.14.1: tamu yang kembali langsung main dari simpanan di HP — tidak menunggu Firebase/jaringan
  const bkP = new Promise(r => { if (window.Backend) return r(window.Backend); const t = setTimeout(() => r(window.Backend || null), location.protocol === 'file:' ? 1500 : 12000); addEventListener('backend-ready', () => { clearTimeout(t); r(window.Backend); }, { once: true }); });
  if (localStorage.getItem('asm_guest') === '1' && localStorage.getItem(KEY_GUEST)) { await new Promise(r => setTimeout(r, 0)); startGuest(); bkP.then(b => { if (b && !BK) BK = b; }); return; }
  // pemain baru (belum ada simpanan akun/tamu di HP): layar masuk tampil dulu, tombol tamu langsung bisa dipakai
  let early = false;
  try { if (localStorage.getItem('asm_guest') !== '1' && !Object.keys(localStorage).some(k => k.startsWith('apotekSehatMart_v4_u_'))) { await new Promise(r => setTimeout(r, 0)); if (!window.Backend) { bkPending = true; early = true; authScreen(); } } } catch (e) {}
  BK = await bkP; bkPending = false;
  let u = null; try { u = BK ? await BK.waitAuth() : null; } catch (e) {}
  if (early) { // jangan ganggu kalau pemain sudah memilih tamu / sedang di layar lain
    if (session || !$('#mbox #guest')) return;
    if (u) return startUser(u);
    if ($('#pw') && $('#pw').value) { if (BK && BK.mode !== 'local') { $$('#go,#forgot').forEach(b => b.disabled = false); const dm = $('#mbox .demo'); if (dm) dm.remove(); } return; }
    authEmail = $('#em') ? $('#em').value : authEmail; return authScreen($('#pw2') ? 'daftar' : 'masuk');
  }
  if (u) startUser(u); else if (localStorage.getItem('asm_guest') === '1') startGuest(); else authScreen();
})();
// ================= v5.4: MEME COIN LAB — SIMULASI FIKSI (tanpa kripto/blockchain/dompet nyata, tanpa 💎 gratis) =================
const CN = () => D.coin;
const newCoinState = () => ({ list: [], seq: 1, hist: [], launch: { d: '', n: 0 }, tickAt: Date.now(), grads: 0, ruged: 0, net: 0, alerts: [], npcDay: 0 });
function coinSan(c) {
  c = Object.assign(newCoinState(), c && typeof c === 'object' ? c : {});
  c.list = (Array.isArray(c.list) ? c.list : []).filter(x => x && x.id && x.R > 0 && x.T > 0 && x.k > 0 && isFinite(x.R) && isFinite(x.T)).slice(-CN().maxCoins);
  c.list.forEach(x => { x.hist = (x.hist || []).slice(-CN().histLen); x.feed = (x.feed || []).slice(0, 14); x.pos = Object.assign({ u: 0, cost: 0 }, x.pos); x.cd = x.cd || {}; x.logo = x.logo || CN().presets[0]; x.hype = isFinite(x.hype) ? x.hype : 0.4; });
  c.hist = (c.hist || []).slice(-15); c.alerts = (c.alerts || []).slice(-6); c.launch = Object.assign({ d: '', n: 0 }, c.launch); c.seq = Math.max(1, +c.seq || 1); return c;
}
const coinPrice = c => c.R / c.T, coinMcap = c => coinPrice(c) * CN().supply;
const coinHealthy = text => { const t = String(text || '').toLowerCase(); return CN().healthWords.some(w => t.includes(w)); };
const fmtPx = p => 'Rp' + (p >= 100 ? p.toFixed(0) : p >= 1 ? p.toFixed(2).replace('.', ',') : p >= 0.01 ? p.toFixed(4).replace('.', ',') : p.toPrecision(3).replace('.', ','));
const coinBuyCap = () => CN().buyCapBase + CN().buyCapPerLvl * S.level;
const coinDevCap = () => CN().devCapBase + CN().devCapPerLvl * S.level;
function coinMake(o) {
  const C = CN(), p0 = C.R0 / C.T0, id = 'c' + (S.coin.seq++);
  return { id, name: o.name, tick: o.tick, logo: o.logo, desc: o.desc || '', own: !!o.own, pat: o.pat || '', born: S.day, t: 0, R: C.R0, T: C.T0, k: C.R0 * C.T0, stage: 'curve', hype: o.hype != null ? o.hype : 0.4, hold: 1, hist: [+p0.toPrecision(4)], feed: [], pos: { u: 0, cost: 0 }, lock: 0, hl: coinHealthy(o.name + ' ' + (o.desc || '')), cd: {}, evt: '', p0, peak: p0, rugAt: o.rugAt || 0, moonT: o.moonT || 0 };
}
function coinBase(c) { // sentimen dasar (target hype)
  if (c.own) return Math.max(0.08, Math.min(0.78, 0.32 + (S.rep - 50) / 250 + (avgRating() - 3.5) * 0.04 + (c.hl ? 0.14 : 0)));
  const t = c.t; switch (c.pat) { case 'moon': return t < (c.moonT || 130) ? 1.5 : 0.25; case 'bleed': return 0.2; case 'flat': return 0.5; case 'rug': return 0.88; case 'pump': return t > 20 && t < 70 ? 1.35 : 0.1; default: return 0.45; }
}
const coinSynergy = c => Math.round((coinBase(c) - 0.32) * 100);
function coinFeedPush(c, e) { c.feed.unshift(e); if (c.feed.length > 14) c.feed.length = 14; }
function coinAlert(c, text, cls) { S.coin.alerts.push({ id: c.id, text, cls: cls || '', t: Date.now(), name: c.name }); if (S.coin.alerts.length > 6) S.coin.alerts.shift(); if (c.own || c.pos.u > 0) { float(640, 250, text.replace(/<[^>]+>/g, ''), cls === 'bad' ? '#d84343' : '#0b7a5a'); if (cls === 'bad') SFX.err(); else SFX.level(); } }
function coinTickOne(c) {
  const C = CN(); c.t++;
  if (c.stage === 'rug' || c.stage === 'dead') { c.hype = 0; c.hist.push(+coinPrice(c).toPrecision(4)); if (c.hist.length > C.histLen) c.hist.shift(); if (c.stage === 'rug' && c.t % 3 === 0 && Math.random() < 0.5) { c.hold = Math.max(1, c.hold - rint(0, 2)); } return; }
  const base = coinBase(c); c.hype = base + (c.hype - base) * 0.975; if (c.lock > 0) c.lock--; Object.keys(c.cd).forEach(k => { if (c.cd[k] > 0) c.cd[k]--; });
  c.hype = Math.max(0, Math.min(1.6, c.hype));
  const R0 = c.R, tgt = c.stage === 'dex' ? (c.rg || C.R0 * C.dexMult) * Math.exp((c.hype - 0.9) * 0.9) : C.R0 * Math.exp((c.hype - 0.45) * 1.6), drift = 0.07 * Math.log(tgt / R0), noise = gauss() * 0.025; let net = R0 * (drift + noise); let ev = '';
  // kejadian acak (keberuntungan)
  const r = Math.random();
  if (r < 0.012) { c.hype += 0.5; ev = pick(C.events.viral); } else if (r < 0.022) { net += R0 * 0.06; ev = pick(C.events.whaleBuy); } else if (r < 0.032) { net -= R0 * 0.06; c.hype -= 0.15; ev = pick(C.events.whaleDump); }
  if (c.t > 4 && c.R + net > C.R0 * 0.06) { c.R = Math.max(C.R0 * 0.06, c.R + net); c.T = c.k / c.R; }
  // rugpull
  let rug = false;
  if (c.own) { const pr = C.rugBase * (c.stage === 'dex' ? 0.3 : 1) * (c.lock > 0 ? 0 : 1) * (c.hl ? 0.7 : 1) * (S.rep >= 70 ? 0.7 : 1) * (c.t > 20 ? 1 : 0.2); rug = Math.random() < pr; }
  else if (c.pat === 'rug' && c.t >= c.rugAt) rug = true;
  if (rug) { c.R = Math.max(C.R0 * 0.02, c.R * 0.12); c.T = c.k / c.R; c.stage = 'rug'; c.hype = 0; c.evt = pick(C.events.rug); coinFeedPush(c, { k: 'e', text: c.evt, t: c.t }); coinAlert(c, `${c.evt.replace('🚨 ', '🚨 $' + c.tick + ': ')}`, 'bad'); S.coin.alerts[S.coin.alerts.length - 1].rug = 1; if (c.own) S.coin.ruged++; coinFinish(c, 'rugpull'); }
  else if (ev) { c.evt = ev; coinFeedPush(c, { k: 'e', text: ev, t: c.t }); }
  // graduasi
  if (c.stage === 'curve' && coinMcap(c) >= C.gradMcap) { c.stage = 'dex'; c.R *= C.dexMult; c.T *= C.dexMult; c.k = c.R * c.T; c.rg = c.R; c.evt = C.events.grad; coinFeedPush(c, { k: 'e', text: C.events.grad, t: c.t }); if (c.own) { S.coin.grads++; addXP(400); } coinAlert(c, `🎓 $${c.tick} lulus bonding curve → PasarSwap!${c.own ? ' +400 XP' : ''}`, 'good'); if (c.own) coinFinish(c, 'graduasi'); }
  const px = coinPrice(c); c.peak = Math.max(c.peak, px);
  // arus pasar (feed)
  const dR = c.R - R0;
  if (Math.abs(dR) > R0 * 0.004 && Math.random() < 0.6) { const b = dR > 0; coinFeedPush(c, { k: b ? 'b' : 's', who: pick(C.traders), amt: Math.round(Math.abs(dR) * rnd(0.6, 1.4)), t: c.t }); c.hold = Math.max(1, c.hold + (b ? rint(0, 3) : -rint(0, 2))); }
  else if (Math.random() < 0.07) coinFeedPush(c, { k: 'c', who: pick(C.traders), text: pick(C.chatter), t: c.t });
  c.hist.push(+px.toPrecision(4)); if (c.hist.length > C.histLen) c.hist.shift();
}
function coinFinish(c, why) { // catat hasil koin milik pemain (sekali)
  if (!c.own || c.done) return; c.done = why; S.coin.hist.push({ name: c.name, tick: c.tick, why, day: S.day, peak: Math.round(c.peak / c.p0 * 10) / 10 }); if (S.coin.hist.length > 15) S.coin.hist.shift();
}
function coinTickAll(n = 1) {
  if (!S || !S.coin) return; for (let i = 0; i < n; i++) S.coin.list.forEach(coinTickOne);
  // bersihkan koin mati lama tanpa posisi
  S.coin.list = S.coin.list.filter(c => !(c.stage === 'rug' && c.t > 60 && !(c.pos.u > 0)) && !(!c.own && c.t > 900 && !(c.pos.u > 0)));
  S.coin.tickAt = Date.now();
}
function coinNpcSpawn(pre = 0) {
  const C = CN(), pat = pick(['moon', 'moon', 'bleed', 'bleed', 'bleed', 'flat', 'rug', 'rug', 'pump']), nm = pick(C.npcPre) + ' ' + pick(C.npcSuf);
  if (S.coin.list.some(c => c.name === nm)) return;
  const tk = nm.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 4) + (Math.random() < 0.3 ? 'X' : '');
  const c = coinMake({ name: nm, tick: tk, logo: { ico: pick(C.npcIcons), bg: pick(C.logoColors), shape: pick(C.logoShapes) }, desc: 'Koin komunitas fiktif.', own: false, pat, rugAt: rint(40, 200), moonT: rint(80, 180), hype: 0.4 });
  S.coin.list.push(c); for (let i = 0; i < pre; i++) coinTickOne(c); while (S.coin.list.length > C.maxCoins) { const k = S.coin.list.findIndex(x => !x.own && !(x.pos.u > 0)); if (k < 0) break; S.coin.list.splice(k, 1); }
}
function coinEnsureNpc() { const n = S.coin.list.filter(c => !c.own && c.stage !== 'rug').length; for (let i = n; i < 5; i++) coinNpcSpawn(rint(6, 30)); }
function coinNewDay() { if (!S.coin) return; if (S.coin.npcDay !== S.day) { S.coin.npcDay = S.day; if (S.coin.list.filter(c => !c.own && c.stage !== 'rug').length < 8 && Math.random() < 0.8) coinNpcSpawn(rint(3, 12)); } }
function coinCatchUp() { if (!S || !S.coin) return; const el = Date.now() - (S.coin.tickAt || Date.now()), n = Math.max(0, Math.min(120, Math.floor(el / 20000))); if (n && S.coin.list.length) coinTickAll(n); S.coin.tickAt = Date.now(); }
const coinById = id => S.coin.list.find(c => c.id === id);
const coinSellValue = (c, u = c.pos.u) => u > 0 ? Math.max(0, Math.floor((c.R - c.k / (c.T + u)) * (1 - CN().fee))) : 0;
function coinBuy(id, cash) {
  const c = coinById(id), C = CN(); cash = Math.floor(cash); if (!c || !(cash >= 10000) || c.stage === 'rug' && false) return 'x';
  if (S.cash < cash) return 'cash'; if (c.pos.cost + cash > coinBuyCap() + 1) return 'cap';
  const net = cash * (1 - C.fee), nR = c.R + net, nT = c.k / nR, tok = c.T - nT; c.R = nR; c.T = nT; c.pos.u += tok; c.pos.cost += cash; S.cash -= cash;
  c.hype += Math.min(0.25, net / (c.R - net) * 3); c.hold += 1; coinFeedPush(c, { k: 'b', who: 'Kamu', amt: Math.round(net), t: c.t, me: 1 }); SFX.ok(); save(); return 'ok';
}
function coinSell(id, frac) {
  const c = coinById(id); if (!c || !(c.pos.u > 0)) return 'x'; const u = c.pos.u * frac, T2 = c.T + u, R2 = c.k / T2, out = Math.floor((c.R - R2) * (1 - CN().fee)); if (!(out > 0)) return 'x';
  const costPart = c.pos.cost * frac; c.R = R2; c.T = T2; c.pos.u -= u; c.pos.cost -= costPart; if (c.pos.u < 1) { c.pos.u = 0; c.pos.cost = 0; }
  S.cash += out; S.coin.net += out - costPart; c.hype -= Math.min(0.25, out / (c.R + out) * 3); coinFeedPush(c, { k: 's', who: 'Kamu', amt: out, t: c.t, me: 1 });
  float(640, 300, `${out >= costPart ? '💰' : '📉'} Jual $${c.tick}: ${out >= costPart ? '+' : '−'}${rpShort(Math.abs(out - costPart))} (simulasi)`, out >= costPart ? '#0b7a5a' : '#d84343'); SFX.ding(); save(); return out;
}
function coinPost(id, pid) {
  const c = coinById(id), P = CN().posts.find(p => p.id === pid); if (!c || !c.own || !P || c.stage === 'rug') return 'x'; if ((c.cd[pid] || 0) > 0) return 'cd';
  const cash = P.cash, dia = P.dia ? diaDisc(P.dia) : 0; if (S.cash < cash || S.diamonds < dia) return 'pay';
  S.cash -= cash; if (dia) { S.diamonds -= dia; S.stats.diaSpent += dia; } c.cd[pid] = P.cd;
  let h = (P.hype + (P.health && c.hl ? P.health : 0)) * Math.max(0.3, 1 - c.hype / 1.7); let txt = `${P.icon} Kamu: ${P.name}`;
  if (P.risk && Math.random() < P.risk) { h = -0.3; txt += ' — ketahuan promosi berbayar! 😬'; SFX.err(); } else SFX.pop();
  c.hype = Math.max(0, c.hype + h); coinFeedPush(c, { k: 'p', text: txt, t: c.t }); save(); return 'ok';
}
const coinLaunchLeft = () => { const d = wibDate(); return Math.max(0, CN().maxPerDay - (S.coin.launch.d === d ? S.coin.launch.n : 0)); };
const coinOwnActive = () => S.coin.list.filter(c => c.own && c.stage !== 'rug' && !c.done).length;
function coinValidate(f) {
  const C = CN(), nm = (f.name || '').trim(), tk = (f.tick || '').trim().toUpperCase(), ds = (f.desc || '').trim();
  if (!/^[\p{L}\p{N} .'&\-]{3,20}$/u.test(nm)) return 'Nama koin 3–20 huruf/angka.'; if (!/^[A-Z]{3,5}$/.test(tk)) return 'Ticker 3–5 huruf A–Z.'; if (ds.length > 80) return 'Deskripsi maks 80 huruf.';
  const low = (nm + ' ' + tk + ' ' + ds).toLowerCase().replace(/[^a-z0-9. ]/g, ''); if (C.banned.some(b => new RegExp('(^|[^a-z])' + b.replace('.', '\\.') + '([^a-z]|$)').test(low))) return 'Nama/ticker meniru aset nyata — tidak diperbolehkan (ini simulasi fiksi).';
  if (cleanText(nm + ' ' + ds) !== (nm + ' ' + ds).replace(/\s+/g, ' ').trim()) return 'Ada kata yang tidak pantas.'; if (S.coin.list.some(c => c.tick === tk || c.name.toLowerCase() === nm.toLowerCase())) return 'Nama atau ticker sudah dipakai.'; return '';
}
function coinCost(f) { const C = CN(); let cash = 0, dia = diaDisc(C.launchFeeDia); (f.boost || []).forEach(id => { const b = C.boosters.find(x => x.id === id); if (b) { cash += b.cash; dia += b.dia ? diaDisc(b.dia) : 0; } }); if (f.lock) dia += diaDisc(C.lockDia); return { cash, dia, dev: Math.max(0, Math.min(f.dev || 0, coinDevCap())) }; }
function coinLaunch(f) {
  const C = CN(), err = coinValidate(f); if (err) return { err };
  if (coinLaunchLeft() <= 0) return { err: `Batas peluncuran harian (${C.maxPerDay}×) tercapai — coba lagi besok.` }; if (coinOwnActive() >= C.maxActiveOwn) return { err: `Maks ${C.maxActiveOwn} koin aktif — tunggu ada yang lulus/rug.` };
  const cost = coinCost(f); if (S.diamonds < cost.dia) return { err: `Butuh ${cost.dia} 💎 (biaya peluncuran ${diaDisc(C.launchFeeDia)}💎 + opsi).` }; if (S.cash < cost.cash + cost.dev) return { err: `Kas kurang: butuh ${rp(cost.cash + cost.dev)}.` };
  S.diamonds -= cost.dia; S.stats.diaSpent += cost.dia; S.cash -= cost.cash; let hype = 0.4; (f.boost || []).forEach(id => { const b = C.boosters.find(x => x.id === id); if (b) hype += b.hype; });
  const c = coinMake({ name: f.name.trim(), tick: f.tick.trim().toUpperCase(), logo: f.logo, desc: f.desc.trim(), own: true, hype }); if (f.lock) c.lock = C.lockTicks;
  S.coin.list.push(c); const d = wibDate(); if (S.coin.launch.d !== d) S.coin.launch = { d, n: 0 }; S.coin.launch.n++;
  coinFeedPush(c, { k: 'e', text: `🚀 $${c.tick} diluncurkan di ${C.launchpad}!`, t: 0 });
  if (cost.dev > 0) { const cap = C.devMaxShare * C.supply; let spend = cost.dev, R2 = c.R + spend * (1 - C.fee), tok = c.T - c.k / R2; if (tok > cap) { R2 = c.k / (c.T - cap); spend = Math.ceil((R2 - c.R) / (1 - C.fee)); tok = cap; } S.cash -= spend; c.R = c.k / (c.T - tok); c.T = c.T - tok; c.pos.u = tok; c.pos.cost = spend; c.hold++; }
  SFX.level(); addXP(30); save(); cloudSave(); return { ok: c };
}
// ---- tampilan ----
const coinUi = { tab: 'pasar', sel: null, form: { name: '', tick: '', desc: '', logo: null, dev: 0, boost: [], lock: false, mode: 'preset' } };
const logoHTML = (l, sz = 40) => `<span class="clogo ${l.shape}" style="width:${sz}px;height:${sz}px;background:${l.bg};font-size:${Math.round(sz * 0.55)}px">${l.ico}</span>`;
function sparkSVG(h, w = 90, ht = 28, col) {
  if (!h || h.length < 2) return ''; const mn = Math.min(...h), mx = Math.max(...h), sp = mx - mn || mx * 0.01 || 1; col = col || (h[h.length - 1] >= h[0] ? '#0b9a5a' : '#d84343');
  const pts = h.map((v, i) => `${(i / (h.length - 1) * w).toFixed(1)},${(ht - 2 - (v - mn) / sp * (ht - 4)).toFixed(1)}`).join(' '); return `<svg class="spark" width="${w}" height="${ht}" viewBox="0 0 ${w} ${ht}"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/></svg>`;
}
function chartSVG(c) {
  const h = c.hist, w = 600, ht = 150; if (h.length < 2) return ''; const mn = Math.min(...h), mx = Math.max(...h), sp = mx - mn || mx * 0.01 || 1, up = h[h.length - 1] >= h[0], col = c.stage === 'rug' ? '#b71c1c' : up ? '#0b9a5a' : '#d84343';
  const X = i => (i / (h.length - 1) * (w - 8) + 4), Y = v => (ht - 10 - (v - mn) / sp * (ht - 24)), pts = h.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const gy = coinGradPrice(c); let gl = ''; if (c.stage === 'curve' && gy >= mn && gy <= mx) gl = `<line x1="0" x2="${w}" y1="${Y(gy).toFixed(1)}" y2="${Y(gy).toFixed(1)}" stroke="#7b1fa2" stroke-dasharray="5 4"/><text x="6" y="${(Y(gy) - 4).toFixed(1)}" font-size="11" fill="#7b1fa2" font-weight="800">🎓 graduasi</text>`;
  return `<svg class="cchart" viewBox="0 0 ${w} ${ht}" preserveAspectRatio="none"><defs><linearGradient id="cg${c.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".28"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><polygon points="4,${ht} ${pts} ${w - 4},${ht}" fill="url(#cg${c.id})"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${gl}<circle cx="${X(h.length - 1).toFixed(1)}" cy="${Y(h[h.length - 1]).toFixed(1)}" r="4.5" fill="${col}"/></svg>`;
}
const coinGradPrice = c => CN().gradMcap / CN().supply;
const coinChg = (c, n = 30) => { const h = c.hist, a = h[Math.max(0, h.length - 1 - n)], b = h[h.length - 1]; return a > 0 ? (b / a - 1) * 100 : 0; };
const chgTxt = v => `<b class="${v >= 0 ? 'up' : 'dn'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(Math.abs(v) >= 100 ? 0 : 1)}%</b>`;
const stageBadge = c => c.stage === 'rug' ? '<span class="cbadge rug">💀 RUGPULL</span>' : c.stage === 'dex' ? '<span class="cbadge dex">🎓 PasarSwap</span>' : '<span class="cbadge">🟢 Bonding curve</span>';
function coinRow(c) {
  return `<button class="crow ${c.own ? 'mine' : ''}" data-cv="${c.id}">${logoHTML(c.logo, 42)}<div class="cmain"><b>${esc(c.name)}</b> <span class="muted">$${esc(c.tick)}</span> ${c.own ? '<span class="ptag ok">KOINMU</span>' : ''}<br>${stageBadge(c)} <span class="muted" style="font-size:12px">👥 ${c.hold} · MC ${rpShort(coinMcap(c))}</span></div><div class="cpx"><b>${fmtPx(coinPrice(c))}</b><br>${chgTxt(coinChg(c))}</div>${sparkSVG(c.hist.slice(-40))}</button>`;
}
function coinTabs() { const T = [['pasar', '📈 Pasar'], ['saya', `🚀 Koin Saya (${S.coin.list.filter(c => c.own).length})`], ['port', '💼 Portofolio'], ['buat', '➕ Buat Koin']]; return `<div class="tabs">${T.map(([k, l]) => `<button class="btn small ${coinUi.tab === k && !coinUi.sel ? '' : 'sec'}" data-ct="${k}">${l}</button>`).join('')}</div>`; }
function coinHead() { return `<h2>🪙 Meme Coin Lab <span class="muted" style="font-size:13px">· ${CN().launchpad} · uang ${rp(S.cash)} · 💎 ${S.diamonds}</span></h2><div class="coinwarn">⚠️ <b>${CN().disclaimer}</b> Semua koin, harga & trader <b>fiktif</b>; tidak ada blockchain, dompet atau uang sungguhan. Hasil hanya <b>kas & XP dalam game</b> (tidak pernah 💎).</div>`; }
function coinAlertsHTML() { const a = S.coin.alerts.slice(-3).reverse(); return a.length ? `<div class="calerts">${a.map(x => `<div class="calert ${x.cls}">${x.text}</div>`).join('')}<button class="btn small sec" id="calc">Bersihkan</button></div>` : ''; }
function coinDetail(c) {
  const px = coinPrice(c), pos = c.pos, val = coinSellValue(c), pl = val - pos.cost, grad = Math.max(0, Math.min(1, (coinMcap(c) - c.p0 * CN().supply) / (CN().gradMcap - c.p0 * CN().supply))), cap = Math.max(0, coinBuyCap() - pos.cost), mood = c.stage === 'rug' ? '💀 mati' : c.hype > 1 ? '🔥 FOMO' : c.hype > 0.7 ? '🚀 ramai' : c.hype > 0.4 ? '😐 biasa' : '🥶 sepi';
  const post = c.own && c.stage !== 'rug' ? `<div class="card"><b>📱 PumpFeed — posting & pemasaran</b> <span class="muted" style="font-size:12px">Sentimen: ${mood} · sinergi apotek ${coinSynergy(c) >= 0 ? '+' : ''}${coinSynergy(c)}%${c.hl ? ' 🩺 koin bertema kesehatan' : ''}</span><div class="cposts">${CN().posts.map(p => `<button class="btn small ${c.cd[p.id] > 0 ? 'sec' : ''}" data-cp="${p.id}" ${c.cd[p.id] > 0 ? 'disabled' : ''}>${p.icon} ${p.name}<small>${p.cash ? rpShort(p.cash) : ''}${p.dia ? ' ' + diaDisc(p.dia) + '💎' : ''}${!p.cash && !p.dia ? 'gratis' : ''}${c.cd[p.id] > 0 ? ' · ⏳' + c.cd[p.id] : ''}</small></button>`).join('')}${c.lock > 0 ? `<span class="ptag ok">🔒 Likuiditas terkunci (${c.lock})</span>` : `<button class="btn small gold" data-clock="${c.id}">🔒 Kunci Likuiditas ${diaDisc(CN().lockDia)}💎</button>`}</div></div>` : '';
  return `<div class="row"><button class="btn sec small" id="cback">← Pasar</button>${logoHTML(c.logo, 54)}<div style="flex:1"><h3 style="margin:0">${esc(c.name)} <span class="muted">$${esc(c.tick)}</span> ${stageBadge(c)}</h3><span class="muted" style="font-size:13px">${esc(c.desc || '—')}</span></div><div class="cbig"><b>${fmtPx(px)}</b><br>${chgTxt(coinChg(c, 60), 0)}</div></div>
    ${c.stage === 'rug' ? `<div class="calert bad big">🚨 RUGPULL! ${esc(c.evt)} — likuiditas hilang, harga ambruk. Jual sisa koinmu untuk meminimalkan rugi.</div>` : ''}${c.evt && c.stage !== 'rug' ? `<div class="muted" style="font-size:13px">📰 ${esc(c.evt)}</div>` : ''}
    <div class="cchartw">${chartSVG(c)}</div>
    <div class="cstats"><div><small>Market Cap</small><b>${rpShort(coinMcap(c))}</b></div><div><small>Holder</small><b>👥 ${c.hold}</b></div><div><small>Puncak</small><b>×${(c.peak / c.p0).toFixed(1)}</b></div><div><small>Umur</small><b>${c.t} tick</b></div></div>
    ${c.stage === 'curve' ? `<div class="muted" style="font-size:12px">🎓 Progres graduasi ke ${CN().dex} (MC ${rpShort(CN().gradMcap)})</div><div class="hbar wide"><div style="width:${(grad * 100).toFixed(0)}%;background:#7b1fa2"></div></div>` : ''}
    <div class="card"><b>💼 Posisimu</b>: ${pos.u > 0 ? `${Math.round(pos.u).toLocaleString('id-ID')} koin · modal ${rpShort(pos.cost)} · nilai jual <b>${rpShort(val)}</b> · <b class="${pl >= 0 ? 'up' : 'dn'}">${pl >= 0 ? '+' : '−'}${rpShort(Math.abs(pl))}</b>` : '<span class="muted">belum punya</span>'}
      <div class="cposts" style="margin-top:6px"><span class="muted" style="font-size:12px">Beli (maks sisa ${rpShort(cap)}):</span>${[1e6, 5e6, 20e6].map(v => `<button class="btn small" data-cb="${v}" ${v > cap || v > S.cash ? 'disabled' : ''}>${rpShort(v)}</button>`).join('')}<button class="btn small" data-cb="max" ${cap < 10000 || S.cash < 10000 ? 'disabled' : ''}>Maks</button>
      <span class="muted" style="font-size:12px;margin-left:8px">Jual:</span>${[0.25, 0.5, 1].map(v => `<button class="btn small gold" data-cs="${v}" ${pos.u > 0 ? '' : 'disabled'}>${v * 100}%</button>`).join('')}</div><div id="cmsg" class="muted" style="font-size:12px"></div></div>
    ${post}
    <div class="card"><b>🧾 Arus transaksi</b><div class="cfeed">${c.feed.map(f => f.k === 'b' || f.k === 's' ? `<div class="${f.me ? 'me' : ''}"><span>${f.k === 'b' ? '🟢 beli' : '🔴 jual'}</span> <b>${esc(f.who)}</b> ${rpShort(f.amt)}</div>` : f.k === 'c' ? `<div class="chat">💬 <b>${esc(f.who)}</b>: ${esc(f.text)}</div>` : `<div class="ev">${esc(f.text)}</div>`).join('') || '<span class="muted">Belum ada transaksi…</span>'}</div></div>`;
}
function coinCreate() {
  const C = CN(), f = coinUi.form, cost = coinCost(f), left = coinLaunchLeft(), lg = f.logo || C.presets[0], hl = coinHealthy(f.name + ' ' + f.desc), cap = coinDevCap();
  const devs = [0, 1e6, 3e6, cap].filter((v, i, a) => v <= cap && a.indexOf(v) === i);
  return `<div class="card"><div class="row top"><div>${logoHTML(lg, 78)}<div class="muted center" style="font-size:12px">pratinjau</div></div><div style="flex:1;display:grid;gap:6px">
      <input id="cfn" maxlength="20" placeholder="Nama koin (mis. Jamu Moon)" value="${esc(f.name)}"><div class="row"><input id="cft" maxlength="5" placeholder="TICKER" value="${esc(f.tick)}" style="width:110px;text-transform:uppercase"><input id="cfd" maxlength="80" placeholder="Deskripsi singkat (maks 80)" value="${esc(f.desc)}" style="flex:1"></div>
      <div class="muted" id="chint" style="font-size:12px">${hl ? '🩺 <b>Tema kesehatan terdeteksi</b> → sinergi apotek: sentimen dasar +14%' : 'Tips: kata bertema obat/sehat/jamu/apotek memberi sinergi apotek.'}</div></div></div>
    <div class="tabs" style="margin-top:6px"><button class="btn small ${f.mode === 'preset' ? '' : 'sec'}" data-lm="preset">🎨 Logo siap pakai</button><button class="btn small ${f.mode === 'build' ? '' : 'sec'}" data-lm="build">🛠️ Buat sendiri</button></div>
    ${f.mode === 'preset' ? `<div class="logos">${C.presets.map((l, i) => `<button class="lgb ${f.logo && f.logo.ico === l.ico && f.logo.bg === l.bg ? 'on' : ''}" data-lp="${i}">${logoHTML(l, 44)}</button>`).join('')}</div>` : `<div class="logos">${C.logoShapes.map(s => `<button class="btn small ${lg.shape === s ? '' : 'sec'}" data-ls="${s}">${{ circle: '⚪ Bulat', square: '⬜ Kotak', hex: '⬡ Hexa' }[s]}</button>`).join('')}</div><div class="logos">${C.logoColors.map(c => `<button class="sw ${lg.bg === c ? 'on' : ''}" data-lc="${c}" style="background:${c}"></button>`).join('')}</div><div class="logos">${C.logoIcons.map(i => `<button class="ico ${lg.ico === i ? 'on' : ''}" data-li="${i}">${i}</button>`).join('')}</div>`}</div>
    <div class="card"><b>🚀 Peluncuran di ${C.launchpad}</b> — biaya <b>${diaDisc(C.launchFeeDia)} 💎</b> · sisa jatah hari ini <b>${left}/${C.maxPerDay}</b> · koin aktif ${coinOwnActive()}/${C.maxActiveOwn}
      <div class="cposts" style="margin-top:6px"><span class="muted" style="font-size:12px">Beli awal dev (maks ${rpShort(cap)}, ≤10% pasokan):</span>${devs.map(v => `<button class="btn small ${f.dev === v ? '' : 'sec'}" data-ld="${v}">${v ? rpShort(v) : 'Tanpa'}</button>`).join('')}</div>
      <div class="cposts" style="margin-top:6px">${C.boosters.map(b => `<label class="chk"><input type="checkbox" data-lb="${b.id}" ${f.boost.includes(b.id) ? 'checked' : ''}> ${b.icon} <b>${b.name}</b> ${b.cash ? rpShort(b.cash) : ''}${b.dia ? diaDisc(b.dia) + '💎' : ''}<small>${b.desc}</small></label>`).join('')}<label class="chk"><input type="checkbox" id="clk" ${f.lock ? 'checked' : ''}> 🔒 <b>Kunci Likuiditas</b> ${diaDisc(C.lockDia)}💎<small>Kebal rugpull ${C.lockTicks} tick (~${Math.round(C.lockTicks * C.tickMs / 60000)} menit)</small></label></div>
      <div class="row between" style="margin-top:8px"><span>Total: <b class="price">${rp(cost.cash + cost.dev)}</b> + <b>${cost.dia} 💎</b></span><button class="btn gold" id="clg" ${left <= 0 ? 'disabled' : ''}>🚀 Luncurkan!</button></div><div id="cmsg" class="muted" style="color:#d84343"></div>
      <div class="muted" style="font-size:12px">Hasil tidak pasti: bisa pumping, lulus ke PasarSwap, mati pelan-pelan, atau kena rugpull. Pemasaran, keberuntungan & reputasi apotekmu memengaruhi.</div></div>`;
}
function openCoinLab(tab, sel) {
  if (tab) coinUi.tab = tab; if (sel !== undefined) coinUi.sel = sel; coinEnsureNpc(); const c = coinUi.sel ? coinById(coinUi.sel) : null; if (coinUi.sel && !c) coinUi.sel = null;
  let body; const own = S.coin.list.filter(x => x.own), held = S.coin.list.filter(x => x.pos.u > 0);
  if (c) body = coinDetail(c);
  else if (coinUi.tab === 'buat') body = coinCreate();
  else if (coinUi.tab === 'saya') { const hs = S.coin.hist.slice().reverse(); body = `<div class="cstats"><div><small>Lulus DEX</small><b>🎓 ${S.coin.grads}</b></div><div><small>Kena rug</small><b>💀 ${S.coin.ruged}</b></div><div><small>Untung/rugi jual</small><b class="${S.coin.net >= 0 ? 'up' : 'dn'}">${S.coin.net >= 0 ? '+' : '−'}${rpShort(Math.abs(S.coin.net))}</b></div><div><small>Jatah peluncuran</small><b>${coinLaunchLeft()}/${CN().maxPerDay}</b></div></div>${own.map(coinRow).join('') || '<div class="card muted center">Belum ada koin buatanmu. Buka tab ➕ Buat Koin!</div>'}${hs.length ? `<h3>📜 Riwayat</h3>${hs.map(h => `<div class="card small row"><b>$${esc(h.tick)}</b> ${esc(h.name)} <span class="muted">hari ${h.day}</span> <span style="flex:1"></span>${h.why === 'graduasi' ? '🎓 lulus DEX' : '💀 rugpull'} · puncak ×${h.peak}</div>`).join('')}` : ''}`; }
  else if (coinUi.tab === 'port') { const tot = held.reduce((a, x) => a + coinSellValue(x), 0), cost = held.reduce((a, x) => a + x.pos.cost, 0); body = `<div class="cstats"><div><small>Nilai jual</small><b>${rpShort(tot)}</b></div><div><small>Modal</small><b>${rpShort(cost)}</b></div><div><small>P/L terbuka</small><b class="${tot >= cost ? 'up' : 'dn'}">${tot >= cost ? '+' : '−'}${rpShort(Math.abs(tot - cost))}</b></div><div><small>P/L terealisasi</small><b class="${S.coin.net >= 0 ? 'up' : 'dn'}">${S.coin.net >= 0 ? '+' : '−'}${rpShort(Math.abs(S.coin.net))}</b></div></div>${held.map(coinRow).join('') || '<div class="card muted center">Portofolio kosong. Beli koin NPC di tab 📈 Pasar (maks ' + rpShort(coinBuyCap()) + ' per koin).</div>'}`; }
  else { const list = S.coin.list.slice().sort((a, b) => (b.stage === 'rug' ? -1 : coinChg(b)) - (a.stage === 'rug' ? -1 : coinChg(a))); body = `${coinAlertsHTML()}<div class="muted" style="font-size:12px">🔥 Tren — diurutkan perubahan harga. Koin NPC bisa pump, bleed, atau rug: DYOR (versi fiktifnya) 😄</div>${list.map(coinRow).join('')}`; }
  const sc = $('#coinlab') ? $('#mbox').scrollTop : 0;
  modal(`<div id="coinlab">${coinHead()}${coinTabs()}<div id="cbody">${body}</div><div class="row end"><button class="btn sec" id="back">← Seru</button>${closeBtn()}</div></div>`, true); if (sc) $('#mbox').scrollTop = sc; bindClose(); coinBind();
}
function coinBind() {
  const msg = t => { const m = $('#cmsg'); if (m) m.textContent = t; };
  $('#back').onclick = openSeru; $$('[data-ct]').forEach(b => b.onclick = () => { coinUi.sel = null; openCoinLab(b.dataset.ct); }); $$('[data-cv]').forEach(b => b.onclick = () => { SFX.click(); openCoinLab(null, b.dataset.cv); });
  const cb = $('#cback'); if (cb) cb.onclick = () => { coinUi.sel = null; openCoinLab(); }; const ca = $('#calc'); if (ca) ca.onclick = () => { S.coin.alerts = []; openCoinLab(); };
  const c = coinUi.sel ? coinById(coinUi.sel) : null;
  if (c) {
    $$('[data-cb]').forEach(b => b.onclick = () => { const cap = coinBuyCap() - c.pos.cost, v = b.dataset.cb === 'max' ? Math.floor(Math.min(cap, S.cash) / 10000) * 10000 : +b.dataset.cb, r = coinBuy(c.id, v); if (r === 'ok') openCoinLab(); else { SFX.err(); msg(r === 'cash' ? 'Kas kurang.' : r === 'cap' ? 'Batas posisi per koin tercapai.' : 'Gagal.'); } });
    $$('[data-cs]').forEach(b => b.onclick = () => { if (coinSell(c.id, +b.dataset.cs) !== 'x') openCoinLab(); });
    $$('[data-cp]').forEach(b => b.onclick = () => { const r = coinPost(c.id, b.dataset.cp); if (r === 'ok') openCoinLab(); else { SFX.err(); msg(r === 'pay' ? 'Kas/💎 kurang.' : 'Tunggu cooldown.'); } });
    const lk = $('[data-clock]'); if (lk) lk.onclick = () => { const d = diaDisc(CN().lockDia); if (S.diamonds < d) return SFX.err(); S.diamonds -= d; S.stats.diaSpent += d; c.lock = CN().lockTicks; SFX.ok(); save(); openCoinLab(); };
  }
  if (coinUi.tab === 'buat' && !c) {
    const f = coinUi.form, rd = () => { f.name = $('#cfn').value; f.tick = $('#cft').value.toUpperCase().replace(/[^A-Z]/g, ''); f.desc = $('#cfd').value; };
    ['#cfn', '#cft', '#cfd'].forEach(s => { $(s).oninput = () => { rd(); if (s === '#cft') $(s).value = f.tick; const h = $('#chint'); if (h) h.innerHTML = coinHealthy(f.name + ' ' + f.desc) ? '🩺 <b>Tema kesehatan terdeteksi</b> → sinergi apotek: sentimen dasar +14%' : 'Tips: kata bertema obat/sehat/jamu/apotek memberi sinergi apotek.'; }; $(s).onchange = rd; });
    $$('[data-lm]').forEach(b => b.onclick = () => { rd(); f.mode = b.dataset.lm; openCoinLab(); });
    $$('[data-lp]').forEach(b => b.onclick = () => { rd(); f.logo = { ...CN().presets[+b.dataset.lp] }; openCoinLab(); });
    const setL = (k, v) => { rd(); f.logo = Object.assign({ ...(f.logo || CN().presets[0]) }, { [k]: v }); openCoinLab(); };
    $$('[data-ls]').forEach(b => b.onclick = () => setL('shape', b.dataset.ls)); $$('[data-lc]').forEach(b => b.onclick = () => setL('bg', b.dataset.lc)); $$('[data-li]').forEach(b => b.onclick = () => setL('ico', b.dataset.li));
    $$('[data-ld]').forEach(b => b.onclick = () => { rd(); f.dev = +b.dataset.ld; openCoinLab(); });
    $$('[data-lb]').forEach(b => b.onchange = () => { rd(); const id = b.dataset.lb; f.boost = b.checked ? [...new Set([...f.boost, id])] : f.boost.filter(x => x !== id); openCoinLab(); });
    $('#clk').onchange = () => { rd(); f.lock = $('#clk').checked; openCoinLab(); };
    $('#clg').onclick = () => { rd(); if (!f.logo) f.logo = { ...CN().presets[0] }; const r = coinLaunch({ ...f }); if (r.err) { SFX.err(); return msg('⚠️ ' + r.err); } coinUi.form = { name: '', tick: '', desc: '', logo: null, dev: 0, boost: [], lock: false, mode: 'preset' }; coinUi.sel = r.ok.id; openCoinLab(); };
  }
}
let coinTimer = 0;
function coinStartTimer() { if (coinTimer) return; coinTimer = setInterval(() => { if (!S || !S.coin) return; coinTickAll(1); if ($('#coinlab') && !$('#modal').classList.contains('hidden') && !(coinUi.tab === 'buat' && !coinUi.sel)) openCoinLab(); }, CN().tickMs); }

// ================= v5.4: IDE SERU — Maskot Punai, Cuaca, Racik Obat, Ramuan Langka, Selebriti, Rival Mingguan =================
// ---- Maskot Punai ----
const newPet = () => ({ name: D.pet.name, xp: 0, lv: 1, full: 60, skin: 'hijau', skins: ['hijau'], tapD: '', taps: 0, gifts: 0 });
function petSan(p) { p = Object.assign(newPet(), p && typeof p === 'object' ? p : {}); p.lv = Math.max(1, Math.min(D.pet.maxLv, p.lv | 0)); p.xp = Math.max(0, +p.xp || 0); p.full = Math.max(0, Math.min(100, +p.full || 0)); if (!NAME_RE.test(p.name || '') || String(p.name).length > 14) p.name = D.pet.name; p.skins = [...new Set((Array.isArray(p.skins) ? p.skins : []).concat('hijau'))].filter(id => D.pet.skins.some(s => s.id === id)); if (!p.skins.includes(p.skin)) p.skin = 'hijau'; return p; }
const petFed = () => !!S.pet && S.pet.full >= 20;
const petPat = () => petFed() ? S.pet.lv * D.pet.patPerLv : 0, petSales = () => petFed() ? S.pet.lv * D.pet.salesPerLv : 0;
const eliksirOn = () => !!(S.langka && S.langka.eliksir), eliksirB = k => eliksirOn() ? D.langka.eliksir[k] : 0;
function petXp(n) { const p = S.pet; p.xp += n; while (p.lv < D.pet.maxLv && p.xp >= D.pet.xpNeed(p.lv)) { p.xp -= D.pet.xpNeed(p.lv); p.lv++; const a = D.pet.accs.find(x => x.lv === p.lv); float(1000, 120, `🐦 ${p.name} naik Lv ${p.lv}!${a ? ' ' + a.icon + ' ' + a.name : ''}`, '#2e7d32'); SFX.level(); } if (p.lv >= D.pet.maxLv) p.xp = Math.min(p.xp, D.pet.xpNeed(D.pet.maxLv) - 1); }
function petNewDay() { const p = S.pet; if (!p) return; const fed = p.full >= 20; p.full = Math.max(0, p.full - D.pet.decay); if (fed && p.lv >= 3 && Math.random() < 0.4) { const g = p.lv * 250000; S.cash += g; float(1000, 150, `🐦 ${p.name} membawa hadiah +${rpShort(g)}`, '#2e7d32'); if (Math.random() < D.langka.dropPet) addRare(null, `${p.name} menemukan`); } }
const PET = { x: 1004, y: 170 };
function petColors(sk) { return sk === 'emas' ? { b: '#f2b705', w: '#c98a00', h: '#ffd54f', bl: '#ffe082' } : sk === 'pelangi' ? { b: '#26a69a', w: '#7e57c2', h: '#ec407a', bl: '#fff176' } : { b: '#7cb342', w: '#558b2f', h: '#b0bec5', bl: '#dce775' }; }
function drawPetBird(g, x, y, t, p, small) {
  const c = petColors(p.skin), s = small ? 1.7 : 1, hop = small ? 0 : Math.max(0, Math.sin(t * 1.3)) ** 14 * 9, bob = Math.sin(t * 3) * 0.8, fed = p.full >= 20, blink = Math.sin(t * 0.9) > 0.96;
  g.save(); g.translate(x, y - hop); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(0, hop + 1, 15, 4, 0, 0, 7); g.fill();
  g.strokeStyle = '#ef9a9a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-4, -6); g.lineTo(-4, 0); g.moveTo(5, -6); g.lineTo(5, 0); g.stroke();
  if (p.lv >= 7) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(3, -17 + bob, 17, 13, 0, 0, 7); g.fill(); }
  g.fillStyle = c.b; g.beginPath(); g.moveTo(10, -12 + bob); g.quadraticCurveTo(26, -8, 24, 2); g.quadraticCurveTo(14, -3, 8, -8); g.fill();
  g.fillStyle = c.b; g.beginPath(); g.ellipse(2, -16 + bob, 14, 11, -0.1, 0, 7); g.fill();
  g.fillStyle = c.bl; g.beginPath(); g.ellipse(-4, -13 + bob, 8, 8, 0, 0, 7); g.fill();
  g.fillStyle = c.w; g.beginPath(); g.ellipse(7, -17 + bob, 8, 5.5, 0.35, 0, 7); g.fill();
  g.fillStyle = c.h; g.beginPath(); g.arc(-9, -28 + bob, 8, 0, 7); g.fill();
  g.fillStyle = '#ffb74d'; g.beginPath(); g.moveTo(-16, -28 + bob); g.lineTo(-23, -26 + bob); g.lineTo(-16, -24 + bob); g.fill();
  if (blink || !fed) { g.strokeStyle = '#263238'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-14, -29 + bob); g.lineTo(-10, -29 + bob); g.stroke(); } else { g.fillStyle = '#fff'; g.beginPath(); g.arc(-12, -29 + bob, 2.7, 0, 7); g.fill(); g.fillStyle = '#263238'; g.beginPath(); g.arc(-12.5, -29 + bob, 1.6, 0, 7); g.fill(); }
  g.restore();
  const ex = (a, ax, ay, sz) => emoji(g, a, x + ax * s, y - hop + ay * s, sz * s);
  if (p.lv >= 3) ex('🎓', -9, -41 + bob, 15); if (p.lv >= 5) ex('🩺', -2, -10 + bob, 13); if (p.lv >= 10) ex('👑', -9, -43 + bob, 14);
  if (p.skin === 'pelangi') ex('✨', 14, -34 + Math.sin(t * 4) * 2, 11);
}
function drawPetScene(list) {
  if (!S.pet) return; list.push({ y: COUNTER.y1 + 6, f: () => { const t = performance.now() / 1000, p = S.pet; drawPetBird(ctx, PET.x, PET.y, t, p); if (!petFed()) { rr(ctx, PET.x - 20, PET.y - 62, 40, 20, 10, 'rgba(255,255,255,.92)', '#ef6c00', 1.5); emoji(ctx, '🍽️', PET.x, PET.y - 52, 13); } else if (Math.sin(t * 0.4) > 0.985) emoji(ctx, '💚', PET.x - 4, PET.y - 56, 14); } });
}
function petTap(p) { if (!S.pet || p.x < PET.x - 30 || p.x > PET.x + 30 || p.y < PET.y - 52 || p.y > PET.y + 8) return false; SFX.pop(); openPet(); return true; }
function openPet() {
  const p = S.pet, need = p.lv >= D.pet.maxLv ? 1 : D.pet.xpNeed(p.lv), pays = {}, d = wibDate(); if (p.tapD !== d) { p.tapD = d; p.taps = 0; }
  const foods = D.pet.foods.map(f => `<button class="btn small" data-pf="${f.id}" ${S.cash < f.cash ? 'disabled' : ''}>${f.icon} ${f.name}<small>${rpShort(f.cash)} · +${f.xp} XP · kenyang +${f.full}</small></button>`).join('');
  D.pet.skins.forEach(s => { if (!p.skins.includes(s.id) && s.dia) pays['sk_' + s.id] = { dia: s.dia, ok: () => { p.skins.push(s.id); p.skin = s.id; } }; });
  const sk = D.pet.skins.map(s => p.skins.includes(s.id) ? `<button class="btn small ${p.skin === s.id ? '' : 'sec'}" data-psk="${s.id}">${s.name}${p.skin === s.id ? ' ✓' : ''}</button>` : s.dia ? `<span class="row" style="gap:4px">${s.name} ${diaBtn('sk_' + s.id, s.dia)}</span>` : `<span class="muted" style="font-size:12px">🔒 ${s.name} (selesaikan Ramuan Langka)</span>`).join(' ');
  const cv = document.createElement('canvas'); cv.width = 130; cv.height = 110; drawPetBird(cv.getContext('2d'), 66, 98, 0, p, true);
  modal(`<h2>🐦 Maskot ${esc(p.name)} <span class="muted" style="font-size:14px">Lv ${p.lv}/${D.pet.maxLv}</span></h2><div class="row top"><img class="petimg" src="${cv.toDataURL()}" alt=""><div style="flex:1">
    <div class="muted" style="font-size:12px">XP ${p.lv >= D.pet.maxLv ? 'MAKS' : Math.floor(p.xp) + ' / ' + need}</div><div class="hbar wide"><div style="width:${p.lv >= D.pet.maxLv ? 100 : p.xp / need * 100}%;background:#7cb342"></div></div>
    <div class="muted" style="font-size:12px;margin-top:4px">Kenyang ${Math.round(p.full)}%</div><div class="hbar wide"><div style="width:${p.full}%;background:${p.full >= 20 ? '#fb8c00' : '#d84343'}"></div></div>
    <div class="card small">Bonus saat kenyang ≥20%: 😌 kesabaran pelanggan <b>+${Math.round(p.lv * D.pet.patPerLv * 100)}%</b> · 💰 kas penjualan <b>+${(p.lv * D.pet.salesPerLv * 100).toFixed(1)}%</b>${p.lv >= 3 ? ' · 🎁 kadang membawa hadiah kas tiap hari' : ''}. Kenyang turun ${D.pet.decay}% tiap hari game.</div></div></div>
    <div class="card"><b>🍴 Beri makan</b> (kas saja)<div class="cposts">${foods}</div><div class="row" style="margin-top:6px"><button class="btn small sec" id="ppet" ${p.taps >= D.pet.tapMax ? 'disabled' : ''}>🤚 Elus (${D.pet.tapMax - p.taps} sisa hari ini) +3 XP</button><input id="pnm" maxlength="14" value="${esc(p.name)}" style="width:130px"><button class="btn small sec" id="pnr">✏️ Ganti nama</button></div></div>
    <div class="card"><b>🎀 Kostum</b> ${D.pet.accs.map(a => `<span class="ptag ${p.lv >= a.lv ? 'ok' : ''}">${a.icon} ${a.name} ${p.lv >= a.lv ? '✓' : '🔒 Lv ' + a.lv}</span>`).join(' ')}<div style="margin-top:6px"><b>Warna:</b> ${sk}</div></div><div class="row end"><button class="btn sec" id="back">← Seru</button>${closeBtn()}</div>`, true);
  Object.values(pays).forEach(h => h.after = openPet); bindPay(pays); bindClose(); $('#back').onclick = openSeru;
  $$('[data-pf]').forEach(b => b.onclick = () => { const f = D.pet.foods.find(x => x.id === b.dataset.pf); if (S.cash < f.cash) return SFX.err(); S.cash -= f.cash; p.full = Math.min(100, p.full + f.full); petXp(f.xp); SFX.ok(); save(); openPet(); });
  $('#ppet').onclick = () => { if (p.taps >= D.pet.tapMax) return; p.taps++; petXp(3); SFX.pop(); save(); openPet(); };
  $$('[data-psk]').forEach(b => b.onclick = () => { p.skin = b.dataset.psk; save(); openPet(); });
  $('#pnr').onclick = () => { const v = $('#pnm').value.trim(); if (!NAME_RE.test(v) || v.length > 14 || cleanText(v) !== v) return SFX.err(); p.name = v; save(); openPet(); };
}
// ---- Cuaca & musim ----
function weatherFor(dayNo) {
  const d = wibDate(), m = +d.slice(5, 7), mix = D.weatherMix[m >= 10 || m <= 3 ? 'hujan' : 'kemarau'], seed = ((S.wseed | 0) + dayNo * 7919) >>> 0, R = lcg(seed); R(); const tot = Object.values(mix).reduce((a, b) => a + b, 0); let r = R() * tot;
  for (const [k, v] of Object.entries(mix)) { if ((r -= v) < 0) return k; } return 'cerah';
}
const wetDay = () => !!day && (day.weather === 'hujan' || day.weather === 'badai');
function weatherTip(w) { return { cerah: 'Hari normal. Cocok promosi apa saja.', mendung: 'Sedikit flu mulai muncul. Siapkan vitamin & obat flu.', hujan: 'Keluhan flu naik, pengunjung sedikit turun. Stok obat flu & vitamin!', badai: 'Banjir pesanan antar online (×1,6) tapi toko sepi (−18%). Siapkan armada & stok!', panas: 'Minuman dingin & skincare laris. Cek kulkas!' }[w] || ''; }
function openWeather() {
  const days = [0, 1, 2, 3, 4].map(i => { const w = i === 0 ? day.weather : weatherFor(S.day + i), W = D.weather[w]; return `<div class="card center wcard ${i === 0 ? 'today' : ''}"><small>${i === 0 ? 'Hari ini' : '+' + i + ' hari'}</small><div style="font-size:38px">${W.icon}</div><b>${W.name.split('—')[0]}</b><small>${weatherTip(w).split('.')[0]}</small></div>`; }).join('');
  const m = +wibDate().slice(5, 7), ses = m >= 10 || m <= 3 ? '🌧️ Musim hujan (Okt–Mar): hujan & badai lebih sering' : '☀️ Musim kemarau (Apr–Sep): cerah & panas lebih sering';
  modal(`<h2>🌦️ Cuaca & Musim</h2><div class="card small">${ses}. ${seasons().map(s => s.icon + ' ' + s.name).join(' · ')}</div><div class="wgrid">${days}</div><div class="card"><b>${D.weather[day.weather].icon} Hari ini:</b> ${weatherTip(day.weather)}<br><span class="muted" style="font-size:13px">Pengaruh: pengunjung ×${D.weather[day.weather].traffic} · keluhan flu +${Math.round(D.weather[day.weather].sw * 100)}%${D.weather[day.weather].mp ? ` · pesanan online ×${D.weather[day.weather].mp}` : ''}. Prakiraan 5 hari akurat — pakai untuk menyiapkan stok.</span></div><div class="row end"><button class="btn sec" id="back">← Seru</button>${closeBtn()}</div>`, true); $('#back').onclick = openSeru; bindClose();
}
function drawWeatherFx(now) {
  const w = day && day.weather; if (!w || w === 'cerah') return; const t = now / 1000, strip = locStyle().env ? [0, TOP, W, ENV_GY - TOP] : null, front = [84, 560, 768, 94], regs = strip ? [strip, front] : [front];
  if (w === 'mendung' || w === 'hujan' || w === 'badai') { ctx.fillStyle = w === 'badai' ? 'rgba(30,40,70,.2)' : w === 'hujan' ? 'rgba(60,80,100,.12)' : 'rgba(90,100,110,.09)'; regs.forEach(r => ctx.fillRect(r[0], r[1], r[2], r[3])); }
  if (w === 'panas') { ctx.fillStyle = 'rgba(255,180,60,.08)'; regs.forEach(r => ctx.fillRect(r[0], r[1], r[2], r[3])); const gl = ctx.createRadialGradient(W - 90, TOP + 6, 4, W - 90, TOP + 6, 120); gl.addColorStop(0, 'rgba(255,240,150,.5)'); gl.addColorStop(1, 'rgba(255,240,150,0)'); if (strip) { ctx.save(); ctx.beginPath(); ctx.rect(...strip); ctx.clip(); ctx.fillStyle = gl; ctx.fillRect(W - 220, TOP, 220, 100); ctx.restore(); } return; }
  if (w === 'hujan' || w === 'badai') {
    ctx.save(); ctx.beginPath(); regs.forEach(r => ctx.rect(...r)); ctx.clip(); ctx.strokeStyle = w === 'badai' ? 'rgba(200,215,255,.8)' : 'rgba(225,238,255,.75)'; ctx.lineWidth = w === 'badai' ? 1.8 : 1.3; const n = w === 'badai' ? 70 : 42;
    ctx.beginPath(); for (let i = 0; i < n; i++) { const sp = 260 + (i % 5) * 60, x = (i * 97 + (w === 'badai' ? t * 140 : t * 40)) % (W + 40) - 20, y = ((t * sp + i * 53) % 190) - 20; const yy = regs.length > 1 && i % 2 ? 560 + (y % 94) : strip ? TOP + (y % strip[3]) : 560 + (y % 94); ctx.moveTo(x, yy); ctx.lineTo(x - (w === 'badai' ? 9 : 4), yy + 11); } ctx.stroke();
    if (w === 'badai') { const ph = t % 9; if (ph < 0.32 && Math.sin(ph * 40) > -0.2) { ctx.fillStyle = `rgba(255,255,255,${(0.5 * (1 - ph / 0.32)).toFixed(2)})`; regs.forEach(r => ctx.fillRect(r[0], r[1], r[2], r[3])); if (strip) { ctx.strokeStyle = 'rgba(255,245,170,.95)'; ctx.lineWidth = 3; ctx.beginPath(); const bx = 300 + Math.floor(t / 9) % 5 * 170; ctx.moveTo(bx, TOP); ctx.lineTo(bx - 10, TOP + 30); ctx.lineTo(bx + 4, TOP + 36); ctx.lineTo(bx - 8, TOP + 66); ctx.stroke(); } } }
    ctx.restore();
  }
}
// ---- Racik Obat (mini-game) + Ramuan Langka ----
const newRacik = () => ({ d: 0, done: [], wd: '', wn: 0, best: 0, total: 0 });
function racikSan(r) { r = Object.assign(newRacik(), r && typeof r === 'object' ? r : {}); r.done = Array.isArray(r.done) ? r.done.slice(0, 6) : []; return r; }
const newLangka = () => ({ have: {}, ch: 0, eliksir: false, drops: 0 });
function langkaSan(l) { l = Object.assign(newLangka(), l && typeof l === 'object' ? l : {}); l.have = Object.assign({}, l.have); D.langka.items.forEach(it => { l.have[it.id] = Math.max(0, l.have[it.id] | 0); }); l.ch = Math.max(0, Math.min(D.langka.chapters.length, l.ch | 0)); l.eliksir = !!l.eliksir; return l; }
function addRare(id, why) {
  const L = S.langka; if (L.ch >= D.langka.chapters.length) return null; const chap = D.langka.chapters[L.ch], needy = Object.keys(chap.need).filter(k => (L.have[k] | 0) < chap.need[k]);
  const it = id || (needy.length && Math.random() < 0.75 ? pick(needy) : pick(D.langka.items).id), def = D.langka.items.find(x => x.id === it); L.have[it]++; L.drops++; float(640, 230, `${def.icon} ${why ? why + ': ' : ''}${def.name} +1 (Ramuan Langka)`, '#7b1fa2'); SFX.chime(); return def;
}
const racikList = () => { const R = D.racik.recipes, base = (S.day * 3) % R.length; return [0, 1, 2].map(i => R[(base + i) % R.length]); };
function racikCheck() { if (S.racik.d !== S.day) { S.racik.d = S.day; S.racik.done = []; } const d = wibDate(); if (S.racik.wd !== d) { S.racik.wd = d; S.racik.wn = 0; } }
const racikReward = st => Math.round((D.racik.base + D.racik.perLvl * S.level) * [0, 0.4, 0.75, 1.2][st] / 1000) * 1000;
function openRacik() {
  racikCheck(); const left = Math.max(0, D.racik.perDay - S.racik.done.length), wl = 12 - S.racik.wn;
  modal(`<h2>🧪 Racik Obat</h2><div class="card small">Pesanan racikan harian dari pelanggan setia: tuang bahan saat penanda di <b>zona hijau</b>, lalu <b>aduk cepat</b>! Hadiah kas + XP; bintang tinggi kadang memberi <b>bahan Ramuan Langka</b>. Biaya bahan ${rpShort(D.racik.cost)}/racikan. Hari ini sisa ${left} pesanan (maks 12 racikan/hari nyata: sisa ${Math.max(0, wl)}). <span class="muted">Edukasi hiburan — bukan resep medis.</span></div>
    ${racikList().map(r => { const done = S.racik.done.includes(r.id); return `<div class="card row ${done ? 'got' : ''}"><span style="font-size:36px">${r.icon}</span><div style="flex:1"><b>${r.name}</b><br><span class="muted" style="font-size:13px">${r.desc} · ${r.ing.join(' ')}</span><br><span class="muted" style="font-size:12px">Hadiah: ★ ${rpShort(racikReward(1))} · ★★ ${rpShort(racikReward(2))} · ★★★ ${rpShort(racikReward(3))}</span></div>${done ? '<span class="ptag ok">✓ Selesai</span>' : `<button class="btn" data-rr="${r.id}" ${S.cash < D.racik.cost || wl <= 0 ? 'disabled' : ''}>🥣 Racik</button>`}</div>`; }).join('')}
    <div class="muted" style="font-size:12px">Rekor: ${S.racik.best}★ rata-rata · total racikan ${S.racik.total}</div><div class="row end"><button class="btn sec" id="back">← Seru</button>${closeBtn()}</div>`, true); $('#back').onclick = openSeru; bindClose(); $$('[data-rr]').forEach(b => b.onclick = () => racikPlay(b.dataset.rr));
}
let racikRaf = 0, racikTok = 0;
function racikPlay(rid) {
  racikCheck(); const r = D.racik.recipes.find(x => x.id === rid); if (!r || S.racik.done.includes(rid) || S.cash < D.racik.cost || S.racik.wn >= 12) return SFX.err(); S.cash -= D.racik.cost; S.racik.done.push(rid); S.racik.wn++; S.racik.total++; save();
  const tok = ++racikTok; const st = { step: 0, scores: [], zone: rnd(0.25, 0.75), t0: performance.now(), stir: 0, stirT: 0, mode: 'pour', res: null };
  const render = () => { modal(`<div id="racik"><h2>🥣 ${r.name}</h2><div class="rmortar"><span class="rbowl">🥣</span><span class="ring">${r.ing.map((e, i) => `<span class="${i < st.scores.length ? 'in' : i === st.step ? 'now' : ''}">${e}</span>`).join('')}</span></div>
      ${st.mode === 'pour' ? `<div class="muted center">Tuang ${r.ing[st.step]} saat penanda di zona hijau!</div><div class="rbar"><div class="rzone" style="left:${(st.zone - D.racik.zone / 2) * 100}%;width:${D.racik.zone * 100}%"></div><div class="rmark" id="rmark"></div></div><button class="btn big" id="rpour">${r.ing[st.step]} Tuang! <small>(spasi)</small></button>`
      : st.mode === 'stir' ? `<div class="muted center">Aduk cepat! Ketuk tombol sebanyak mungkin (${D.racik.stirNeed[S.level >= 20 ? 2 : S.level >= 8 ? 1 : 0]}+ untuk sempurna)</div><div class="hbar wide"><div id="rstirbar" style="width:0%;background:#fb8c00"></div></div><button class="btn big gold" id="rstir">🥄 ADUK! <small>(spasi)</small></button><div id="rtime" class="muted center"></div>`
      : `<div class="card center"><div style="font-size:54px">${'⭐'.repeat(st.res.stars) || '💨'}${'☆'.repeat(3 - st.res.stars)}</div><b>${st.res.stars ? ['', 'Lumayan!', 'Bagus!', 'SEMPURNA!'][st.res.stars] : 'Gosong… bahan terbuang.'}</b><br>Akurasi ${Math.round(st.res.avg * 100)}%<br>${st.res.cash ? `Hadiah <b class="price">${rp(st.res.cash)}</b> · +${st.res.xp} XP` : ''}${st.res.drop ? `<br>🌿 Bahan langka: <b>${st.res.drop}</b>!` : ''}</div><div class="row end"><button class="btn sec" id="rmore">← Daftar racikan</button>${closeBtn()}</div>`}</div>`); bindClose(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if ($('#rmore')) $('#rmore').onclick = openRacik; };
  const pour = () => { if (st.mode !== 'pour') return; const m = markPos(), d = Math.abs(m - st.zone), half = D.racik.zone / 2, acc = d <= half ? 1 - d / half * 0.3 : Math.max(0, 0.7 - (d - half) * 2.2); st.scores.push(acc); SFX[acc > 0.7 ? 'pop' : 'err'](); st.step++; st.zone = rnd(0.2, 0.8); st.t0 = performance.now(); if (st.step >= r.ing.length) { st.mode = 'stir'; st.stirT = performance.now(); } render(); };
  const sp = () => D.racik.speed[Math.min(2, st.step)] * (1 + Math.min(0.3, S.level * 0.01)), markPos = () => { const t = (performance.now() - st.t0) / 1000 * sp() * 0.9, f = t % 2; return f < 1 ? f : 2 - f; };
  const need = D.racik.stirNeed[S.level >= 20 ? 2 : S.level >= 8 ? 1 : 0];
  const finish = () => { const stirAcc = Math.min(1, st.stir / need), all = st.scores.concat(stirAcc), avg = all.reduce((a, b) => a + b, 0) / all.length, stars = avg >= 0.78 ? 3 : avg >= 0.55 ? 2 : avg >= 0.32 ? 1 : 0; let cash = 0, xp = 0, drop = '';
    if (stars) { cash = racikReward(stars); xp = 12 * stars; S.cash += cash; addXP(xp); if (stars === 3) changeRep(1); if (Math.random() < D.langka.dropRacik[stars - 1]) { const k = addRare(null, 'Racikan'); drop = k ? k.icon + ' ' + k.name : ''; } }
    S.racik.best = Math.max(S.racik.best, +(all.length ? stars : 0)); st.res = { stars, avg, cash, xp, drop }; st.mode = 'done'; cancelAnimationFrame(racikRaf); SFX[stars ? 'level' : 'err'](); save(); render(); };
  render();
  const loop = () => { if (!$('#racik')) return; const mk = $('#rmark'); if (mk && st.mode === 'pour') mk.style.left = (markPos() * 100) + '%'; if (st.mode === 'stir') { const left = 4 - (performance.now() - st.stirT) / 1000, bar = $('#rstirbar'); if (bar) bar.style.width = Math.min(100, st.stir / need * 100) + '%'; const tm = $('#rtime'); if (tm) tm.textContent = `⏱️ ${Math.max(0, left).toFixed(1)} dtk · ${st.stir} ketukan`; if (left <= 0) return finish(); } racikRaf = requestAnimationFrame(loop); };
  racikRaf = requestAnimationFrame(loop);
  const onk = e => { if (!$('#racik') || tok !== racikTok) return document.removeEventListener('keydown', onk); if (e.code === 'Space') { e.preventDefault(); if (st.mode === 'pour') pour(); else if (st.mode === 'stir') { st.stir++; } } };
  document.addEventListener('keydown', onk); document.addEventListener('keyup', e => { if (e.code === 'Space' && $('#racik')) e.preventDefault(); });
  const onc = e => { if (tok !== racikTok || !$('#racik')) return $('#mbox').removeEventListener('click', onc); const b = e.target.closest('button'); if (!b) return; if (b.id === 'rpour') pour(); else if (b.id === 'rstir') st.stir++; }; $('#mbox').addEventListener('click', onc);
}
function openLangka() {
  const L = S.langka, Q = D.langka, ch = Q.chapters[L.ch], items = Q.items.map(i => `<span class="ptag ${L.have[i.id] ? 'ok' : ''}">${i.icon} ${i.name} ×${L.have[i.id]}</span>`).join(' ');
  if (!ch) { modal(`<h2>🌿 Ramuan Langka</h2><div class="card center"><div style="font-size:60px">🧪✨</div><b>Eliksir Punai telah diracik!</b><br>${Q.mbah} tersenyum: "Apotekmu kini diberkati."<br><span class="muted">Bonus permanen: kas penjualan +${Q.eliksir.sales * 100}% · kesabaran pelanggan +${Q.eliksir.patience * 100}% · Punai Pelangi terbuka.</span></div><div class="card small">Sisa bahan: ${items}</div><div class="row end"><button class="btn sec" id="back">← Seru</button>${closeBtn()}</div>`); $('#back').onclick = openSeru; return bindClose(); }
  const ok = Object.entries(ch.need).every(([k, n]) => L.have[k] >= n), mult = 1 + S.level / 10;
  modal(`<h2>🌿 Ramuan Langka <span class="muted" style="font-size:14px">· Bab ${ch.n}/${Q.chapters.length}</span></h2><div class="card"><div class="row top"><div style="font-size:44px">👵</div><div><b>${ch.title}</b><br><i>${ch.story}</i></div></div></div>
    <div class="card"><b>Butuh:</b> ${Object.entries(ch.need).map(([k, n]) => { const d = Q.items.find(i => i.id === k); return `<span class="ptag ${L.have[k] >= n ? 'ok' : ''}">${d.icon} ${d.name} ${Math.min(L.have[k], n)}/${n}</span>`; }).join(' ')}
    <div class="muted" style="font-size:13px;margin-top:4px">Hadiah: ${rpShort(Math.round(ch.cash * mult))} · ${ch.xp} XP · reputasi +${ch.rep}${ch.final ? ' · <b>Eliksir Punai</b> + Punai Pelangi' : ''}. <b>Tanpa 💎.</b></div>
    <div class="row end"><button class="btn gold" id="lsr" ${ok ? '' : 'disabled'}>🌿 ${ch.final ? 'Racik Eliksir Punai' : 'Serahkan bahan'}</button></div></div>
    <div class="card small"><b>Cara dapat bahan:</b> 🧪 Racik Obat bintang ★★–★★★ (35% di ★★★) · 🥊 menang duel rival (pasti dapat) · 🌟 selebriti (25%) · 🐦 hadiah Punai (jarang).<br>Persediaan: ${items}</div><div class="row end"><button class="btn sec" id="back">← Seru</button>${closeBtn()}</div>`, true);
  $('#back').onclick = openSeru; bindClose(); $('#lsr').onclick = () => { if (!ok) return; Object.entries(ch.need).forEach(([k, n]) => { L.have[k] -= n; }); const cash = Math.round(ch.cash * mult); S.cash += cash; addXP(ch.xp); changeRep(ch.rep); L.ch++; if (ch.final) { L.eliksir = true; if (!S.pet.skins.includes('pelangi')) S.pet.skins.push('pelangi'); S.pet.skin = 'pelangi'; float(640, 280, '🧪✨ ELIKSIR PUNAI! Bonus permanen aktif', '#7b1fa2'); } SFX.level(); save(); cloudSave(); modal(`<div class="cer"><div class="conf">${'✨🌿🌙🐉'.repeat(5).split('').filter(c => c.trim()).map((c, i) => `<span style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.15}s">${c}</span>`).join('')}</div><h2>${ch.final ? '🧪 Eliksir Punai!' : '🌿 Bab ' + ch.n + ' selesai!'}</h2><div class="card center">${rp(cash)} + ${ch.xp} XP<br>${ch.final ? 'Punai-mu kini berwarna pelangi!' : 'Bab berikutnya menanti…'}</div><div class="row end"><button class="btn" id="lnx">Lanjut</button></div></div>`); $('#lnx').onclick = openLangka; };
}
// ---- Selebriti & VIP misterius ----
const newCeleb = () => ({ cards: {}, got: [], seen: 0 });
function celebSan(c) { c = Object.assign(newCeleb(), c && typeof c === 'object' ? c : {}); const cd = {}; D.celebs.forEach(x => { if (c.cards && c.cards[x.id] > 0) cd[x.id] = Math.min(999, c.cards[x.id] | 0); }); c.cards = cd; c.got = (Array.isArray(c.got) ? c.got : []).filter(n => D.celebRules.albumRewards.some(r => r.n === n)); return c; }
function celebSpawn() {
  const n0 = customers.length; spawnCustomer('shop'); if (customers.length <= n0) { day.celebAt = day.t + 8; return; } const c = customers[customers.length - 1], bag = D.celebs.flatMap(x => Array(4 - x.rare).fill(x)), def = pick(bag);
  Object.assign(c, { celeb: def.id, vip: false, sultan: false, maxPatience: 32 + mod('patience') * 5, toPick: rint(3, 5) }); float(150, 560, '🕶️ Pelanggan misterius masuk…', '#6a1b9a'); SFX.chime();
}
function celebReveal(c, total, unhappy) {
  const def = D.celebs.find(x => x.id === c.celeb); if (!def) return; const R = D.celebRules, first = !(S.celeb.cards[def.id] > 0); S.celeb.cards[def.id] = (S.celeb.cards[def.id] | 0) + 1; c.celeb = '';
  if (unhappy) { setTimeout(() => modal(`<h2>😕 ${def.icon} ${esc(def.name)} kecewa</h2><div class="card center">Itu ${esc(def.name)} (${def.job})! Sayang pelayanannya kurang pas — tidak ada tip kali ini.</div><div class="row end">${closeBtn()}</div>`), 300); S.celeb.cards[def.id]--; if (!S.celeb.cards[def.id]) delete S.celeb.cards[def.id]; bindCloseLater(); return; }
  const tip = Math.round((R.tipBase + R.tipPerLvl * S.level + total * R.mult) * (1 + (def.rare - 1) * 0.5) + (first ? R.first : 0)); S.cash += tip; changeRep(R.rep); addXP(R.xp); let drop = ''; if (Math.random() < D.langka.dropCeleb) { const it = addRare(null, def.name); drop = it ? it.icon + ' ' + it.name : ''; }
  const nOwn = Object.keys(S.celeb.cards).length, rw = R.albumRewards.find(r => nOwn >= r.n && !S.celeb.got.includes(r.n)); let extra = ''; if (rw) { S.celeb.got.push(rw.n); S.cash += rw.cash; addXP(rw.xp); extra = `<div class="card center">🏆 Album ${rw.n} selebriti: <b>${rw.title}</b>! +${rp(rw.cash)} · +${rw.xp} XP</div>`; }
  SFX.level(); save(); setTimeout(() => { modal(`<div class="cer"><div class="conf">${'🌟✨🎉'.repeat(6).split('').filter(x => x.trim()).map((x, i) => `<span style="left:${(i * 41) % 100}%;animation-delay:${(i % 7) * 0.12}s">${x}</span>`).join('')}</div><h2>🌟 Itu ${esc(def.name)}!</h2><div class="card center"><div style="font-size:64px">${def.icon}</div><b>${esc(def.name)}</b> · ${def.job}<br><span class="muted">${'⭐'.repeat(4 - def.rare)} ${first ? '🆕 Kartu baru di album!' : 'Kartu ke-' + S.celeb.cards[def.id]}</span><br>Tip + belanja <b class="price">${rp(tip)}</b> · reputasi +${R.rep} · +${R.xp} XP${drop ? `<br>🌿 Hadiah bahan langka: ${drop}` : ''}</div>${extra}<div class="row end"><button class="btn sec" id="alb">📸 Album</button><button class="btn" id="x">Lanjut</button></div></div>`); bindClose(); $('#alb').onclick = openCelebAlbum; }, 350);
}
function bindCloseLater() { setTimeout(bindClose, 400); }
function openCelebAlbum() {
  const C = S.celeb, n = Object.keys(C.cards).length, R = D.celebRules;
  modal(`<h2>📸 Album Selebriti <span class="muted" style="font-size:14px">${n}/${D.celebs.length}</span></h2><div class="card small">Pelanggan berkacamata hitam 🕶️ yang membawa "?" adalah <b>VIP misterius</b>. Layani dengan baik (tanpa barang ED, promo diterapkan) → ia membuka penyamaran, memberi tip besar & kartu koleksi.</div>
    <div class="celg">${D.celebs.map(d => { const k = C.cards[d.id] | 0; return `<div class="card center celc ${k ? 'got' : ''}"><div style="font-size:42px;${k ? '' : 'filter:grayscale(1) brightness(.4)'}">${k ? d.icon : '❓'}</div><b>${k ? esc(d.name) : '???'}</b><small>${k ? d.job + ' · ×' + k : 'belum bertemu'}</small><small>${'⭐'.repeat(4 - d.rare)}</small></div>`; }).join('')}</div>
    <div class="card small">${R.albumRewards.map(r => `<span class="ptag ${C.got.includes(r.n) ? 'ok' : ''}">${r.n} kartu → ${rpShort(r.cash)} · ${r.title}${C.got.includes(r.n) ? ' ✓' : ''}</span>`).join(' ')}</div><div class="row end"><button class="btn sec" id="back">← Seru</button>${closeBtn()}</div>`, true); $('#back').onclick = openSeru; bindClose();
}
// ---- Rival mingguan ----
const newRival = () => ({ wk: -1, cur: null, wins: 0, losses: 0, gains: [], last: null, unseen: false });
function rivalSan(r) { r = Object.assign(newRival(), r && typeof r === 'object' ? r : {}); r.gains = (Array.isArray(r.gains) ? r.gains : []).slice(-4); return r; }
const rivalBoss = () => D.rival.bosses[Math.max(0, S.rival.wk) % D.rival.bosses.length];
const rivalGot = () => S.rival.cur ? Math.max(0, S.stats.totalOmset - S.rival.cur.base) : 0;
function rivalStart(wk) {
  const R = S.rival, g = R.gains, avg = g.length ? g.reduce((a, b) => a + b, 0) / g.length : (200000 + 120000 * S.level) * 7; R.wk = wk;
  R.cur = { boss: rivalBoss().id, start: S.day, base: S.stats.totalOmset, target: Math.round(avg * rnd(0.93, 1.22) * (1 + Math.min(0.3, R.wins * 0.03)) / 1000) * 1000, promo: false, peek: false };
}
function rivalNewDay() {
  if (!S.rival) return; const wk = Math.floor((S.day - 1) / D.rival.days); if (!S.rival.cur) return rivalStart(Math.max(0, wk));
  if (wk !== S.rival.wk) { const R = S.rival, c = R.cur, got = rivalGot(), win = got >= c.target, boss = D.rival.bosses.find(b => b.id === c.boss); R.gains.push(got); if (R.gains.length > 4) R.gains.shift();
    const reward = win ? Math.round(c.target * D.rival.winMult / 1000) * 1000 : 0; if (win) { R.wins++; S.cash += reward; addXP(D.rival.winXp); changeRep(2); addRare(null, 'Hadiah duel'); } else R.losses++;
    R.last = { boss: c.boss, got, target: c.target, win, reward, day: S.day, line: pick(win ? boss.lose : boss.win) }; R.unseen = true; rivalStart(wk); save(); setTimeout(() => { if ($('#modal').classList.contains('hidden')) showRivalResult(); }, 900); }
}
const bossPic = {};
function bossPortrait(b) { if (!bossPic[b.id]) { const cv = document.createElement('canvas'); cv.width = 84; cv.height = 112; const L = b.id === 'rat' ? P.make('spg', { uniform: b.uniform }) : Object.assign(P.make('bapak_kantor'), { tie: b.uniform, glasses: b.id === 'gun' }); P.draw(cv.getContext('2d'), L, 42, 108, 0, false, { size: 1.5 }); bossPic[b.id] = cv.toDataURL(); } return bossPic[b.id]; }
function showRivalResult() { const r = S.rival.last; if (!r) return; S.rival.unseen = false; const b = D.rival.bosses.find(x => x.id === r.boss);
  modal(`<div class="cer">${r.win ? `<div class="conf">${'🏆🎉✨🥇'.repeat(5).split('').filter(c => c.trim()).map((c, i) => `<span style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.15}s">${c}</span>`).join('')}</div>` : ''}<h2>🥊 Duel Mingguan: ${r.win ? 'KAMU MENANG!' : 'Kalah tipis…'}</h2><div class="row top"><img class="petimg" src="${bossPortrait(b)}" alt=""><div style="flex:1"><b>${b.name}</b> · ${b.shop}<br><i>"${r.line}"</i><div class="vs"><div><small>Kamu</small><b>${rpShort(r.got)}</b></div><div>vs</div><div><small>${b.name.split(' ')[0]}</small><b>${rpShort(r.target)}</b></div></div></div></div>
    <div class="card center">${r.win ? `🏆 Hadiah ${rp(r.reward)} · +${D.rival.winXp} XP · reputasi +2 · 🌿 bahan langka!` : 'Tidak ada hukuman — minggu depan ada rematch. Pakai siasat & jaga stok!'}</div><div class="row end"><button class="btn sec" id="rv">🥊 Lihat rival</button><button class="btn" id="x">Lanjut</button></div></div>`); bindClose(); $('#rv').onclick = openRival; }
function openRival() {
  const R = S.rival, c = R.cur; if (!c) rivalNewDay(); const b = D.rival.bosses.find(x => x.id === R.cur.boss), got = rivalGot(), t = R.cur.target, dleft = Math.max(0, R.cur.start + D.rival.days - S.day), pace = Math.min(1, ((S.day - R.cur.start) + day.t / day.len) / D.rival.days), rv = t * pace, pays = {}, pm = D.rival.siasat[0], pc = Math.round(pm.cashLvl * S.level / 1000) * 1000 + 500000, ic = Math.round(D.rival.siasat[1].cashLvl * S.level / 1000) * 1000 + 200000;
  R.unseen = false; const meter = (v, mx, col) => `<div class="hbar wide"><div style="width:${Math.min(100, v / mx * 100)}%;background:${col}"></div></div>`; const mxv = Math.max(t, got) * 1.05;
  modal(`<h2>🥊 Rival Mingguan <span class="muted" style="font-size:14px">· menang ${R.wins} · kalah ${R.losses}</span></h2><div class="row top"><img class="petimg" src="${bossPortrait(b)}" alt=""><div style="flex:1"><b style="font-size:19px">${b.name}</b> <span class="ptag">${b.style}</span><br><span class="muted">${b.shop}</span><br><i>"${b.taunt[(S.day + R.wk) % b.taunt.length]}"</i></div></div>
    <div class="card"><b>Duel omset minggu ini</b> · sisa <b>${dleft}</b> hari<div class="muted" style="font-size:12px;margin-top:4px">Kamu: <b>${rpShort(got)}</b></div>${meter(got, mxv, '#0b7a5a')}<div class="muted" style="font-size:12px;margin-top:4px">${b.name.split(' ')[0]}: <b>${R.cur.peek ? rpShort(rv) + ' (target ' + rpShort(t) + ')' : '???'}</b></div>${meter(R.cur.peek ? rv : t * pace * 0.9, mxv, '#d84343')}
    <div class="muted" style="font-size:12px">${R.cur.peek ? (got >= t ? '✅ Targetmu sudah terlampaui!' : `Kurang ${rpShort(Math.max(0, t - got))} lagi untuk menang.`) : 'Target rival tersembunyi — pakai 🕵️ Intip untuk melihatnya.'} Hadiah menang ≈ ${rpShort(Math.round(t * D.rival.winMult))} + bahan langka.</div></div>
    <div class="card"><b>🎯 Siasat</b> (kas)<div class="cposts"><button class="btn small" data-rs="promo" ${R.cur.promo || S.cash < pc ? 'disabled' : ''}>${pm.icon} ${pm.name} ${rpShort(pc)}<small>${R.cur.promo ? 'aktif ✓' : pm.desc}</small></button><button class="btn small" data-rs="intip" ${R.cur.peek || S.cash < ic ? 'disabled' : ''}>${D.rival.siasat[1].icon} ${D.rival.siasat[1].name} ${rpShort(ic)}<small>${R.cur.peek ? 'terbuka ✓' : D.rival.siasat[1].desc}</small></button></div></div>
    <div class="muted" style="font-size:12px">Omset dihitung dari penjualan yang kamu layani (semua toko). Target rival menyesuaikan performa mingguanmu. Tidak ada hukuman jika kalah; tidak ada 💎.</div><div class="row end"><button class="btn sec" id="back">← Seru</button>${closeBtn()}</div>`, true); $('#back').onclick = openSeru; bindClose();
  $$('[data-rs]').forEach(x => x.onclick = () => { const k = x.dataset.rs, cost = k === 'promo' ? pc : ic; if (S.cash < cost) return SFX.err(); S.cash -= cost; R.cur[k === 'promo' ? 'promo' : 'peek'] = true; SFX.ok(); save(); openRival(); });
}
// ---- hub Seru ----
function seruBadge() { return (S.rival && S.rival.unseen ? 1 : 0) + (S.coin ? S.coin.alerts.filter(a => !a.seen).length : 0); }
function openSeru() {
  racikCheck(); const left = Math.max(0, D.racik.perDay - S.racik.done.length), ch = D.langka.chapters[S.langka.ch], n = Object.keys(S.celeb.cards).length, R = S.rival, dl = R.cur ? Math.max(0, R.cur.start + D.rival.days - S.day) : 0, ca = S.coin.alerts.filter(a => !a.seen).length;
  S.seen54 = true; modal(`<h2>🎪 Seru-seruan</h2><div class="card small">Hiburan tambahan untuk apotekmu — semua <b>fiksi</b>, imbalan kas/XP saja (tanpa 💎 gratis).</div><div class="hubg">
    ${hubCard('🪙', 'Meme Coin Lab', 'Simulasi fiksi PumpPasar — buat & luncurkan koin', 'coin', ca || '')}
    ${hubCard('🐦', `Maskot ${esc(S.pet.name)}`, `Lv ${S.pet.lv} · kenyang ${Math.round(S.pet.full)}%`, 'pet', petFed() ? '' : '🍽️')}
    ${hubCard(D.weather[day.weather].icon, 'Cuaca & Musim', `Besok ${D.weather[weatherFor(S.day + 1)].icon} · lusa ${D.weather[weatherFor(S.day + 2)].icon}`, 'wx')}
    ${hubCard('🧪', 'Racik Obat', `Mini-game · sisa ${left} pesanan`, 'racik', left || '')}
    ${hubCard('🌿', 'Ramuan Langka', ch ? `Bab ${ch.n}/6 · ${ch.title}` : 'Tamat — Eliksir Punai ✨', 'langka')}
    ${hubCard('📸', 'Album Selebriti', `${n}/${D.celebs.length} kartu · cari VIP berkacamata 🕶️`, 'celeb')}
    ${hubCard('🥊', 'Rival Mingguan', R.cur ? `vs ${rivalBoss().name} · sisa ${dl} hari` : '—', 'rival', R.unseen ? '!' : '')}</div><div class="row end">${closeBtn()}</div>`); bindClose();
  $$('[data-hub]').forEach(b => b.onclick = () => { SFX.click(); ({ coin: () => { S.coin.alerts.forEach(a => a.seen = 1); openCoinLab('pasar', null); }, pet: openPet, wx: openWeather, racik: openRacik, langka: openLangka, celeb: openCelebAlbum, rival: () => (R.unseen && R.last ? showRivalResult() : openRival()) })[b.dataset.hub](); });
}
// ---- pendapatan online pasif untuk cabang yang tidak dimainkan ----
function passOnline(r) { const u = D.market.plats.filter(p => S.level >= p.lvl).length; if (!u) return r; const on = Math.round(r.rev * 0.04 * u * rnd(0.85, 1.15)); r.on = on; r.rev += on; r.gross += on * 0.28; r.profit += Math.round(on * 0.28); return r; }


// ================= v5.5: LOOP AMAN, PINDAH CABANG MULUS, CABANG OTOMATIS (MANAJER + STAF), ADMIN ONLINE, APING PARALEL, INSTAL APLIKASI =================
const LOOPERR = { n: 0, seen: {} };
function loopErr(e) { // satu error di frame TIDAK lagi menghentikan game (dulu requestAnimationFrame berikutnya tidak pernah terpanggil → freeze)
  LOOPERR.n++; const k = String(e && e.message || e).slice(0, 120); if (!LOOPERR.seen[k]) { LOOPERR.seen[k] = 1; console.error('[loop]', e); }
  try { if (!Array.isArray(customers)) customers = []; if (!Array.isArray(floats)) floats = []; } catch (_) {}
}
function spritePrune() { if (spriteCache.size > 140) { let n = spriteCache.size - 100; for (const k of spriteCache.keys()) { spriteCache.delete(k); if (--n <= 0) break; } } }
function tourHide() { const t = $('#tour'); if (t && !t.classList.contains('hidden')) { t.classList.add('hidden'); } }
// ---------- toko & otomatisasi ----------
const storeObj = id => (id === HQ().cur ? S : HQ().stores[id]) || null;
function brStaffN(id) { const b = HQ().br[id], st = storeObj(id); if (!b) return 0; return (b.staff55 | 0) + (st && st.spg ? st.spg.length : 0) + (st && st.kas ? Object.keys(st.kas.st || {}).length : 0); }
function brAuto(id) {
  const b = HQ().br[id]; if (!b) return { on: false, why: '—' }; const mgr = b.mgr && D.managers.find(m => m.id === b.mgr.tier), staff = brStaffN(id);
  return { on: !!mgr && staff > 0, mgr, staff, why: !mgr && !staff ? 'butuh manajer + staf' : !mgr ? 'butuh manajer' : !staff ? 'butuh staf' : '' };
}
const autoLbl = id => { const a = brAuto(id); return a.on ? '🤖 jalan otomatis' : '⛔ tutup saat ditinggal · ' + a.why; };
const mpAdminOf = id => { const st = storeObj(id); const a = st && st.mp && st.mp.admin; return a ? D.mpAdmin.find(x => x.id === a.tier) || null : null; };
function passOnline55(id, r) { const ad = mpAdminOf(id); if (!ad) return Object.assign({}, r, { on: 0 }); const r2 = passOnline(Object.assign({}, r)); if (ad.boost && r2.on) { const ex = Math.round(r2.on * (ad.boost - 1)); r2.on += ex; r2.rev += ex; r2.gross += ex * 0.28; r2.profit += Math.round(ex * 0.28); } return r2; }
function brWages55(id) { const b = HQ().br[id]; if (!b) return 0; const m = b.mgr && D.managers.find(x => x.id === b.mgr.tier), ad = mpAdminOf(id); return (m ? m.salary : 0) + (b.staff55 | 0) * D.auto55.staffWage + (ad ? ad.salary : 0); }
storeSim = function (id) { // simulasi agregat 1 hari untuk toko yang ditinggal (tanpa render). Gaji manajer/staf dipotong terpisah (brWages55).
  const H = HQ(), loc = locById(id), b = H.br[id], a = brAuto(id), mgr = a.mgr;
  const season = loc.season && loc.season.months.includes(new Date().getMonth() + 1) ? loc.season.mult : 1, st = H.stores[id];
  const shelfF = st ? 0.7 + 0.04 * (st.shelves || 4) + 0.05 * ((st.merch || []).length) + 0.03 * ((st.spg || []).length) + 0.04 * Math.max(0, ((st.kas && st.kas.n) || 1) - 1) : 1;
  const cust = loc.foot * (1 + 0.08 * b.up.fas) * (1 + mktBonus()) * season * shelfF * rnd(0.88, 1.12);
  const basket = loc.basket * (1 + 0.08 * b.up.stok);
  const eff = (mgr ? mgr.skill : 0) * (1 + D.auto55.staffBoost * Math.min(D.auto55.staffMax, a.staff)) * (1 + 0.05 * b.up.tim) * (0.9 + 0.2 * H.morale / 100) * (1 + (vipOn() ? D.vip.branchBonus : 0));
  const rev = a.on ? Math.round(cust * basket * eff) : 0, gross = rev * D.branchRules.marginAuto, rent = b.own ? 0 : loc.rent;
  return { rev, gross, rent, sal: 0, profit: Math.round(gross - rent), cust: a.on ? Math.round(cust) : 0, noMgr: !mgr, off: !a.on, why: a.why };
};
const BG = { acc: 0 };
function bgTick(dt) { // cabang yang ditinggal jalan LIVE selama pemain online (tick agregat ±2 dtk, tanpa render)
  if (!day || day.ended || !S.hq) return; BG.acc += dt; if (BG.acc < D.auto55.tickSec) return; const step = BG.acc; BG.acc = 0;
  const H = HQ(), f = step / day.len; day.bg = day.bg || {}; day.bgInc = day.bgInc || {}; day.bgProf = day.bgProf || {};
  for (const id of Object.keys(H.br)) {
    if (id === H.cur || !H.br[id].open) continue; if ((day.man && day.man[id] || 0) + (day.bg[id] || 0) >= 1) continue;
    const a = brAuto(id); if (!a.on) continue;
    const r = passOnline55(id, storeSim(id)), rev = r.rev * f, prof = (r.gross - r.rent) * f;
    day.bg[id] = (day.bg[id] || 0) + f; day.bgInc[id] = (day.bgInc[id] || 0) + rev; day.bgProf[id] = (day.bgProf[id] || 0) + prof; S.cash += prof;
  }
}
passiveDay = function (rep, offline) {
  const H = HQ(); let wages = 0;
  Object.keys(H.br).forEach(id => {
    if (!H.br[id].open) return; const man = offline ? (id === H.cur ? 1 : 0) : Math.min(1, (day && day.man && day.man[id]) || (id === H.cur ? 1 : 0));
    const bgF = offline ? 0 : (day && day.bg && day.bg[id]) || 0, bgI = offline ? 0 : (day && day.bgInc && day.bgInc[id]) || 0, bgP = offline ? 0 : (day && day.bgProf && day.bgProf[id]) || 0;
    const f = Math.max(0, 1 - man - bgF), a = brAuto(id); wages += brWages55(id);
    let r = { rev: 0, gross: 0, rent: 0, sal: 0, profit: 0, on: 0 };
    if (f >= 0.02) { if (a.on) r = passOnline55(id, scaleSim(storeSim(id), f)); else { const rent = Math.round(rentOf(id) * f); r = { rev: 0, gross: 0, rent, sal: 0, profit: -rent, on: 0 }; } }
    if (f < 0.02 && !bgI) return;
    S.cash += r.profit; const tRev = r.rev + bgI, tP = r.profit + bgP;
    brRecordDay(id, tRev, tP, offline ? 'off' + (H.offN = (H.offN || 0) + 1) : S.day); plAdd('rev', 'Cabang (otomatis)', tRev); plAdd('exp', 'HPP & sewa cabang', tRev - tP);
    rep.lines.push(a.on || bgI ? `${locById(id).icon} ${esc(storeName(id))} 🤖 otomatis: omset ${rpShort(tRev)}${r.on ? ` (🛒 online ${rpShort(r.on)})` : ''} · laba ${tP >= 0 ? '' : '−'}${rpShort(Math.abs(tP))}` : `${locById(id).icon} ${esc(storeName(id))}: ⛔ tutup saat ditinggal (${a.why}) · sewa −${rpShort(r.rent)}`); rep.passive += tP;
    if (tP > 0) H.weekly.cnt.branchDay++;
  });
  if (wages) { S.cash -= wages; plAdd('exp', 'Gaji manajer, staf & admin online', wages); rep.lines.push(`👔 Gaji manajer, staf & admin online: −${rpShort(wages)}`); rep.passive -= wages; }
  D.biz.forEach(def => { const r = bizDaily(def); if (!r) return; S.cash += r.net; plAdd('rev', 'Bisnis sampingan', r.inc); plAdd('exp', 'Operasional bisnis', r.up + (r.incident ? r.up * 4 : 0)); rep.passive += r.net;
    rep.lines.push(`${def.icon} ${def.name}: ${r.net >= 0 ? '+' : '−'}${rpShort(Math.abs(r.net))}${r.incident ? ' ⚠️ insiden!' : ''}`); });
  const before = invValue(); investTick(0); const after = invValue(); if (before > 0) rep.lines.push(`📈 Portofolio investasi: ${after >= before ? '+' : '−'}${rpShort(Math.abs(after - before))} (nilai ${rpShort(after)})`);
  Object.keys(H.loans).forEach(id => { const L = D.loans.find(x => x.id === id), pr = H.loans[id]; if (!L || !(pr > 0)) return; const i = Math.round(pr * L.rate * (vipOn() ? 1 - D.loanRules.primeDiscount : 1)); S.cash -= i; plAdd('exp', 'Bunga pinjaman', i); rep.lines.push(`🏦 Bunga ${L.name}: −${rpShort(i)}`); });
  Object.keys(H.assets).forEach(id => { H.assets[id].v = Math.round(H.assets[id].v * (1 + D.assetRules.appreciation)); });
  if (H.rnd.cur) { H.rnd.cur.left--; if (H.rnd.cur.left <= 0) { const r = D.rnd.find(x => x.id === H.rnd.cur.id); H.rnd.done.push(r.id); H.rnd.cur = null; syncRnd(S); ensureAllStocks(S); rep.lines.push(`🔬 Riset selesai: <b>${r.name}</b> → produk baru di kategori Inovasi (Upgrade → Atur Rak)`); } }
  ['traffic', 'cost', 'patience', 'slow', 'market'].forEach(k => { H.fx[k].forEach(f => f.left--); H.fx[k] = H.fx[k].filter(f => f.left > 0); });
  H.morale = Math.max(0, H.morale - 3);
};
// ---------- admin pesanan online ----------
const MPA = { acc: 0 };
function mpAdminTick(dt) {
  if (!S.mp || !S.mp.admin || !day || day.ended) return; const ad = mpAdminOf(HQ().cur); if (!ad) return;
  MPA.acc += dt; if (MPA.acc < ad.every) return; MPA.acc = 0;
  let ok = 0; S.mp.o.filter(o => o.s === 'new').forEach(o => { if (mpPack(o) === 'ok') ok++; });
  const n = mpDispatch(S.mp.o.filter(o => o.s === 'packed')); if (n) { float(1040, 250, `${ad.icon} Admin kirim ${n} pesanan online`, '#2fae4a'); if ($('#mbox .mpwrap') && !$('#modal').classList.contains('hidden')) mpRefresh(); }
}
function hireMpAdmin(tier, how) {
  const ad = D.mpAdmin.find(x => x.id === tier); if (!ad || !S.mp) return false;
  if (ad.dia) { const d = diaDisc(ad.dia); if (S.diamonds < d) { SFX.err(); return false; } S.diamonds -= d; S.stats.diaSpent += d; addXP(d * D.diamond.bonusXpPerDia); }
  else { if (S.cash < ad.hire) { SFX.err(); return false; } S.cash -= ad.hire; day.capex += ad.hire; }
  S.mp.admin = { tier, since: S.day, name: uniqueName(baseId(HQ().cur), '', usedNames()) || 'Nadia' }; SFX.level(); float(640, 300, `${ad.icon} ${ad.name} siap memproses pesanan otomatis!`, '#2fae4a'); save(); cloudSave(true); return true;
}
function openMpAdmin() {
  const cur = mpAdminOf(HQ().cur);
  modal(`<h2>👩‍💻 Admin Pesanan Online — ${esc(storeName())}</h2><div class="card small">Tanpa admin, setiap pesanan TokoHijau / TikTak Shop / Shoppa harus kamu <b>proses manual satu per satu</b>. Admin memproses & mengirim <b>semua</b> pesanan otomatis (tanpa batas), termasuk saat kamu di cabang lain.</div>
    ${D.mpAdmin.map(a => `<div class="card row ${a.dia ? 'prem' : ''}"><span style="font-size:34px">${a.icon}</span><div style="flex:1"><b>${a.name}</b> ${cur && cur.id === a.id ? '<span class="ptag ok">BERTUGAS</span>' : ''}${a.dia ? ' <span class="ptag">💎 EKSKLUSIF</span>' : ''}<br><span class="muted" style="font-size:13px">${a.desc}</span></div>${cur && cur.id === a.id ? '' : a.dia ? `<button class="btn gold small" data-mpa="${a.id}" ${S.diamonds >= diaDisc(a.dia) ? '' : 'disabled'}>💎 ${diaDisc(a.dia)}</button>` : `<button class="btn small" data-mpa="${a.id}" ${S.cash >= a.hire ? '' : 'disabled'}>Rekrut ${rp(a.hire)}</button>`}</div>`).join('')}
    ${cur ? '<div class="row"><button class="btn red small" id="mpfire">Berhentikan admin</button></div>' : ''}<div class="row end"><button class="btn sec" id="back">← Pesanan</button>${closeBtn()}</div>`);
  $$('[data-mpa]').forEach(b => b.onclick = () => { if (hireMpAdmin(b.dataset.mpa)) openOnline(); });
  if ($('#mpfire')) $('#mpfire').onclick = () => { if (confirm('Berhentikan admin online?')) { S.mp.admin = null; save(); openMpAdmin(); } };
  $('#back').onclick = () => openOnline(); bindClose();
}
// ---------- APOTEKER + SEMUA APING MELAYANI PARALEL ----------
const AP = { tasks: {}, assign: { slot: {}, list: [] } };
function apWorkers() {
  const own = (S.comp && S.comp.own) || {}, ws = D.companions.filter(d => own[d.id] > 0).map(d => ({ def: d, lv: own[d.id], key: d.id }));
  if (autoKasirOn() && !ws.some(w => w.def.tier >= 2)) ws.push({ def: compDef('senior'), lv: 1, rental: true, key: 'rental' });
  const act = S.comp && S.comp.active; return ws.sort((a, b) => ((b.def.id === act) - (a.def.id === act)) || b.def.tier - a.def.tier);
}
function apAssign() {
  const ws = apWorkers(), out = { slot: {}, list: [] }; if (!ws.length) return out;
  const n = (S.kas && S.kas.n) || 1, free = []; for (let k = 2; k <= n; k++) if (!(S.kas.st || {})[k]) free.push(k);
  ws.forEach((w, i) => { let k = 1; if (i === 0) { const pref = S.kas && S.kas.comp; if (pref > 1 && free.includes(pref)) { k = pref; free.splice(free.indexOf(pref), 1); } } else if (free.length) k = free.shift();
    w.k = k; w.helper = !!out.slot[k]; if (!out.slot[k]) out.slot[k] = w; out.list.push(w); });
  return out;
}
const apSlotOf = k => AP.assign.slot[k] || null;
function apReset() { Object.values(AP.tasks).forEach(t => { if (t && t.c) t.c.compProg = 0; }); AP.tasks = {}; comp.task = null; }
updateCompanion = function (dt) {
  AP.assign = apAssign(); const T = AP.tasks, ws = AP.assign.list, keys = new Set(ws.map(w => w.key));
  Object.keys(T).forEach(k => { if (!keys.has(k)) { if (T[k] && T[k].c) T[k].c.compProg = 0; delete T[k]; } });
  if (!ws.length) { comp.task = null; return; }
  const claimed = new Set(); Object.values(kasRun).forEach(r => { if (r && r.c) claimed.add(r.c); });
  Object.values(T).forEach(tk => { if (tk && tk.c) claimed.add(tk.c); });
  const spd = vipOn() ? 1 - D.vip.comp : 1;
  for (const w of ws) {
    let tk = T[w.key];
    if (tk && !(customers.includes(tk.c) && !tk.c.path.length && tk.c.state === tk.kind)) { tk.c.compProg = 0; claimed.delete(tk.c); tk = T[w.key] = null; }
    if (!tk) {
      const cands = []; const kq = kasirQk(w.k).filter(c => !claimed.has(c))[0]; if (kq) cands.push(kq);
      if (w.def.counter) { const cc = queueOf('counter').filter(c => !c.path.length && !c.escalated && !claimed.has(c))[0]; if (cc) cands.push(cc); }
      if (!cands.length) continue;
      const c = cands.sort((x, y) => y.patience / y.maxPatience - x.patience / x.maxPatience)[0]; claimed.add(c);
      const d = w.def, dur = (c.state === 'kasir' ? compInterval(d, w.lv) * (0.5 + 0.2 * c.items.length) : d.cBase - d.cStep * (w.lv - 1)) * spd;
      tk = T[w.key] = { c, t: 0, dur, kind: c.state };
    }
    tk.t += dt; tk.c.compProg = Math.min(1, tk.t / tk.dur);
    if (tk.t >= tk.dur) { delete T[w.key]; tk.c.compProg = 0; claimed.delete(tk.c); if (tk.kind === 'kasir') compCheckout(tk.c, w); else compServeCounter(tk.c, w); }
  }
  comp.task = T[ws[0].key] || null;
};
function apHelpersAt1() { return AP.assign.list.filter(w => w.k === 1 && w.helper); }
// ---------- panel Manajer & Otomatis ----------
function buyMgr(id, tier, pm) {
  const b = HQ().br[id], m = D.managers.find(x => x.id === tier); if (!b || !m) return false;
  if (m.dia) { const d = diaDisc(m.dia); if (S.diamonds < d) return SFX.err(), false; S.diamonds -= d; S.stats.diaSpent += d; addXP(d * D.diamond.bonusXpPerDia); }
  else if (pm === 'dia') { const d = diaPrice(m.hire); if (S.diamonds < d) return SFX.err(), false; S.diamonds -= d; S.stats.diaSpent += d; addXP(d * D.diamond.bonusXpPerDia); }
  else { const c = cashCost(m.hire); if (S.cash < c) return SFX.err(), false; S.cash -= c; day.capex += c; }
  b.mgr = { tier, name: (b.mgr && b.mgr.name) || uniqueName(baseId(id), 'Apt.', usedNames()) || 'Apt. Bayu' }; SFX.level(); float(640, 300, `👔 ${m.name} bertugas di ${storeName(id)}`, '#1565c0'); save(); cloudSave(true); return true;
}
function buyStaff55(id, pm) {
  const b = HQ().br[id]; if (!b || (b.staff55 | 0) >= D.auto55.staffMax) return false; const cost = D.auto55.staffHire;
  if (pm === 'dia') { const d = diaPrice(cost); if (S.diamonds < d) return SFX.err(), false; S.diamonds -= d; S.stats.diaSpent += d; addXP(d * D.diamond.bonusXpPerDia); }
  else { const c = cashCost(cost); if (S.cash < c) return SFX.err(), false; S.cash -= c; day.capex += c; }
  b.staff55 = (b.staff55 | 0) + 1; SFX.ok(); save(); return true;
}
function openAuto() {
  const H = HQ(), ids = Object.keys(H.br), on = ids.filter(id => brAuto(id).on).length;
  const rows = ids.map(id => {
    const b = H.br[id], a = brAuto(id), o = storeOmset(id), cur = id === H.cur, ad = mpAdminOf(id), sw = brWages55(id);
    const mg = a.mgr ? `<b>${esc(b.mgr.name)}</b> · ${a.mgr.name.replace('Apoteker Manajer ', 'Manajer ')}` : '<b style="color:#d84343">belum ada</b>';
    const mOpts = D.managers.filter(m => !(b.mgr && b.mgr.tier === m.id)).map(m => m.dia ? `<button class="btn gold tiny" data-mg="${id}|${m.id}|dia" ${S.diamonds >= diaDisc(m.dia) ? '' : 'disabled'}>${m.name.replace('Apoteker Manajer ', '')} 💎 ${diaDisc(m.dia)}</button>`
      : `<button class="btn tiny" data-mg="${id}|${m.id}|cash" ${S.cash >= cashCost(m.hire) ? '' : 'disabled'}>${m.name.replace('Apoteker Manajer ', '')} ${rpShort(cashCost(m.hire))}</button><button class="btn gold tiny" data-mg="${id}|${m.id}|dia" ${S.diamonds >= diaPrice(m.hire) ? '' : 'disabled'}>💎 ${diaPrice(m.hire)}</button>`).join('');
    const sOk = (b.staff55 | 0) < D.auto55.staffMax;
    return `<div class="card autoc ${a.on ? 'on' : 'off'}"><div class="row between"><b>${storeIcon(id)} ${esc(storeName(id))}</b><span class="ptag ${a.on ? 'ok' : ''}">${cur ? '📍 sedang kamu mainkan · ' : ''}${a.on ? '🤖 OTOMATIS' : '⛔ TIDAK OTOMATIS — ' + a.why}</span></div>
      <div class="muted" style="font-size:13px">Hari ini <b>${rpShort(o.today)}</b> · bulan ini <b>${rpShort(o.month)}</b> · gaji tim ${rpShort(sw)}/hari</div>
      <div class="arow"><span>👔 Manajer: ${mg}</span><span class="row">${mOpts}</span></div>
      <div class="arow"><span>👷 Staf: <b>${a.staff}</b> <span class="muted">(staf operasional ${b.staff55 | 0}/${D.auto55.staffMax} + SPG/kasir toko)</span></span><span class="row">${sOk ? `<button class="btn tiny" data-st="${id}|cash" ${S.cash >= cashCost(D.auto55.staffHire) ? '' : 'disabled'}>+ Staf ${rpShort(cashCost(D.auto55.staffHire))}</button><button class="btn gold tiny" data-st="${id}|dia" ${S.diamonds >= diaPrice(D.auto55.staffHire) ? '' : 'disabled'}>💎 ${diaPrice(D.auto55.staffHire)}</button>` : '<span class="muted">maks</span>'}${b.staff55 ? `<button class="btn sec tiny" data-stf="${id}">−</button>` : ''}</span></div>
      <div class="arow"><span>🛒 Admin online: ${ad ? '<b>' + ad.name + '</b>' : '<span class="muted">belum (pesanan diproses manual)</span>'}</span>${cur ? '<button class="btn sec tiny" data-mpad="1">Kelola</button>' : '<span class="muted" style="font-size:12px">rekrut saat main di toko ini</span>'}</div>
      ${cur ? '' : `<div class="row end"><button class="btn small gold" data-play="${id}">🎮 Main di sini</button></div>`}</div>`; }).join('');
  modal(`<h2>👔 Manajer & Toko Otomatis <span class="muted" style="font-size:14px">· ${on}/${ids.length} toko otomatis · 💰 ${rp(S.cash)} · 💎 ${S.diamonds.toLocaleString('id-ID')}</span></h2>${teamTabs('auto')}
    <div class="card small">Selama kamu online, <b>setiap toko yang punya MANAJER + minimal 1 STAF berjalan sendiri</b> di latar (omset masuk tiap ±2 detik) — juga toko yang baru kamu tinggalkan saat pindah cabang. Toko tanpa manajer/staf <b>tutup</b> saat ditinggal (sewa tetap jalan). Gaji dipotong saat tutup hari.</div>
    <div class="autog">${rows}</div><div class="row end">${closeBtn()}</div>`, true);
  $$('[data-tt]').forEach(b => b.onclick = () => openSPG(b.dataset.tt));
  $$('[data-mg]').forEach(b => b.onclick = () => { const [id, t, pm] = b.dataset.mg.split('|'); if (buyMgr(id, t, pm)) openAuto(); });
  $$('[data-st]').forEach(b => b.onclick = () => { const [id, pm] = b.dataset.st.split('|'); if (buyStaff55(id, pm)) openAuto(); });
  $$('[data-stf]').forEach(b => b.onclick = () => { const x = HQ().br[b.dataset.stf]; if (x && x.staff55 > 0) { x.staff55--; save(); openAuto(); } });
  $$('[data-mpad]').forEach(b => b.onclick = () => openMpAdmin());
  $$('[data-play]').forEach(b => b.onclick = () => switchStore(b.dataset.play));
  bindClose();
}
// ---------- INSTAL APLIKASI (PWA) ----------
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; installUi(); });
window.addEventListener('appinstalled', () => { deferredInstall = null; localStorage.setItem('asm_installed', '1'); installUi(); float(640, 300, '📲 Aplikasi terpasang!', '#0b7a5a'); });
let canInstallUi = () => !isStandalone();
function installUi() { const b = $('#h-inst'); if (b) b.classList.toggle('hidden', !canInstallUi()); }
async function doInstall() {
  if (deferredInstall) { const ev = deferredInstall; deferredInstall = null; try { ev.prompt(); const r = await ev.userChoice; if (r && r.outcome === 'accepted') { localStorage.setItem('asm_installed', '1'); closeModal(); } } catch (e) {} installUi(); return true; }
  return false;
}
function installPrompt(force, next) {
  if (!canInstallUi()) { if (force) { modal(`<h2>📲 Aplikasi sudah terpasang</h2><p>Kamu sedang memainkan Apotek Sehat Mart sebagai aplikasi. 👍</p><div class="row end"><button class="btn" id="x">OK</button></div>`); bindClose(); return true; } return false; }
  if (!force && (localStorage.getItem('asm_install_never') || sessionStorage.getItem('asm_install_seen'))) return false;
  sessionStorage.setItem('asm_install_seen', '1');
  const ios = isIOS(), native = !!deferredInstall;
  modal(`<div class="instw"><h2>📲 Instal Aplikasi Apotek Sehat Mart</h2><div class="card center"><img src="icons/icon-192.png" width="84" height="84" alt="" style="border-radius:20px"><br>Main <b>layar penuh</b>, buka lebih cepat dari ikon di layar utama, & tetap bisa main <b>offline</b>. Gratis, tanpa Play Store.</div>
    ${native ? '<div class="row center"><button class="btn gold" id="instgo">📲 Instal sekarang</button></div>' : ios ? '<div class="card"><b>iPhone / iPad (Safari):</b><ol><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas ⬆️) di bilah Safari.</li><li>Pilih <b>Tambahkan ke Layar Utama</b> (Add to Home Screen).</li><li>Ketuk <b>Tambah</b>, lalu buka game dari ikon <b>Apotek Mart</b>.</li></ol></div>'
      : '<div class="card"><b>Android (Chrome):</b> ketuk menu <b>⋮</b> → <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>.<br><b>Laptop (Chrome/Edge):</b> klik ikon instal ⊕ di ujung kanan bilah alamat.</div>'}
    <label class="row" style="gap:6px;margin-top:6px"><input type="checkbox" id="instnever"> Jangan ingatkan lagi</label>
    <div class="row end"><button class="btn sec" id="instlater">Nanti</button></div></div>`);
  const fin = () => { if ($('#instnever') && $('#instnever').checked) localStorage.setItem('asm_install_never', '1'); closeModal(); if (next) next(); };
  if ($('#instgo')) $('#instgo').onclick = async () => { if ($('#instnever') && $('#instnever').checked) localStorage.setItem('asm_install_never', '1'); await doInstall(); if (!$('#modal').classList.contains('hidden')) fin(); else if (next) next(); };
  $('#instlater').onclick = fin; return true;
}
homeHint = function (force) { return installPrompt(!!force); };
function installReminder(n) { if (!installPrompt(false, n)) n(); }
// ---------- pengumuman v5.5 ----------
function whatsNew55(n) {
  if (S.seen55) return n(); S.seen55 = true; save();
  modal(`<h2>🆕 Apotek Sehat Mart v5.5</h2><ul class="wn">
    <li>🎪 Tombol <b>Seru</b> sudah bisa dipakai lagi (Meme Coin Lab simulasi, maskot, cuaca, Racik Obat, Ramuan Langka, VIP, Rival).</li>
    <li>📍 <b>Pindah cabang mulus</b> — tidak macet/freeze lagi, pelanggan langsung datang.</li>
    <li>👔 <b>Manajer & Toko Otomatis</b> (menu 👥 Tim): toko dengan <b>manajer + staf</b> jalan sendiri selama kamu online, termasuk cabang yang kamu tinggal.</li>
    <li>🧾 <b>Slot kasir</b> di toolbar: Kasir 2 = Rp50 jt + 100 💎. 🧑‍⚕️ Semua APING & apoteker melayani <b>bersamaan</b>.</li>
    <li>🛒 Pesanan online: tanpa admin diproses <b>manual satu per satu</b>; rekrut <b>Admin Online</b> untuk otomatis.</li>
    <li>🏆 <b>Peringkat Bulanan</b> kembali di toolbar & ☰ Menu. 💎 kini sangat eksklusif: <b>1 💎 ≈ Rp100.000</b>.</li>
    <li>🏎️ Toko Aset Mewah baru: foto katalog studio, tanpa orang. 📲 Tombol <b>Instal Aplikasi</b>.</li></ul>
    ${S.notice55 ? `<div class="demo">${S.notice55}</div>` : ''}<div class="row end"><button class="btn" id="wnok">Mantap ▶</button></div>`);
  $('#wnok').onclick = () => { S.notice55 = null; closeModal(); n(); };
}
function sanitize55(m) {
  if (m.hq && m.hq.br) { let g = 0; Object.values(m.hq.br).forEach(b => { if (b.staff55 === undefined) { b.staff55 = b.mgr ? 1 : 0; if (b.mgr) g++; } b.staff55 = Math.max(0, Math.min(D.auto55.staffMax, b.staff55 | 0)); });
    if (g && !m.seen55) m.notice55 = `🎁 Migrasi v5.5: ${g} toko yang sudah punya manajer mendapat <b>1 staf operasional gratis</b> agar tetap jalan otomatis. Toko tanpa manajer kini tutup saat ditinggal — rekrut manajer di 👥 Tim → 👔 Manajer & Auto.`; }
  if (m.mp && m.mp.admin && !D.mpAdmin.find(a => a.id === m.mp.admin.tier)) m.mp.admin = null;
  return m;
}
function v55Tick(dt) { bgTick(dt); mpAdminTick(dt); }
setTimeout(installUi, 800);


// ================= v5.6: kasus acak tanpa ulang, fitur bertahap, tutorial interaktif singkat, juice =================
const LV56 = { kasir: 3, diamond: 3, rank: 4, online: 5, seru: 6, hq: 8, auto: 8, coin: 10, lux: 12, hq_ringkas: 8, hq_cabang: 8, hq_event: 8, hq_keuangan: 10, hq_usaha: 12, hq_ipo: 18 };
const NAME56 = { kasir: '🧾 Slot Kasir', diamond: '💎 Toko 💎', rank: '🏆 Peringkat Bulanan', online: '🛒 Pesanan Online', seru: '🎪 Seru', hq: '🏛️ Cabang & HQ', auto: '👔 Manajer & Auto', coin: '🪙 Meme Coin Lab', lux: '🏎️ Aset Mewah', hq_keuangan: '💰 Investasi HQ', hq_usaha: '🏭 Usaha & Program', hq_ipo: '📈 IPO & Saham', hq_event: '🎪 Event & Tender' };
function unlocked56(k) { return !S || S.ul56all || (S.level | 0) >= (LV56[k] || 0); }
function lockMsg56(k) { SFX.err(); modal(`<h2>🔒 ${NAME56[k] || 'Fitur'} terkunci</h2><p>Terbuka di <b>Level ${LV56[k]}</b> (sekarang Lv ${S.level}). Layani pelanggan dengan baik untuk naik level — fokus dulu ke kasir, resep & stok ya! 🙂</p><p class="muted">Pemain berpengalaman? Centang <b>🔓 Tampilkan semua fitur</b> di ☰ Lainnya.</p><div class="row end"><button class="btn" id="x">Oke</button></div>`); bindClose(); }
function gate56(k, f) { return function (...a) { if (!unlocked56(k)) return lockMsg56(k); return f.apply(this, a); }; }
openKasirs = gate56('kasir', openKasirs); openOnline = gate56('online', openOnline); openHQ = gate56('hq', openHQ); openSeru = gate56('seru', openSeru);
openLeaderboard = gate56('rank', openLeaderboard); openDiamond = gate56('diamond', openDiamond); openLux = gate56('lux', openLux); openCoinLab = gate56('coin', openCoinLab); openAuto = gate56('auto', openAuto);
function applyToolbar56() {
  const nf = S.newf56 || [];
  $$('#toolbar [data-lv]').forEach(b => { const k = b.dataset.lv, on = unlocked56(k); b.classList.toggle('hidden56', !on); b.classList.toggle('newf', on && nf.includes(k)); });
}
$$('#toolbar button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.lv; if (k && S && S.newf56 && S.newf56.includes(k)) { S.newf56 = S.newf56.filter(x => x !== k); applyToolbar56(); } }, true));
function onLevel56(l0, l1) {
  if (S.ul56all) return; const got = Object.keys(LV56).filter(k => LV56[k] > l0 && LV56[k] <= l1 && NAME56[k] && k !== 'hq_ringkas' && k !== 'hq_cabang');
  if (!got.length) return; S.newf56 = [...new Set([...(S.newf56 || []), ...got])];
  setTimeout(() => { float(640, 250, '🔓 Fitur baru terbuka!', '#6a1b9a'); toast56(`🔓 Fitur baru: <b>${got.map(k => NAME56[k]).join(', ')}</b> — cek tombol yang berkedip ✨`, 7000); }, 900);
  SFX.chime(); applyToolbar56(); save();
}
const addXPOld56 = addXP;
addXP = function (n) { const l0 = S.level; addXPOld56(n); if (S.level > l0) { confetti56(); onLevel56(l0, S.level); } };
// ---- menu ☰ Lainnya ----
function menuGrid56() {
  const T = [['seru', '🎪', 'Seru'], ['coin', '🪙', 'Meme Coin Lab'], ['lux', '🏎️', 'Aset Mewah'], ['profil', '👤', 'Profil & Prestasi'], ['rank', '🏆', 'Peringkat Bulanan'], ['auto', '👔', 'Manajer & Auto'], ['hq', '🏛️', 'Cabang & HQ'], ['online', '🛒', 'Pesanan Online'], ['kasir', '🧾', 'Slot Kasir'], ['diamond', '💎', 'Toko 💎'], ['tut', '🎓', 'Ulangi tutorial'], ['help', '❓', 'Bantuan']];
  if (canInstallUi()) T.push(['inst', '📲', 'Instal Aplikasi']);
  return `<div class="m56grid">${T.map(([k, i, n]) => { const lk = LV56[k] && !unlocked56(k); return `<button class="m56 ${lk ? 'lk' : ''}" data-m56="${k}"><span>${i}</span><b>${n}</b>${lk ? `<small>🔒 Lv ${LV56[k]}</small>` : ''}</button>`; }).join('')}</div>
    <label class="row" style="gap:6px;margin:2px 0 8px;justify-content:flex-start"><input type="checkbox" id="ul56" ${S.ul56all ? 'checked' : ''}> 🔓 Tampilkan semua fitur sekarang (untuk pemain berpengalaman)</label>`;
}
function bindMenuGrid56() {
  $$('[data-m56]').forEach(b => b.onclick = () => { SFX.click(); const k = b.dataset.m56, tb = $(`#toolbar [data-act="${k}"]`);
    if (tb) return tb.onclick();
    ({ lux: () => openLux(), profil: () => openProfilHub(), auto: () => openAuto(), coin: () => openCoinLab('pasar', null), tut: () => { closeModal(); tutStart56(true); }, help: () => openHelp(), inst: () => installPrompt(true) })[k]();
  });
  const u = $('#ul56'); if (u) u.onchange = () => { S.ul56all = u.checked; S.newf56 = []; save(); applyToolbar56(); openMenu(); };
}
// ---- kasus: mudah dulu, acak, tidak cepat berulang ----
function caseLv56() { return S.level < 3 ? 1 : S.level < 7 ? 2 : 3; }
function pickCase56(pool) {
  const maxLv = caseLv56(), cats = unlockedCats();
  const avail = c => !c.need || c.need.every(slot => slot.some(id => { const p = prodById[id]; return p && (p.cat === 'obat' || cats.includes(p.cat)); }));
  let ok = pool.filter(c => (c.lv || 1) <= maxLv && avail(c)); if (ok.length < 4) ok = pool.filter(avail); if (!ok.length) ok = pool;
  if (!Array.isArray(S.recent56)) S.recent56 = [];
  const key = c => c.k || c.r || c.who, uniq = new Set(ok.map(key)), mem = Math.min(45, Math.floor(uniq.size * 0.75)), recent = new Set(S.recent56.slice(-mem));
  let fresh = ok.filter(c => !recent.has(key(c))); if (!fresh.length) fresh = ok;
  const c = pick(fresh); S.recent56.push(key(c)); if (S.recent56.length > 80) S.recent56 = S.recent56.slice(-80); return c;
}
// ---- popup lebih sedikit di awal ----
const first56 = () => !S.ul56all && S.day <= 1 && (S.totalServed | 0) < 8;
const tutorialOld56 = tutorial;
tutorial = function (next) {
  if (S.tutorialDone && S.notice) return tutorialOld56(next);
  modal(`<h2>🏪 Selamat datang di ${esc(S.apotekName || 'apotekmu')}!</h2><div class="card center wel56"><div class="big56">🧾 → 📄 → 📦 → 👥</div>Layani pembeli di <b>Kasir</b>, bantu pasien di <b>Meja Apoteker</b>, isi <b>Stok</b>, lalu rekrut <b>Tim</b>.<br>Fitur lain terbuka pelan-pelan seiring naik level 🔓</div>
    <div class="disc">Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.</div>
    <div class="row end"><button class="btn sec" id="tskip56">Lewati tutorial</button><button class="btn" id="st">Mulai main ▶</button></div>`);
  const go = skip => { S.tutorialDone = true; S.notice = null; S.tut56 = skip ? 99 : 0; audio(); SFX.chime(); closeModal(); if (!skip) setTimeout(() => tutStart56(), 900); if (next) next(); };
  $('#st').onclick = () => go(false); $('#tskip56').onclick = () => go(true);
};
const loginRewardOld56 = loginReward;
loginReward = function (next) {
  if (!first56()) return loginRewardOld56(next);
  const today = wibDate(); if (S.login.last !== today) { const r = D.loginRewards[0] || {}; S.login = { last: today, streak: 1, best: Math.max(S.login.best || 0, 1) }; S.cash += r.cash || 0; save(); if (r.cash) setTimeout(() => float(640, 240, `📅 Hadiah login hari ke-1: +${rp(r.cash)}`, '#0b7a5a'), 4000); }
  next();
};
installReminder = function (n) { // popup instal maks. 1x per 3 hari; selain itu cukup toast kecil
  const last = +localStorage.getItem('asm_install_last') || 0;
  if (first56() || S.wn56now || Date.now() - last < 3 * 864e5) { setTimeout(installToast56, first56() ? 20000 : 6000); return n(); }
  if (installPrompt(false, n)) localStorage.setItem('asm_install_last', String(Date.now())); else n();
};
function installToast56() { if (!canInstallUi() || localStorage.getItem('asm_install_never') || sessionStorage.getItem('asm_install_seen')) return; sessionStorage.setItem('asm_install_seen', '1'); toast56('📲 Bisa diinstal jadi aplikasi — ketuk <b>📲 Instal</b> di kanan atas.', 9000); }
function toast56(html, ms = 5000) {
  let t = $('#toast56'); if (!t) { t = document.createElement('div'); t.id = 'toast56'; $('#game').appendChild(t); }
  const d = document.createElement('div'); d.className = 't56'; d.innerHTML = html; t.appendChild(d); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, ms);
}
function whatsNew56(n) {
  if (S.seen56 !== false) return n(); S.seen56 = true; save();
  modal(`<h2>🆕 v5.6 — Lebih simpel & lebih seru!</h2>${S.notice55 ? `<div class="demo">${S.notice55}</div>` : ''}<ul class="wn">
    <li>📄💬 <b>${D.caseNew56} kasus baru</b> resep & keluhan yang lucu (total ${D.caseCount56}), acak & jarang berulang.</li>
    <li>🔥 <b>Combo pelayanan</b>: layani dengan baik berturut-turut → bonus kas, efek & XP.</li>
    <li>🧭 Toolbar ringkas: <b>📦 Stok</b> langsung di bawah; Aset Mewah & Profil pindah ke <b>☰ Lainnya</b>.</li>
    <li>📲 Aplikasi terinstal kini lebih andal dibuka — juga saat offline.</li>
    <li>🔓 Semua fitur lamamu tetap terbuka. Pemain baru membukanya bertahap per level.</li></ul>
    <div class="row end"><button class="btn" id="wnok">Mantap!</button></div>`);
  S.notice55 = null; S.wn56now = true; $('#wnok').onclick = () => { closeModal(); n(); };
}
function sanitize56(m, osv) {
  if (osv && osv !== '5.6') { m.seen56 = false; m.ul56all = true; m.tut56 = 99; m.seen55 = true; }
  m.tut56 = typeof m.tut56 === 'number' ? m.tut56 : 99; m.ul56all = !!m.ul56all; m.recent56 = Array.isArray(m.recent56) ? m.recent56.slice(-80) : []; m.newf56 = Array.isArray(m.newf56) ? m.newf56 : [];
  return m;
}
// ---- tutorial interaktif singkat (bisa dilewati) ----
const TB56 = { served: 0, cases: 0, stok: false, tim: false, t0: 0 };
const TUT56 = [
  { text: '👋 Pelanggan sedang belanja. Saat mereka antre, <b>ketuk KASIR</b> 🧾 lalu scan barangnya.', at: { x: KASIR.x + 120, y: KASIR.y0 }, done: () => S.totalServed > TB56.served },
  { text: '📄 Ada pasien di <b>MEJA APOTEKER</b>? Ketuk mejanya, lalu tarik obat yang tepat ke keranjang. Kasus berbahaya → <b>🏥 Rujuk</b>.', at: { x: COUNTER.x + 140, y: COUNTER.y0 + 10 }, done: () => TB56.cases > 0, auto: 75 },
  { text: '📦 Barang mulai habis? Ketuk <b>📦 Stok</b> untuk belanja. Rak penuh = pembeli senang!', el: '#toolbar [data-act="stok"]', done: () => TB56.stok },
  { text: '👥 Kewalahan? Di <b>👥 Tim</b> kamu bisa rekrut <b>Apoteker Pendamping</b> yang melayani kasir otomatis.', el: '#toolbar [data-act="spg"]', done: () => TB56.tim }
];
function tutStart56(restart) { if (restart) S.tut56 = 0; if (S.tut56 >= TUT56.length) return; TB56.served = S.totalServed; TB56.cases = 0; TB56.stok = false; TB56.tim = false; TB56.t0 = performance.now(); save(); tutRender56(); }
function tutEnd56(skip) {
  S.tut56 = 99; const c = $('#coach56'); if (c) c.remove();
  if (!skip) { S.cash += 250000; confetti56(); SFX.level(); float(640, 260, '🎓 Tutorial selesai! +Rp250.000', '#7b1fa2'); toast56('🎓 Mantap! Sekarang kamu siap. Fitur baru akan terbuka saat naik level 🔓', 6000); }
  save();
}
function tutNext56() { S.tut56++; SFX.pop(); TB56.t0 = performance.now(); TB56.served = S.totalServed; TB56.cases = 0; if (S.tut56 >= TUT56.length) return tutEnd56(false); save(); tutRender56(); }
function tutRender56() {
  const st = TUT56[S.tut56]; if (!st) return; let c = $('#coach56');
  if (!c) { c = document.createElement('div'); c.id = 'coach56'; $('#game').appendChild(c); }
  c.innerHTML = `<div class="ring56"></div><div class="tip56"><div class="st56">Langkah ${S.tut56 + 1}/${TUT56.length}</div><div>${st.text}</div><div class="row end"><button class="btn sec small" id="tq56">Lewati tutorial</button><button class="btn small" id="tn56">Lanjut ▶</button></div></div>`;
  $('#tq56').onclick = () => tutEnd56(true); $('#tn56').onclick = tutNext56; tutPos56();
}
function tutPos56() {
  const c = $('#coach56'), st = TUT56[S.tut56]; if (!c || !st) return; const g = $('#game').getBoundingClientRect(), sc = g.width / W; let x, y;
  if (st.el) { const el = $(st.el); if (!el || el.offsetParent === null) { x = 640; y = 650; } else { const r = el.getBoundingClientRect(); x = (r.left - g.left + r.width / 2) / sc; y = (r.top - g.top) / sc; } }
  else { x = st.at.x; y = st.at.y; }
  const ring = c.querySelector('.ring56'), tip = c.querySelector('.tip56');
  ring.style.left = (x / W * 100) + '%'; ring.style.top = (y / H * 100) + '%';
  const tx = Math.max(10, Math.min(W - 400, x - 380)), ty = st.el ? y - 175 : Math.min(H - 190, y + 40);
  tip.style.left = (tx / W * 100) + '%'; tip.style.top = (ty / H * 100) + '%';
  c.classList.toggle('hid', !$('#modal').classList.contains('hidden'));
}
function tutTick56() {
  if (!(S.tut56 < TUT56.length) || !$('#coach56')) return; const st = TUT56[S.tut56];
  if (st.done()) return tutNext56(); if (st.auto && performance.now() - TB56.t0 > st.auto * 1000 && $('#modal').classList.contains('hidden')) return tutNext56();
  tutPos56();
}
const openStockOld56 = openStock; openStock = function (...a) { TB56.stok = true; return openStockOld56.apply(this, a); };
const openSPGOld56 = openSPG; openSPG = function (...a) { TB56.tim = true; return openSPGOld56.apply(this, a); };
// ---- petunjuk jelas untuk pemain baru ----
let hint56T = 0;
function hintTick56() {
  let h = $('#hint56'); if (!h) { h = document.createElement('div'); h.id = 'hint56'; $('#game').appendChild(h); }
  let msg = '';
  if (S.level < 8 && !S.ul56all && S.tut56 >= TUT56.length && $('#modal').classList.contains('hidden') && !paused) {
    const noAuto = !(apWorkers().length);
    if ((customers || []).some(c => c.state === 'counter')) msg = '📄 Pasien menunggu di <b>Meja Apoteker</b> — ketuk mejanya';
    else if (noAuto && (customers || []).some(c => c.state === 'kasir')) msg = '🧾 Ada antrean — ketuk <b>Kasir</b> untuk melayani';
    else if (D.products.filter(p => unlockedCats().includes(p.cat) && p.cat !== 'keras' && S.stock[p.id] && qty(p.id) <= 0).length >= 3) msg = '📦 Beberapa barang habis — ketuk <b>📦 Stok</b>';
  }
  if (h.dataset.m !== msg) { h.dataset.m = msg; h.innerHTML = msg ? '💡 ' + msg : ''; h.classList.toggle('on', !!msg); }
}
// ---- JUICE: combo, efek, suara ----
const J56 = { combo: 0, t: 0, auto: 0, coinT: 0 };
const rateOld56 = rate; rate = function (stars, c, tag) { rateOld56(stars, c, tag); try { juice56(stars, c); } catch (e) {} };
const ccOld56 = compCheckout; compCheckout = function (...a) { J56.auto++; try { return ccOld56.apply(this, a); } finally { J56.auto--; } };
const csOld56 = compServeCounter; compServeCounter = function (...a) { J56.auto++; try { return csOld56.apply(this, a); } finally { J56.auto--; } };
const fcOld56 = finalizeCheckout; finalizeCheckout = function (c, o = {}) { const au = !!(o.auto || o.comp); if (au) J56.auto++; try { return fcOld56.call(this, c, o); } finally { if (au) J56.auto--; } };
function juice56(stars, c) {
  if (J56.auto > 0) return; const now = performance.now(), x = c && c.x != null ? c.x : 640, y = c && c.y != null ? c.y - 150 : 300;
  if (stars >= 4) {
    J56.combo = now - J56.t < 45000 ? J56.combo + 1 : 1; J56.t = now; S.best56 = Math.max(S.best56 || 0, J56.combo);
    if (stars >= 5) float(x, y, pick(['✨ Mantap!', '⭐ Bintang 5!', '😍 Puas banget!', '🚀 Gercep!', '💚 Ramah banget!', '👏 Pelayanan juara!']), '#e65100');
    if (J56.combo >= 2) { const bonus = Math.min(25000, 2000 * J56.combo); S.cash += bonus; float(x, y - 32, `🔥 COMBO x${J56.combo}! +${rp(bonus)}`, '#d84315'); comboSfx56(J56.combo); }
    if (J56.combo % 5 === 0) { confetti56(); addXP(10); float(640, 220, `🎉 ${J56.combo} pelayanan bagus beruntun! +10 XP `, '#7b1fa2'); }
  } else if (stars <= 2) { if (J56.combo >= 3) float(640, 260, `💔 Combo x${J56.combo} putus — semangat lagi!`, '#d84343'); J56.combo = 0; }
  comboHud56();
}
function comboSfx56(n) { const f = 523 * Math.pow(1.0595, Math.min(n, 14) * 2); tone(f, 0.1, 'triangle', 0.13); tone(f * 1.5, 0.18, 'triangle', 0.11, 0.08); if (n % 5 === 0) SFX.level(); }
function comboHud56() {
  let b = $('#combo56'); if (!b) { b = document.createElement('div'); b.id = 'combo56'; $('#game').appendChild(b); }
  const on = J56.combo >= 2; b.classList.toggle('on', on); if (on) { b.textContent = `🔥 COMBO x${J56.combo}`; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
}
function confetti56() {
  const g = $('#game'); if (!g) return; const box = document.createElement('div'); box.className = 'cf56';
  const cols = ['#ffd54f', '#ef5350', '#42a5f5', '#66bb6a', '#ab47bc', '#ff7043'];
  for (let i = 0; i < 36; i++) { const s = document.createElement('i'); s.style.left = (Math.random() * 100) + '%'; s.style.background = cols[i % cols.length]; s.style.animationDelay = (Math.random() * 0.4) + 's'; s.style.animationDuration = (1.2 + Math.random() * 0.9) + 's'; box.appendChild(s); }
  g.appendChild(box); setTimeout(() => box.remove(), 2600);
}
const earnOld56 = earn;
earn = function (n, x, y) {
  earnOld56(n, x, y); const el = $('#h-cash'); if (el) { el.classList.remove('bump56'); void el.offsetWidth; el.classList.add('bump56'); }
  if (x != null && J56.auto === 0 && performance.now() - J56.coinT > 160) { J56.coinT = performance.now(); coinFly56(x, y); }
};
function coinFly56(x, y) {
  const g = $('#game'), t = $('#h-cash'); if (!g || !t) return; const gr = g.getBoundingClientRect(), tr = t.getBoundingClientRect(), sc = gr.width / W;
  const c = document.createElement('div'); c.className = 'coin56'; c.textContent = '🪙'; c.style.left = (x * sc) + 'px'; c.style.top = (y * sc) + 'px'; g.appendChild(c);
  requestAnimationFrame(() => { c.style.left = (tr.left - gr.left + tr.width / 2) + 'px'; c.style.top = (tr.top - gr.top) + 'px'; c.style.opacity = '0.2'; c.style.transform = 'scale(.6)'; });
  setTimeout(() => c.remove(), 750);
}
const upsellOld56 = upsellModal; upsellModal = function (c, result) { TB56.cases++; return upsellOld56(c, result); };
const showResultOld56 = showResult; showResult = function (r) { TB56.cases++; return showResultOld56(r); };
// ---- orientasi: jangan pernah mengunci pemain di layar "putar HP" ----
function rotFix56() {
  const b = $('#rotok'); if (b) b.onclick = async () => { try { if (screen.orientation && screen.orientation.lock) { if (!document.fullscreenElement && !isStandalone() && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } } catch (e) {} document.body.classList.add('portrait-ok'); };
  if (isStandalone() && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
}
rotFix56();
let t56 = 0;
function ui56() { if (!S) return; try { applyToolbar56(); tutTick56(); hintTick56(); const t = $('#toast56'); if (t) t.classList.toggle('dim', !$('#modal').classList.contains('hidden')); if (J56.combo && performance.now() - J56.t > 45000) { J56.combo = 0; comboHud56(); } } catch (e) { loopErr(e); } }
setInterval(ui56, 500);


// ================= v5.7: layar penuh, tombol instal jelas, saran & keluhan, HQ hidup, mekanik seru =================
const isDev57 = () => { try { const u = session && session.kind === 'user' && BK && BK.currentUser && BK.currentUser(); return !!(u && (u.email || '').toLowerCase() === D.devEmail && u.emailVerified); } catch (e) { return false; } };
const F57 = () => (S.f57 = S.f57 || {});
// ---------- 1. LAYAR PENUH ----------
let PADX = 0, PADY = 0, LW = W, LH = H, fsAuto57 = false;
const isFs57 = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
fit = function () {
  if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const g = $('#game'), vv = window.visualViewport;
  let vw = Math.max(innerWidth, document.documentElement.clientWidth || 0), vh = Math.max(innerHeight, document.documentElement.clientHeight || 0);
  if (vv && vv.scale === 1) { vw = Math.max(vw, vv.width); vh = Math.max(vh, vv.height); }
  const cs = getComputedStyle(probe), ins = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
  const aw = vw - ins.l - ins.r, ah = vh - ins.t - ins.b, sc = Math.min(aw / W, ah / H);
  // v5.7: kanvas diperluas ke samping/atas-bawah sampai memenuhi layar (tanpa bilah kosong, tanpa gepeng)
  LW = Math.max(W, Math.min(1900, aw / sc)); LH = Math.max(H, Math.min(1100, ah / sc)); PADX = (LW - W) / 2; PADY = (LH - H) / 2;
  g.style.width = LW + 'px'; g.style.height = LH + 'px'; cv.style.width = LW + 'px'; cv.style.height = LH + 'px';
  g.style.transform = `scale(${sc})`; g.style.left = (ins.l + (aw - LW * sc) / 2) + 'px'; g.style.top = (ins.t + (ah - LH * sc) / 2) + 'px';
  g.dataset.scale = sc;
  const k = Math.max(0.6, Math.min(2, sc * Math.min(2, window.devicePixelRatio || 1)));
  if (Math.abs(k - K) > 0.01 || cv.width !== Math.round(LW * k) || cv.height !== Math.round(LH * k)) { K = k; cv.width = Math.round(LW * K); cv.height = Math.round(LH * K); spriteCache.clear(); staticKey = ''; }
  window.scrollTo(0, 0);
};
const lockLand57 = () => { try { if (screen.orientation && screen.orientation.lock) { const r = screen.orientation.lock('landscape'); if (r && r.catch) r.catch(() => {}); } } catch (e) {} };
async function enterFs57() {
  const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!isFs57() && req) { try { const r = req.call(el, { navigationUI: 'hide' }); if (r && r.then) await r; } catch (e) {} }
  lockLand57(); setTimeout(fit, 150); setTimeout(fit, 600); fsUi57();
}
toggleFullscreen = async function () {
  if (isFs57()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {} setTimeout(fit, 200); return; }
  const el = document.documentElement;
  if (!(el.requestFullscreen || el.webkitRequestFullscreen)) { toast56(isIOS() ? '📱 iPhone: pasang ke Layar Utama (📲 Instal) agar tampil penuh.' : '📱 Browser ini tidak mendukung layar penuh — coba instal aplikasinya.', 5000); return; }
  await enterFs57();
};
function fsUi57() { const b = $('#h-fs'); if (b) { b.textContent = isFs57() ? '🡼' : '⛶'; b.title = isFs57() ? 'Keluar layar penuh' : 'Layar penuh'; } }
document.addEventListener('fullscreenchange', fsUi57); document.addEventListener('webkitfullscreenchange', fsUi57);
// PWA terinstal: minta layar penuh pada ketukan pertama (diizinkan browser karena ada gestur pengguna)
document.addEventListener('pointerdown', () => { if (fsAuto57) return; fsAuto57 = true; if (isStandalone() && !isFs57()) enterFs57(); else if (isStandalone()) lockLand57(); }, true);
addEventListener('resize', () => setTimeout(fit, 60));
// gambar area tambahan di kiri/kanan (atau atas/bawah) dengan pemandangan yang serasi
function drawPad57() {
  if (PADX < 1 && PADY < 1) return;
  ctx.save(); ctx.setTransform(K, 0, 0, K, 0, 0);
  const th = theme(), night = false;
  if (PADX >= 1) {
    for (const [x0, w] of [[0, PADX], [PADX + W, PADX]]) {
      const grd = ctx.createLinearGradient(0, 0, 0, LH); grd.addColorStop(0, shade(th.wall, 1.02)); grd.addColorStop(0.42, shade(th.wall, 0.92)); grd.addColorStop(0.43, shade(th.floor1 || '#eef3f3', 0.98)); grd.addColorStop(1, shade(th.floor2 || '#e0e8e8', 0.92));
      ctx.fillStyle = grd; ctx.fillRect(x0, 0, w, LH);
      ctx.fillStyle = shade(th.wall, 0.7); ctx.fillRect(x0, 300, w, 8);
      const cx = x0 + w / 2;
      if (w > 46) { // tanaman hias + poster
        rr(ctx, cx - 34, 96, 68, 84, 6, '#fff'); ctx.strokeStyle = th.accent || '#0b7a5a'; ctx.lineWidth = 4; ctx.strokeRect(cx - 34, 96, 68, 84);
        emoji(ctx, ['🌿', '💚', '🧴'][Math.floor(PADX) % 3], cx, 128, 34); ctx.fillStyle = th.accent || '#0b7a5a'; ctx.font = '800 11px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SEHAT', cx, 166);
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(cx, 612, 34, 8, 0, 0, 7); ctx.fill();
        rr(ctx, cx - 22, 566, 44, 44, 8, '#a1887f'); emoji(ctx, '🪴', cx, 540, 64);
        if (PADX > 110) { rr(ctx, cx - 48, 380, 96, 40, 8, '#ffffffcc'); ctx.fillStyle = '#0b5a43'; ctx.font = '800 13px Nunito,sans-serif'; ctx.fillText(x0 === 0 ? '💊 Sehat itu seru!' : '😊 Senyum dulu!', cx, 401); }
      }
    }
  }
  if (PADY >= 1) {
    ctx.fillStyle = shade(th.wall, 1.02); ctx.fillRect(0, 0, LW, PADY);
    ctx.fillStyle = shade(th.floor2 || '#e0e8e8', 0.9); ctx.fillRect(0, PADY + H, LW, PADY);
  }
  ctx.restore();
}
// ---------- 2. TOMBOL INSTAL selalu terlihat bila belum terinstal ----------
let installedNow57 = false;
canInstallUi = () => !isStandalone() && !installedNow57;
installUi = function () {
  const b = $('#h-inst'); if (!b) return; const show = canInstallUi();
  b.classList.toggle('hidden', !show); b.classList.toggle('pulse57', show);
  if (show && b.textContent.indexOf('Instal Aplikasi') < 0) b.innerHTML = '📲 Instal Aplikasi';
  let f = $('#instfab57');
  if (!f) { f = document.createElement('button'); f.id = 'instfab57'; f.innerHTML = '📲 <b>Instal Aplikasi</b><small>Main layar penuh & offline</small>'; $('#game').appendChild(f); f.onclick = () => { SFX.click(); installPrompt(true); }; }
  const modalOpen = !$('#modal').classList.contains('hidden');
  f.classList.toggle('on', show && !modalOpen && !!S);
};
const doInstallOld57 = doInstall;
doInstall = async function () { const had = !!deferredInstall; const r = await doInstallOld57(); if (had) installUi(); return r; };
window.addEventListener('appinstalled', () => { installedNow57 = true; try { localStorage.setItem('asm_installed', '1'); } catch (e) {} installUi(); });
installPrompt = function (force, next) { // v5.7: tanpa "jangan ingatkan" — tombol instal selalu ada; popup hanya lewat tombol/menu
  if (!canInstallUi()) { if (force) { modal(`<h2>📲 Aplikasi sudah terpasang</h2><p>Kamu sedang memainkan Apotek Sehat Mart sebagai aplikasi. 👍</p><div class="row end"><button class="btn" id="x">OK</button></div>`); bindClose(); return true; } return false; }
  const ios = isIOS(), native = !!deferredInstall;
  modal(`<div class="instw"><h2>📲 Instal Aplikasi Apotek Sehat Mart</h2><div class="card center"><img src="icons/icon-192.png" width="84" height="84" alt="" style="border-radius:20px"><br>Main <b>layar penuh</b>, buka lebih cepat dari ikon di layar utama, & tetap bisa main <b>offline</b>. Gratis, tanpa Play Store.</div>
    ${native ? '<div class="row center"><button class="btn gold" id="instgo">📲 Instal sekarang</button></div>' : ios ? '<div class="card"><b>iPhone / iPad (Safari):</b><ol><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas ⬆️) di bilah Safari.</li><li>Pilih <b>Tambahkan ke Layar Utama</b>.</li><li>Ketuk <b>Tambah</b>, lalu buka game dari ikon <b>Apotek Mart</b>.</li></ol></div>'
      : '<div class="card"><b>Android (Chrome):</b> ketuk menu <b>⋮</b> → <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>.<br><b>Laptop (Chrome/Edge):</b> klik ikon instal ⊕ di ujung kanan bilah alamat.<br><span class="muted">Kalau sudah pernah instal tapi aplikasinya terhapus, menu ⋮ tetap menampilkan "Instal aplikasi".</span></div>'}
    <div class="row end"><button class="btn sec" id="instlater">Nanti</button></div></div>`);
  const fin = () => { closeModal(); if (next) next(); };
  if ($('#instgo')) $('#instgo').onclick = async () => { await doInstall(); if (!$('#modal').classList.contains('hidden')) fin(); else if (next) next(); };
  $('#instlater').onclick = fin; return true;
};
installReminder = function (n) { installUi(); n(); };
// ---------- 3. SARAN & KELUHAN ----------
const FB57 = { cats: [['saran', '💡', 'Saran'], ['keluhan', '😣', 'Keluhan / bug'], ['pujian', '💚', 'Pujian'], ['lainnya', '📝', 'Lainnya']], q: [], busy: false };
try { FB57.q = JSON.parse(localStorage.getItem('asm_fb_queue') || '[]') || []; } catch (e) { FB57.q = []; }
const fbSaveQ57 = () => { try { localStorage.setItem('asm_fb_queue', JSON.stringify(FB57.q.slice(-30))); } catch (e) {} };
function device57() {
  const ua = navigator.userAgent || '', pick1 = re => (ua.match(re) || [])[1] || '';
  const dev = /Android/.test(ua) ? 'Android ' + pick1(/Android ([\d.]+)/) + ' ' + pick1(/Android [\d.]+; ([^;)]+?)(?: Build|\)|;)/) : /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Lain';
  const br = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung' : /Firefox/.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome ' + pick1(/Chrome\/(\d+)/) : /Safari/.test(ua) ? 'Safari' : '?';
  return `${dev.trim()} · ${br} · ${screen.width}x${screen.height} · ${isStandalone() ? 'PWA' : 'browser'}`.slice(0, 90);
}
function fbDoc57(m) { // bentuk dokumen reports sesuai rules: from, target, reason, text<=300, chatId<=80, createdAt
  const tag = `[v${m.v} ${m.dev}]`;
  const body = `${m.cat.toUpperCase()}${m.contact ? ' <' + m.contact + '>' : ''}: ${m.text}`;
  return { from: m.from, target: 'GAME', reason: 'lainnya', text: (body.slice(0, Math.max(20, 299 - tag.length)) + ' ' + tag).slice(0, 300), chatId: 'feedback57', createdAt: null };
}
async function fbSend57(m) {
  if (!BK || !BK.social || !BK.social.report) return false;
  const u = BK.currentUser && BK.currentUser(); if (!u) return false;
  m.from = u.uid; await BK.social.report(fbDoc57(m)); return true;
}
async function fbFlush57() {
  if (FB57.busy || !FB57.q.length || !navigator.onLine) return; FB57.busy = true;
  try { while (FB57.q.length) { const m = FB57.q[0]; let ok = false; try { ok = await fbSend57(m); } catch (e) { ok = false; } if (!ok) break; FB57.q.shift(); fbSaveQ57(); } } finally { FB57.busy = false; }
}
addEventListener('online', () => fbFlush57()); setInterval(() => fbFlush57(), 60000);
function openFeedback57() {
  const logged = !!(BK && BK.currentUser && BK.currentUser());
  modal(`<h2>💬 Saran & Keluhan</h2><p class="muted">Ceritakan idenya atau masalah yang kamu temui. Versi game & jenis perangkat ikut terkirim otomatis.</p>
    <div class="row fbcats57">${FB57.cats.map(([k, i, n], j) => `<button class="btn small ${j ? 'sec' : ''}" data-fb="${k}">${i} ${n}</button>`).join('')}</div>
    <textarea id="fbtxt" maxlength="220" rows="4" placeholder="Tulis di sini… (maks 220 huruf)" style="width:100%;box-sizing:border-box;font:inherit;padding:8px;border-radius:10px;border:2px solid #cfe9e0"></textarea>
    <input id="fbcon" maxlength="40" placeholder="Kontak (opsional, mis. email/IG)" style="width:100%;box-sizing:border-box;font:inherit;padding:8px;border-radius:10px;border:2px solid #cfe9e0;margin-top:6px">
    <div class="muted" style="font-size:12px;margin-top:4px">📎 ${esc(GAME_VERSION)} · ${esc(device57())}${logged ? '' : ' · <b>Mode tamu:</b> disimpan dulu & terkirim setelah masuk akun email.'}</div>
    <div id="fbmsg" class="muted"></div>
    <div class="row end">${isDev57() ? '<button class="btn gold" id="fbdev">🛠️ Kotak masuk (dev)</button>' : ''}<button class="btn sec" id="x">Tutup</button><button class="btn" id="fbsend">📨 Kirim</button></div>`);
  let cat = 'saran';
  $$('[data-fb]').forEach(b => b.onclick = () => { cat = b.dataset.fb; $$('[data-fb]').forEach(x => x.classList.toggle('sec', x !== b)); SFX.click(); });
  bindClose(); if ($('#fbdev')) $('#fbdev').onclick = openFeedbackDev57;
  $('#fbsend').onclick = async () => {
    const text = ($('#fbtxt').value || '').trim().slice(0, 220), contact = ($('#fbcon').value || '').trim().slice(0, 40);
    if (text.length < 3) { $('#fbmsg').textContent = '✍️ Tulis dulu minimal 3 huruf ya.'; return; }
    const last = +localStorage.getItem('asm_fb_last') || 0; if (Date.now() - last < 20000) { $('#fbmsg').textContent = '⏳ Tunggu sebentar sebelum kirim lagi.'; return; }
    localStorage.setItem('asm_fb_last', String(Date.now()));
    const m = { cat, text, contact, v: GAME_VERSION, dev: device57(), at: Date.now() };
    $('#fbsend').disabled = true; let ok = false; try { ok = await fbSend57(m); } catch (e) { ok = false; }
    if (!ok) { FB57.q.push(m); fbSaveQ57(); }
    try { const mine = JSON.parse(localStorage.getItem('asm_fb_mine') || '[]'); mine.unshift({ ...m, sent: ok }); localStorage.setItem('asm_fb_mine', JSON.stringify(mine.slice(0, 20))); } catch (e) {}
    SFX.ok(); modal(`<h2>${ok ? '✅ Terima kasih!' : '📥 Tersimpan'}</h2><p>${ok ? 'Saran/keluhanmu sudah terkirim ke pengembang.' : 'Pesanmu disimpan di HP dan akan dikirim otomatis saat online & masuk akun email.'}</p><div class="row end"><button class="btn" id="x">Oke</button></div>`); bindClose();
  };
}
function openFeedbackDev57() {
  modal(`<h2>🛠️ Kotak Masuk Saran (dev)</h2><div class="demo">Aturan Firestore <b>reports</b> saat ini melarang siapa pun membaca laporan dari aplikasi (read: false), termasuk dev. Buka <b>Firebase Console → Firestore → reports</b>, filter <b>chatId == "feedback57"</b>. Kalau mau dibaca di dalam game, rules perlu diubah (izin baca reports untuk dev) — belum dipublikasikan.</div>
    <h3>Kiriman dari perangkat ini</h3><div id="fbmine" class="muted">memuat…</div><h3>Antrean belum terkirim: ${FB57.q.length}</h3>
    <div class="row end"><button class="btn sec" id="fbback">← Kembali</button>${closeBtn()}</div>`);
  let mine = []; try { mine = JSON.parse(localStorage.getItem('asm_fb_mine') || '[]'); } catch (e) {}
  $('#fbmine').innerHTML = mine.length ? mine.map(m => `<div class="card small"><b>${esc(m.cat)}</b> · ${new Date(m.at).toLocaleString('id-ID')} · ${m.sent ? '✅ terkirim' : '📥 antre'}<br>${esc(m.text)}${m.contact ? ' <span class="muted">(' + esc(m.contact) + ')</span>' : ''}</div>`).join('') : 'Belum ada.';
  $('#fbback').onclick = openFeedback57; bindClose();
}
// ---------- 4. KANTOR PUSAT HIDUP ----------
const HQ57 = { raf: 0, staff: [], coins: [], parts: [], last: 0, tap: 0 };
const OFFICE_UPS = [['tanaman', '🪴', 'Tanaman Hias', 300000, 'Suasana kantor lebih adem. Moral +1/hari.'], ['kopi', '☕', 'Mesin Kopi', 800000, 'Staf lebih semangat! Peluang misi kantor naik.'], ['tv', '📺', 'TV Pasar', 1500000, 'Lihat berita pasar fiktif di layar.'], ['sofa', '🛋️', 'Sofa Tamu', 2500000, 'Tamu penting betah, peluang kunjungan naik.'], ['galeri', '🖼️', 'Galeri Prestasi', 5000000, 'Piala tampil lebih megah.'], ['air', '⛲', 'Air Mancur Lobi', 12000000, 'Kantor pusat berkelas!']];
const hq57 = () => { const H0 = HQ(); return (H0.o57 = Object.assign({ up: [], meet: '', visits: 0 }, H0.o57 || {})); };
function trophies57() {
  const H0 = HQ(), br = Object.keys(H0.br).filter(id => H0.br[id].open).length, t = [];
  t.push({ i: '🌱', n: 'Apotek Pertama', ok: true });
  t.push({ i: '🏬', n: 'Cabang Pertama', ok: br >= 2 });
  t.push({ i: '🏙️', n: '3 Cabang', ok: br >= 4 });
  t.push({ i: '⭐', n: 'Level 10', ok: S.level >= 10 });
  t.push({ i: '💎', n: 'Level 20', ok: S.level >= 20 });
  t.push({ i: '😊', n: 'Reputasi 90', ok: S.rep >= 90 });
  t.push({ i: '🔥', n: 'Combo 10', ok: (S.best56 || 0) >= 10 });
  t.push({ i: '💊', n: 'Layani 500', ok: (S.totalServed || 0) >= 500 });
  t.push({ i: '🏎️', n: 'Kolektor Mewah', ok: (H0.lux || []).length >= 1 });
  t.push({ i: '📚', n: 'Album Lengkap', ok: albumCount57() >= ALBUM57.length });
  return t;
}
const MEET57 = [
  ['Kopi gratis untuk pelanggan pagi?', [['Setuju (+pelanggan ceria)', 150000, 1], ['Nanti dulu', 0, 0]]],
  ['Staf minta musik di apotek.', [['Putar lagu santai', -50000, 2], ['Tetap tenang', 0, -1]]],
  ['Ada tawaran diskon dari pemasok vitamin.', [['Ambil! (+stok vitamin)', 250000, 0], ['Tolak', 0, 0]]],
  ['Ide: lomba cuci tangan untuk anak-anak.', [['Danai lomba', -100000, 3], ['Lewati', 0, 0]]],
  ['Kurir langganan minta tambahan armada.', [['Beri bonus kurir', -80000, 1], ['Belum perlu', 0, 0]]]
];
function hqOffice57() {
  const o = hq57(), today = wibDate(), tr = trophies57(), got = tr.filter(t => t.ok).length, meetDone = o.meet === today;
  const ups = o.up || [];
  return `<div class="hq57"><canvas id="hqcv57" width="1120" height="300"></canvas>
    <div class="hq57bar"><span class="ptag">🏆 Piala ${got}/${tr.length}</span><span class="ptag">🏬 ${Object.keys(HQ().br).filter(id => HQ().br[id].open).length} toko</span><span class="ptag">😊 Moral ${HQ().morale}</span><span class="muted" style="font-size:12px">👆 Ketuk koin & staf di kantor!</span></div></div>
  <div class="hq57acts">
    <div class="card hq57c"><b>📋 Rapat Pagi</b><br><span class="muted" style="font-size:12px">${meetDone ? 'Sudah rapat hari ini. Besok ada topik baru!' : 'Satu keputusan kecil tiap hari.'}</span><div class="row"><button class="btn small ${meetDone ? 'sec' : 'gold'}" id="hqmeet" ${meetDone ? 'disabled' : ''}>${meetDone ? '✅ Selesai' : 'Mulai rapat'}</button></div></div>
    <div class="card hq57c"><b>🎡 Roda Harian</b><br><span class="muted" style="font-size:12px">Putar gratis 1× sehari.</span><div class="row"><button class="btn small" id="hqspin">Putar</button></div></div>
    <div class="card hq57c"><b>🎯 Misi</b><br><span class="muted" style="font-size:12px">Harian & mingguan + streak.</span><div class="row"><button class="btn small" id="hqmis">Lihat misi</button></div></div>
    <div class="card hq57c"><b>📚 Album Koleksi</b><br><span class="muted" style="font-size:12px">${albumCount57()}/${ALBUM57.length} stiker pelanggan.</span><div class="row"><button class="btn small" id="hqalb">Buka album</button></div></div>
  </div>
  <h3 style="margin:8px 0 4px">🏆 Lemari Piala</h3><div class="troph57">${tr.map(t => `<span class="tr57 ${t.ok ? 'ok' : ''}" title="${t.n}">${t.ok ? t.i : '❔'}<small>${t.n}</small></span>`).join('')}</div>
  <h3 style="margin:8px 0 4px">🛋️ Dekorasi Kantor</h3><div class="grid">${OFFICE_UPS.map(([id, i, n, c, d]) => { const own = ups.includes(id); return `<div class="card row"><span style="font-size:30px">${i}</span><div style="flex:1"><b>${n}</b> ${own ? '<span class="ptag ok">terpasang</span>' : ''}<br><span class="muted" style="font-size:12px">${d}</span></div>${own ? '' : `<button class="btn small" data-hq57="${id}" ${S.cash < c ? 'disabled' : ''}>${rpShort(c)}</button>`}</div>`; }).join('')}</div>`;
}
function hqBind57() {
  if ($('#hqmeet')) $('#hqmeet').onclick = () => hqMeet57();
  if ($('#hqspin')) $('#hqspin').onclick = () => openSpin57(() => openHQ('kantor'));
  if ($('#hqmis')) $('#hqmis').onclick = () => openMissions57();
  if ($('#hqalb')) $('#hqalb').onclick = () => openAlbum57();
  $$('[data-hq57]').forEach(b => b.onclick = () => { const u = OFFICE_UPS.find(x => x[0] === b.dataset.hq57); if (!u) return; if (S.cash < u[3]) return SFX.err(); S.cash -= u[3]; hq57().up.push(u[0]); save(); SFX.level(); openHQ('kantor'); });
  hqAnim57();
}
function hqMeet57() {
  const o = hq57(), today = wibDate(); if (o.meet === today) return;
  const m = MEET57[(S.day + S.level) % MEET57.length];
  modal(`<h2>📋 Rapat Pagi</h2><div class="card"><b>${m[0]}</b></div><div class="row">${m[1].map((c, i) => `<button class="btn ${i ? 'sec' : ''}" data-meet="${i}">${c[0]}${c[1] ? ` <small>(${c[1] > 0 ? '+' : '−'}${rpShort(Math.abs(c[1]))})</small>` : ''}</button>`).join('')}</div>`);
  $$('[data-meet]').forEach(b => b.onclick = () => { const c = m[1][+b.dataset.meet]; if (c[1] < 0 && S.cash < -c[1]) return SFX.err(); S.cash += c[1]; HQ().morale = Math.max(0, Math.min(100, HQ().morale + c[2])); const bonus = 50000 + S.level * 5000; S.cash += bonus; o.meet = today; save(); SFX.ok(); confetti56();
    modal(`<h2>✅ Keputusan dicatat</h2><p>${c[0]}${c[1] ? ` · kas ${c[1] > 0 ? '+' : '−'}${rp(Math.abs(c[1]))}` : ''}${c[2] ? ` · moral ${c[2] > 0 ? '+' : ''}${c[2]}` : ''}<br>Tunjangan rapat: <b>+${rp(bonus)}</b></p><div class="row end"><button class="btn" id="mq">Kembali ke kantor</button></div>`); $('#mq').onclick = () => { closeModal(); openHQ('kantor'); }; });
}
function hqAnim57() {
  cancelAnimationFrame(HQ57.raf); const cvv = $('#hqcv57'); if (!cvv) return; const g = cvv.getContext('2d'), Wd = cvv.width, Hd = cvv.height;
  if (!HQ57.staff.length) HQ57.staff = [['🧑‍💼', 0.2, 40], ['👩‍⚕️', 0.55, -32], ['🧑‍🔧', 0.8, 26], ['🐦', 0.4, 50]].map(([e, x, v], i) => ({ e, x: x * Wd, v, ph: i }));
  const o = hq57(), ups = o.up || [], tr = trophies57().filter(t => t.ok).length;
  const onTap = ev => {
    const r = cvv.getBoundingClientRect(), x = (ev.clientX - r.left) * Wd / r.width, y = (ev.clientY - r.top) * Hd / r.height;
    const ci = HQ57.coins.findIndex(c => Math.hypot(c.x - x, c.y - y) < 26);
    if (ci >= 0) { const c = HQ57.coins.splice(ci, 1)[0]; const amt = 5000 + S.level * 1000; S.cash += amt; SFX.ding(); HQ57.parts.push({ x: c.x, y: c.y, t: 0, txt: '+' + rpShort(amt) }); save(); return; }
    const s = HQ57.staff.find(s => Math.hypot(s.x - x, s.y - y) < 40);
    if (s) { SFX.pop(); HQ57.parts.push({ x: s.x, y: s.y - 50, t: 0, txt: pick(['Semangat, Bos! 💪', 'Kopi dulu? ☕', 'Hari ini ramai!', 'Siap, Pak! 🫡', 'Cuit! 🐦']) }); if (s.e !== '🐦' && Math.random() < 0.3) HQ57.coins.push({ x: s.x + 30, y: Hd - 40, t: 0 }); }
  };
  cvv.onpointerdown = onTap;
  HQ57.last = performance.now();
  const frame = now => {
    if (!document.body.contains(cvv) || $('#modal').classList.contains('hidden')) return;
    const dt = Math.min(0.05, (now - HQ57.last) / 1000); HQ57.last = now; const t = now / 1000;
    // dinding & lantai
    const wg = g.createLinearGradient(0, 0, 0, Hd); wg.addColorStop(0, '#e8f5ef'); wg.addColorStop(0.7, '#d3ebe1'); g.fillStyle = wg; g.fillRect(0, 0, Wd, Hd);
    g.fillStyle = '#bcaaa4'; g.fillRect(0, Hd * 0.72, Wd, Hd * 0.28); g.fillStyle = 'rgba(255,255,255,.25)'; for (let x = 0; x < Wd; x += 60) g.fillRect(x, Hd * 0.72, 2, Hd * 0.28);
    // jendela kota dengan awan & mobil lewat
    rr(g, 40, 24, 250, 150, 10, '#b3e5fc'); g.save(); g.beginPath(); g.rect(44, 28, 242, 142); g.clip();
    g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const cx = 50 + ((t * 14 + i * 90) % 260); g.beginPath(); g.ellipse(cx, 60 + i * 10, 26, 10, 0, 0, 7); g.fill(); }
    g.fillStyle = '#90a4ae'; [60, 110, 160, 215, 255].forEach((x, i) => g.fillRect(x, 110 - (i % 3) * 18, 34, 70));
    g.fillStyle = '#ffd54f'; const carx = 44 + ((t * 60) % 250); g.fillRect(carx, 160, 22, 9); g.restore();
    g.strokeStyle = '#6d4c41'; g.lineWidth = 6; g.strokeRect(40, 24, 250, 150); g.beginPath(); g.moveTo(165, 24); g.lineTo(165, 174); g.stroke();
    // logo
    g.fillStyle = '#0b7a5a'; g.font = '900 26px Nunito,sans-serif'; g.textAlign = 'left'; g.fillText('🏛️ KANTOR PUSAT', 320, 58);
    g.font = '700 15px Nunito,sans-serif'; g.fillStyle = '#4f6f66'; g.fillText(String(S.apotekName || 'Apotek Sehat Mart').slice(0, 28), 322, 80);
    // jam dinding
    const ccx = 640, ccy = 70; g.fillStyle = '#fff'; g.beginPath(); g.arc(ccx, ccy, 30, 0, 7); g.fill(); g.strokeStyle = '#37474f'; g.lineWidth = 4; g.stroke();
    const d = new Date(), sa = d.getSeconds() / 60 * Math.PI * 2, ma = (d.getMinutes() + d.getSeconds() / 60) / 60 * Math.PI * 2, ha = ((d.getHours() % 12) + d.getMinutes() / 60) / 12 * Math.PI * 2;
    [[ha, 16, 3], [ma, 23, 2.5], [sa, 26, 1.5]].forEach(([a, l, w]) => { g.strokeStyle = w < 2 ? '#e53935' : '#37474f'; g.lineWidth = w; g.beginPath(); g.moveTo(ccx, ccy); g.lineTo(ccx + Math.sin(a) * l, ccy - Math.cos(a) * l); g.stroke(); });
    // lemari piala (tumbuh)
    rr(g, 720, 40, 370, 170, 10, '#5d4037'); rr(g, 728, 48, 354, 154, 8, ups.includes('galeri') ? '#fff8e1' : '#efebe9');
    g.fillStyle = '#8d6e63'; g.fillRect(728, 124, 354, 5); g.fillRect(728, 196, 354, 5);
    const icons = trophies57(); for (let i = 0; i < icons.length; i++) { const col = i % 5, row = Math.floor(i / 5), x = 762 + col * 70, y = row ? 190 : 118; if (!icons[i].ok) { g.globalAlpha = 0.18; } const bob = icons[i].ok ? Math.sin(t * 2 + i) * 2 : 0; emoji(g, icons[i].ok ? icons[i].i : '❔', x, y - 18 + bob, 30 + Math.min(10, tr)); if (icons[i].ok) { g.fillStyle = 'rgba(255,213,79,.35)'; g.beginPath(); g.arc(x, y - 18, 22 + Math.sin(t * 3 + i) * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
    // dekorasi
    if (ups.includes('tanaman')) { emoji(g, '🪴', 318, Hd - 52, 54); }
    if (ups.includes('kopi')) { rr(g, 520, Hd - 110, 60, 60, 8, '#6d4c41'); emoji(g, '☕', 550, Hd - 80, 30); g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 3; i++) { const yy = Hd - 116 - ((t * 18 + i * 12) % 36); g.beginPath(); g.arc(544 + i * 7, yy, 3, 0, 7); g.fill(); } }
    if (ups.includes('tv')) { rr(g, 330, 100, 170, 96, 8, '#263238'); g.fillStyle = '#a5d6a7'; g.font = '800 13px Nunito,sans-serif'; g.fillText('📈 PASAR FIKTIF', 342, 124); g.strokeStyle = '#69f0ae'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 16; i++) { const x = 340 + i * 10, y = 165 - Math.sin(i * 0.8 + t) * 12 - i; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    if (ups.includes('sofa')) { emoji(g, '🛋️', 440, Hd - 50, 64); }
    if (ups.includes('air')) { emoji(g, '⛲', 680, Hd - 46, 56); }
    // meja kerja
    rr(g, 380, Hd - 78, 120, 16, 4, '#8d6e63'); g.fillStyle = '#6d4c41'; g.fillRect(388, Hd - 62, 8, 30); g.fillRect(484, Hd - 62, 8, 30); emoji(g, '💻', 440, Hd - 92, 28);
    // staf berjalan
    HQ57.staff.forEach(s => {
      if (s.e === '🐦') { s.x = 300 + ((t * 40) % 760); s.y = 120 + Math.sin(t * 3) * 18; emoji(g, '🐦', s.x, s.y, 30); return; }
      s.x += s.v * dt; if (s.x > Wd - 30) { s.x = Wd - 30; s.v = -Math.abs(s.v); } if (s.x < 30) { s.x = 30; s.v = Math.abs(s.v); }
      s.y = Hd - 36; const bob = Math.abs(Math.sin(t * 6 + s.ph)) * 4;
      g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(s.x, s.y + 20, 18, 5, 0, 0, 7); g.fill();
      g.save(); g.globalAlpha = 1; g.fillStyle = "#000"; if (s.v < 0) { g.translate(s.x, 0); g.scale(-1, 1); g.translate(-s.x, 0); } emoji(g, s.e, s.x, s.y - bob, 46); g.restore();
    });
    // koin muncul sesekali
    if (HQ57.coins.length < 3 && Math.random() < dt * 0.35) HQ57.coins.push({ x: 60 + Math.random() * (Wd - 120), y: Hd - 40, t: 0 });
    HQ57.coins.forEach(c => { c.t += dt; const b = Math.abs(Math.sin(c.t * 4)) * 6; emoji(g, '🪙', c.x, c.y - b, 30); });
    HQ57.coins = HQ57.coins.filter(c => c.t < 14);
    HQ57.parts.forEach(p => { p.t += dt; g.globalAlpha = Math.max(0, 1 - p.t / 1.6); g.font = '900 18px Nunito,sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#fff'; g.strokeText(p.txt, p.x, p.y - p.t * 30); g.fillStyle = '#e65100'; g.fillText(p.txt, p.x, p.y - p.t * 30); g.globalAlpha = 1; });
    HQ57.parts = HQ57.parts.filter(p => p.t < 1.6);
    HQ57.raf = requestAnimationFrame(frame);
  };
  HQ57.raf = requestAnimationFrame(frame);
}
const openHQOld57 = openHQ;
openHQ = function (tab = 'ringkas', sel = null) {
  if (tab !== 'kantor') { cancelAnimationFrame(HQ57.raf); return openHQOld57(tab, sel); }
  const H0 = HQ(); if (H0.cer) { const cid = H0.cer; H0.cer = null; save(); return ceremony(cid); }
  hqTab = 'kantor';
  const tabs = [['kantor', '🏢 Kantor'], ['ringkas', '📊 Ringkasan'], ['cabang', '🗺️ Cabang'], ['keuangan', '💰 Keuangan'], ['usaha', '🏭 Usaha & Program'], ['event', '🎪 Event & Tender'], ['ipo', '📈 IPO & Saham']].filter(([k]) => k === 'kantor' || unlocked56('hq_' + k));
  modal(`<h2>🏛️ Kantor Pusat <span class="muted" style="font-size:14px">· 💰 ${rp(S.cash)} · 💎 ${S.diamonds.toLocaleString('id-ID')}</span></h2><div class="tabs wrap">${tabs.map(([k, l]) => `<button class="btn small ${k === 'kantor' ? '' : 'sec'}" data-hq="${k}">${l}</button>`).join('')}</div>${hqOffice57()}<div class="row end">${closeBtn()}</div>`, true);
  $$('[data-hq]').forEach(b => b.onclick = () => openHQ(b.dataset.hq, null));
  bindClose(); hqBind57();
};
// tombol HQ di toolbar membuka kantor yang hidup
$$('#toolbar button').forEach(b => { if (b.dataset.act === 'hq') b.onclick = () => { SFX.click(); openHQ('kantor'); }; });
// ---------- 5. MEKANIK SERU ----------
// 5a. Roda harian (gratis 1x/hari; 💎 hanya hadiah sangat langka: 0,8%)
const WHEEL57 = [
  { l: 'Rp50rb', cash: 50000, c: '#ffcc80' }, { l: 'Rp150rb', cash: 150000, c: '#80cbc4' }, { l: '+30 XP', xp: 30, c: '#90caf9' }, { l: 'Rp300rb', cash: 300000, c: '#a5d6a7' },
  { l: '🎁 Kotak', box: 1, c: '#ce93d8' }, { l: 'Rp100rb', cash: 100000, c: '#fff59d' }, { l: 'Rp500rb', cash: 500000, c: '#ef9a9a' }, { l: '💎 1', dia: 1, c: '#ffe082' }
];
const WHEELW57 = [22, 14, 18, 8, 12, 18, 7.2, 0.8];
function spinReady57() { return F57().spin !== wibDate(); }
function openSpin57(back) {
  const ready = spinReady57();
  modal(`<h2>🎡 Roda Harian</h2><p class="muted">Gratis 1× sehari. Tanpa uang sungguhan. 💎 sangat langka.</p><div class="wheel57wrap"><div class="pin57">🔻</div><canvas id="wheel57" width="320" height="320"></canvas></div>
    <div id="spinres" class="center" style="min-height:28px;font-weight:800"></div>
    <div class="row end">${back ? '<button class="btn sec" id="spback">← Kembali</button>' : ''}<button class="btn sec" id="x">Tutup</button><button class="btn gold" id="spgo" ${ready ? '' : 'disabled'}>${ready ? '🎡 PUTAR!' : 'Sudah diputar hari ini'}</button></div>`);
  const c = $('#wheel57'), g = c.getContext('2d'); let ang = 0;
  const draw = () => { g.clearRect(0, 0, 320, 320); const n = WHEEL57.length; g.save(); g.translate(160, 160); g.rotate(ang); for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(0, 0); g.fillStyle = WHEEL57[i].c; g.arc(0, 0, 150, i * 2 * Math.PI / n - Math.PI / 2, (i + 1) * 2 * Math.PI / n - Math.PI / 2); g.fill(); g.save(); g.rotate((i + 0.5) * 2 * Math.PI / n - Math.PI / 2); g.fillStyle = '#3e2723'; g.font = '900 16px Nunito,sans-serif'; g.textAlign = 'right'; g.fillText(WHEEL57[i].l, 140, 5); g.restore(); } g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fillStyle = '#0b7a5a'; g.fill(); g.restore(); g.lineWidth = 8; g.strokeStyle = '#0b7a5a'; g.beginPath(); g.arc(160, 160, 152, 0, 7); g.stroke(); };
  draw(); bindClose(); if (back && $('#spback')) $('#spback').onclick = back;
  $('#spgo').onclick = () => {
    if (!spinReady57()) return; $('#spgo').disabled = true; F57().spin = wibDate(); save();
    let r = Math.random() * 100, idx = 0; for (let i = 0; i < WHEELW57.length; i++) { r -= WHEELW57[i]; if (r <= 0) { idx = i; break; } }
    const n = WHEEL57.length, seg = 2 * Math.PI / n, target = Math.PI * 2 * 6 - (idx + 0.5) * seg, t0 = performance.now(), dur = 3800; let tick = 0;
    const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); ang = target * e; draw(); if (Math.floor(ang / seg) !== tick) { tick = Math.floor(ang / seg); tone(900, 0.03, 'square', 0.05); } if (p < 1) return requestAnimationFrame(step); prize57(WHEEL57[idx]); };
    requestAnimationFrame(step);
  };
}
function prize57(pz) {
  let txt = '';
  if (pz.cash) { S.cash += pz.cash; txt = '+' + rp(pz.cash); }
  if (pz.xp) { addXP(pz.xp); txt = '+' + pz.xp + ' XP'; }
  if (pz.dia) { diaAdd510(pz.dia, 'spin'); txt = '+' + pz.dia + ' 💎 (langka!)'; }
  if (pz.box) { const b = openBox57(); txt = 'Kotak Misteri: ' + b; }
  save(); SFX.level(); confetti56(); const r = $('#spinres'); if (r) r.textContent = '🎉 ' + txt; float(640, 260, '🎡 ' + txt, '#7b1fa2');
  const b = $('#spgo'); if (b) b.textContent = 'Sudah diputar hari ini';
}
function openBox57() { const r = Math.random(); if (r < 0.55) { const c = 80000 + Math.round(Math.random() * 12) * 10000; S.cash += c; return '+' + rp(c); } if (r < 0.9) { addXP(40); return '+40 XP'; } if (r < 0.985) { S.cash += 750000; return '+Rp750.000 🤩'; } diaAdd510(1, 'box'); return '+1 💎 (super langka!)'; }
// 5b. Album koleksi stiker pelanggan
const ALBUM57 = [
  ['biasa', '🙂', 'Pembeli Biasa'], ['rx', '📄', 'Pasien Resep'], ['sw', '💬', 'Pasien Curhat'], ['rujuk', '🏥', 'Perujuk Bijak'], ['vip', '🌟', 'Pelanggan VIP'], ['sultan', '👑', 'Sultan'],
  ['boss', '🤑', 'Bos Inspektur Dadakan'], ['ceria', '😄', 'Pelanggan Ceria'], ['lucu', '🤣', 'Pelanggan Ngakak'], ['marah', '😤', 'Pelanggan Geregetan'], ['member', '💳', 'Member Setia'], ['combo5', '🔥', 'Combo x5'], ['combo10', '🌋', 'Combo x10'], ['anak', '🧒', 'Anak Kecil'], ['kakek', '👴', 'Kakek Bijak'], ['nenek', '👵', 'Nenek Ramah'], ['hamil', '🤰', 'Ibu Hamil'], ['bayi', '👶', 'Mama & Bayi'], ['ojol', '🛵', 'Abang Ojol'], ['hujan', '🌧️', 'Pembeli Kehujanan'], ['panas', '🥵', 'Pembeli Kepanasan'], ['malam', '🌙', 'Pembeli Sore'], ['online', '📦', 'Pembeli Online'], ['misi', '🎯', 'Pemburu Misi']
];
const ALB57 = () => (F57().alb = F57().alb || {});
const albumCount57 = () => S && S.f57 ? ALBUM57.filter(a => ALB57()[a[0]]).length : 0;
function albumGet57(id) {
  if (!S || !S.f57 && !S) return; const A0 = ALB57(); if (A0[id]) return; const d = ALBUM57.find(a => a[0] === id); if (!d) return; A0[id] = 1;
  toast56(`📚 Stiker baru: ${d[1]} <b>${d[2]}</b> (${albumCount57()}/${ALBUM57.length})`, 3500); SFX.chime();
  const n = albumCount57(); if (n % 6 === 0) { const c = n * 50000; S.cash += c; setTimeout(() => { toast56(`📚 ${n} stiker! Hadiah koleksi +${rp(c)}`, 4500); confetti56(); }, 1200); }
}
function openAlbum57() {
  const A0 = ALB57();
  modal(`<h2>📚 Album Koleksi ${albumCount57()}/${ALBUM57.length}</h2><p class="muted">Kumpulkan stiker dengan melayani berbagai pelanggan & kejadian seru. Tiap 6 stiker = hadiah kas.</p>
    <div class="alb57">${ALBUM57.map(([id, i, n]) => `<div class="albc ${A0[id] ? 'got' : ''}"><span>${A0[id] ? i : '❔'}</span><small>${A0[id] ? n : '???'}</small></div>`).join('')}</div><div class="row end">${closeBtn()}</div>`); bindClose();
}
// 5c. Misi harian & mingguan + streak
const DM57 = [['serve', '🧾 Layani 15 pelanggan', 15, 120000], ['rx', '📄 Resep tepat 3×', 3, 100000], ['combo', '🔥 Capai combo x5', 5, 150000], ['happy', '😄 Buat 8 pelanggan senang', 8, 100000]];
const WM57 = [['serve', '🧾 Layani 120 pelanggan', 120, 800000], ['rx', '📄 Resep tepat 20×', 20, 600000], ['spin', '🎡 Putar roda 5×', 5, 500000]];
const MS57 = () => { const f = F57(); f.ms = f.ms || {}; const m = f.ms, today = wibDate(), wk = weekKey57();
  if (m.d !== today) { const y = prevDate(today); m.streak = m.d === y && m.allDone ? (m.streak || 0) + 1 : (m.d ? 0 : m.streak || 0); m.d = today; m.p = {}; m.claimed = {}; m.allDone = false; m.bonus = false; }
  if (m.wk !== wk) { m.wk = wk; m.wp = {}; m.wclaimed = {}; }
  m.p = m.p || {}; m.claimed = m.claimed || {}; m.wp = m.wp || {}; m.wclaimed = m.wclaimed || {}; return m; };
function weekKey57() { const d = new Date(wibDate() + 'T00:00:00Z'); const day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day); return d.toISOString().slice(0, 10); }
function msAdd57(k, n = 1) { if (!S || !S.f57 && !S) return; const m = MS57(); m.p[k] = (m.p[k] || 0) + n; m.wp[k] = (m.wp[k] || 0) + n; if (k === 'combo') { m.p.combo = Math.max(m.p.combo, n); } }
function openMissions57() {
  const m = MS57();
  const row = (arr, prog, cl, pre) => arr.map(([k, t, n, r]) => { const p = Math.min(n, prog[k] || 0), done = p >= n, got = cl[k]; return `<div class="card row"><div style="flex:1"><b>${got ? '✅' : done ? '🎁' : '⬜'} ${t}</b><div class="hbar wide"><div style="width:${p / n * 100}%"></div></div><span class="muted" style="font-size:12px">${p}/${n} · hadiah ${rp(r)}</span></div><button class="btn small ${done && !got ? 'gold' : 'sec'}" data-ms="${pre}${k}" ${done && !got ? '' : 'disabled'}>${got ? 'Diambil' : 'Ambil'}</button></div>`; }).join('');
  const allDone = DM57.every(([k, , n]) => (m.p[k] || 0) >= n);
  modal(`<h2>🎯 Misi</h2><div class="row"><span class="ptag">🔥 Streak ${m.streak || 0} hari</span><span class="muted" style="font-size:12px">Selesaikan semua misi harian berturut-turut untuk bonus streak.</span></div>
    <h3>📅 Harian</h3>${row(DM57, m.p, m.claimed, 'd:')}
    ${allDone && !m.bonus ? `<div class="card row"><div style="flex:1"><b>🌟 Bonus semua misi harian</b> +${rp(200000 + (m.streak || 0) * 50000)} (streak ${(m.streak || 0) + 1})</div><button class="btn gold small" id="msbonus">Ambil</button></div>` : ''}
    <h3>🗓️ Mingguan</h3>${row(WM57, m.wp, m.wclaimed, 'w:')}<div class="row end">${closeBtn()}</div>`);
  $$('[data-ms]').forEach(b => b.onclick = () => { const [pre, k] = b.dataset.ms.split(':'); const arr = pre === 'd' ? DM57 : WM57, prog = pre === 'd' ? m.p : m.wp, cl = pre === 'd' ? m.claimed : m.wclaimed; const it = arr.find(x => x[0] === k); if (!it || cl[k] || (prog[k] || 0) < it[2]) return; cl[k] = 1; S.cash += it[3]; SFX.level(); confetti56(); albumGet57('misi'); save(); openMissions57(); });
  if ($('#msbonus')) $('#msbonus').onclick = () => { m.bonus = true; m.allDone = true; const c = 200000 + (m.streak || 0) * 50000; S.cash += c; m.streak = (m.streak || 0) + 1; SFX.level(); confetti56(); save(); openMissions57(); };
  bindClose();
}
function missionsReady57() { if (!S || !S.f57 && !S) return 0; const m = MS57(); return DM57.filter(([k, , n]) => (m.p[k] || 0) >= n && !m.claimed[k]).length + WM57.filter(([k, , n]) => (m.wp[k] || 0) >= n && !m.wclaimed[k]).length + (DM57.every(([k, , n]) => (m.p[k] || 0) >= n) && !m.bonus ? 1 : 0); }
// 5d. Event waktu terbatas (akhir pekan) — bonus omset kecil
function weekend57() { const d = new Date(wibDate() + 'T00:00:00Z').getUTCDay(); return d === 0 || d === 6; }
const earnOld57 = earn;
earn = function (n, x, y) { if (weekend57() && n > 0) n = Math.round(n * 1.1); return earnOld57(n, x, y); };
// 5e. Emote pelanggan + bos pelanggan
const EMO_OK = ['😍', '🥰', '😄', '🤩', '👍', '💚'], EMO_BAD = ['😤', '😠', '🙄', '😒'];
const spawnOld57 = spawnCustomer;
spawnCustomer = function (...a) { const n0 = customers ? customers.length : 0; const r = spawnOld57.apply(this, a); try { if (customers && customers.length > n0) { const c = customers[customers.length - 1]; if (S.level >= 3 && !c.sultan && Math.random() < 0.05) { c.boss57 = true; c.maxPatience = (c.maxPatience || 30) * 1.3; float(640, 200, '🤑 BOS INSPEKTUR DADAKAN datang! Layani sempurna = bonus besar', '#6a1b9a'); } } } catch (e) {} return r; };
const rateOld57 = rate;
rate = function (stars, c, tag) {
  rateOld57(stars, c, tag);
  try {
    if (!c) return; c.emo57 = { e: stars >= 4 ? pick(EMO_OK) : stars <= 2 ? pick(EMO_BAD) : pick(['🙂', '😐']), t: performance.now() };
    if (stars >= 4) { msAdd57('happy'); albumGet57('ceria'); if (c.emo57.e === '😄') albumGet57('lucu'); } else if (stars <= 2) albumGet57('marah');
    albumGet57(c.type === 'rx' ? 'rx' : c.type === 'sw' ? 'sw' : 'biasa'); if (tag === 'rujuk_ok') albumGet57('rujuk');
    if (c.vip) albumGet57('vip'); if (c.sultan) albumGet57('sultan'); if (c.member) albumGet57('member');
    const lt = c.look && c.look.type; if (['anak', 'kakek', 'nenek', 'hamil'].includes(lt)) albumGet57(lt); if (lt === 'ibu_bayi') albumGet57('bayi');
    if (day && day.weather && /hujan|badai/.test(day.weather)) albumGet57('hujan'); if (day && day.weather === 'panas') albumGet57('panas'); if (day && day.t > (day.len || 600) * 0.7) albumGet57('malam');
    msAdd57('serve'); if (tag === 'rx_ok') msAdd57('rx');
    const cb = J56.combo; if (cb > 0) msAdd57('combo', cb); if (cb >= 5) albumGet57('combo5'); if (cb >= 10) albumGet57('combo10');
    if (c.boss57 && stars >= 4) { const b = 150000 + S.level * 20000; S.cash += b; albumGet57('boss'); confetti56(); SFX.level(); float(c.x, c.y - 190, `🤑 Bos puas! Bonus +${rp(b)}`, '#6a1b9a'); }
    else if (c.boss57) float(c.x, c.y - 190, '🤑 Bos kurang puas… lain kali!', '#6a1b9a');
  } catch (e) {}
};
const drawCustomerOld57 = drawCustomer;
drawCustomer = function (c) {
  drawCustomerOld57(c);
  try {
    if (c.boss57) { emoji(ctx, '🤑', c.x, c.y - 118, 26); ctx.fillStyle = '#6a1b9a'; ctx.font = '900 11px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('BOS', c.x, c.y - 136); }
    if (c.emo57) { const age = (performance.now() - c.emo57.t) / 1800; if (age < 1) { ctx.save(); ctx.globalAlpha = 1 - age * age; const y = c.y - 100 - age * 30; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c.x + 26, y, 18, 0, 7); ctx.fill(); ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 2; ctx.stroke(); emoji(ctx, c.emo57.e, c.x + 26, y + 1, 22); ctx.restore(); } }
  } catch (e) {}
};
// 5f. Maskot Punai menyapa & popup hasil offline dibuat meriah
let mascot57T = 40;
function mascot57(dt) {
  mascot57T -= dt; if (mascot57T > 0 || !$('#modal').classList.contains('hidden') || !S) return; mascot57T = 150 + Math.random() * 90;
  const lines = ['🐦 Punai: Semangat terus, Bos!', '🐦 Punai: Jangan lupa isi stok ya~', '🐦 Punai: Senyum itu gratis, lho!', '🐦 Punai: Combo terus, biar cuan!', '🐦 Punai: Cuit! Ada misi yang bisa diambil?'];
  const ready = missionsReady57(); toast56(ready ? `🐦 Punai: Ada ${ready} hadiah misi menunggu! Buka ☰ Lainnya → 🎯 Misi` : pick(lines), 5000);
}
const offlineOld57 = offlineModal;
offlineModal = function (o, next) {
  offlineOld57(o, next); try { const box = $('#mbox .card.center'); if (box && o.gain > 0) { box.insertAdjacentHTML('afterbegin', '<div class="off57">🐦💰✨</div>'); confetti56(); SFX.level(); } const ok = $('#ok'); if (ok && o.gain > 0) ok.textContent = '💰 Ambil hasil!'; } catch (e) {}
};
// ---------- menu & tombol terapung fun ----------
menuGrid56 = function () {
  const T = [['seru', '🎪', 'Seru'], ['coin', '🪙', 'Meme Coin Lab'], ['lux', '🏎️', 'Aset Mewah'], ['profil', '👤', 'Profil & Prestasi'], ['rank', '🏆', 'Peringkat Bulanan'], ['auto', '👔', 'Manajer & Auto'], ['hq', '🏢', 'Kantor Pusat'], ['online', '🛒', 'Pesanan Online'], ['kasir', '🧾', 'Slot Kasir'], ['diamond', '💎', 'Toko 💎'], ['spin', '🎡', 'Roda Harian'], ['misi57', '🎯', 'Misi & Streak'], ['album', '📚', 'Album Koleksi'], ['fb', '💬', 'Saran & Keluhan'], ['fs', '⛶', 'Layar Penuh'], ['tut', '🎓', 'Ulangi tutorial'], ['help', '❓', 'Bantuan']];
  if (canInstallUi()) T.push(['inst', '📲', 'Instal Aplikasi']);
  return `<div class="m56grid">${T.map(([k, i, n]) => { const lk = LV56[k] && !unlocked56(k); const badge = k === 'spin' && spinReady57() ? '<small class="bdg57">GRATIS</small>' : k === 'misi57' && missionsReady57() ? `<small class="bdg57">${missionsReady57()}</small>` : ''; return `<button class="m56 ${lk ? 'lk' : ''}" data-m56="${k}"><span>${i}</span><b>${n}</b>${lk ? `<small>🔒 Lv ${LV56[k]}</small>` : badge}</button>`; }).join('')}</div>
    <label class="row" style="gap:6px;margin:2px 0 8px;justify-content:flex-start"><input type="checkbox" id="ul56" ${S.ul56all ? 'checked' : ''}> 🔓 Tampilkan semua fitur sekarang (untuk pemain berpengalaman)</label>`;
};
bindMenuGrid56 = function () {
  $$('[data-m56]').forEach(b => b.onclick = () => { SFX.click(); const k = b.dataset.m56, tb = k === 'hq' ? null : $(`#toolbar [data-act="${k}"]`);
    if (tb) return tb.onclick();
    ({ hq: () => openHQ('kantor'), lux: () => openLux(), profil: () => openProfilHub(), auto: () => openAuto(), coin: () => openCoinLab('pasar', null), tut: () => { closeModal(); tutStart56(true); }, help: () => openHelp(), inst: () => installPrompt(true), spin: () => openSpin57(), misi57: () => openMissions57(), album: () => openAlbum57(), fb: () => openFeedback57(), fs: () => { closeModal(); toggleFullscreen(); } })[k]();
  });
  const u = $('#ul56'); if (u) u.onchange = () => { S.ul56all = u.checked; S.newf56 = []; save(); applyToolbar56(); openMenu(); };
};
function funUi57() {
  let f = $('#funfab57'); if (!f) { f = document.createElement('button'); f.id = 'funfab57'; $('#game').appendChild(f); f.onclick = () => { SFX.click(); if (spinReady57()) openSpin57(); else openMissions57(); }; }
  const show = !!S && S.level >= 2 && $('#modal').classList.contains('hidden');
  f.classList.toggle('on', show); const n = missionsReady57(), sp = spinReady57();
  f.innerHTML = sp ? '🎡<small>Roda!</small>' : `🎯${n ? `<i>${n}</i>` : ''}`;
  f.classList.toggle('pulse57', sp || n > 0);
  let ev = $('#ev57'); if (!ev) { ev = document.createElement('div'); ev.id = 'ev57'; $('#game').appendChild(ev); }
  ev.textContent = weekend57() ? '🎉 Event Akhir Pekan: omset +10%' : ''; ev.classList.toggle('on', weekend57() && show);
}
function sanitize57(m) { m.f57 = m.f57 && typeof m.f57 === 'object' ? m.f57 : {}; if (m.hq) m.hq.o57 = Object.assign({ up: [], meet: '', visits: 0 }, m.hq.o57 || {}); return m; }
function whatsNew57(n) {
  if (S.seen57 !== false) return n(); S.seen57 = true; save();
  modal(`<h2>🆕 v5.7 — Lebih penuh, lebih seru!</h2><ul class="wn"><li>⛶ Layar penuh sungguhan: game memenuhi layar HP, tombol ⛶ untuk layar penuh.</li><li>📲 Tombol <b>Instal Aplikasi</b> selalu terlihat kalau belum terinstal.</li><li>💬 <b>Saran & Keluhan</b> di ☰ Lainnya.</li><li>🏢 <b>Kantor Pusat</b> kini hidup: staf berjalan, piala, rapat pagi, dekorasi.</li><li>🎡 Roda harian, 🎁 kotak misteri, 🎯 misi harian/mingguan + streak, 📚 album stiker, 😍 emote pelanggan, 🤑 bos pelanggan, 🎉 event akhir pekan.</li></ul><div class="row end"><button class="btn" id="wnok">Gas!</button></div>`);
  $('#wnok').onclick = () => { closeModal(); n(); };
}
let t57 = 0, fbT57 = 0;
function ui57() {
  if (!S) { installUi(); return; }
  try { installUi(); funUi57(); mascot57(1); if (weekend57()) {} } catch (e) { loopErr(e); }
}
setInterval(ui57, 1000); setTimeout(() => { fit(); fbFlush57(); }, 1200);

window.__booted = true;
try { window.__splashDone && window.__splashDone(); } catch (e) {}
window.__game = { openFeedback57, openSpin57, openMissions57, openAlbum57, fbDoc57, fbFlush57, FB57, albumGet57, msAdd57, MS57, PADX: () => PADX, PADY: () => PADY, LW: () => LW, LH: () => LH, isDev57, trophies57, applyToolbar56, unlocked56, pickCase56, tutStart56, get J56() { return J56; }, get TB56() { return TB56; }, LV56, juice56, onLevel56, sanitize56, whatsNew56, menuGrid56, confetti56, firstS56: () => first56(), get customers() { return customers; }, rate: (...a) => rate(...a), addXP: (...a) => addXP(...a), openAuto, brAuto, bgTick, buyMgr, buyStaff55, hireMpAdmin, openMpAdmin, apAssign, apWorkers, get AP() { return AP; }, installPrompt, canInstallUi, whatsNew55, sanitize55, storeObj, brWages55, get loopErrs() { return LOOPERR; }, get switching() { return switching; }, spriteCount: () => spriteCache.size, kasSan, checkout, finalizeCheckout, openSeru, openCoinLab, coinLaunch, coinBuy, coinSell, coinPost, coinTickAll, coinTickOne, coinById, coinMake, coinUi, coinPrice, coinMcap, coinNpcSpawn, openPet, petXp, openWeather, weatherFor, wetDay, openRacik, racikPlay, openLangka, addRare, openCelebAlbum, celebSpawn, celebReveal, openRival, rivalNewDay, showRivalResult, rivalGot, passOnline, passiveDay, coinSan, get day() { return day; }, closeModal, isPaused: () => paused, spawnCustomer, openOnline, mpGen, mpPack, mpDispatch, mpUnits, openFleet, openKasirs, buyKasir, kasAssign, openFriends, openChat, openPeek, pollSocial, pushPublic, publicSummary, ipoGo, ipoDaily, ipoTrade, ipoFund, ipoReady, IPO, SOC, devPrompt, unreadN, storeName, crewName, crewLook, storeOmset, allOmset, buyInterior, openInterior, openToko, openProfilHub, startTour, openHelp, openGiftSend, openGiftInbox, registerCode, refreshInbox, playerCode, giftBlock, nextActions, ceremony, firstVisit, rollBranchGoals, goalProg, seasons, usedNames, dedupeCrew, sanitize, runInspection, fixIssues, openLux, buyLux, openGarage, toggleBrpop, impulseGrab, get day() { return day; }, openHQ, HQACT, hqEndDay, hqStartDay, netWorth, storeSim, switchStore, openBranchNow, locCost, branchSlots, hqCatchUp, EVENTS, showEvent, tenderOffer, rollWeekly, passiveDay, investTick, curLoc, locMinLevel, sanitizeHQ, hqRent, bizDaily, get HQ() { return S.hq; }, vipOn, activeComp, openComp, freeDia, cashCost, diaDisc, compCheckout, compServeCounter, hireComp, upgradeComp, claimVip, vipDaily, updateCompanion, get comp() { return comp; }, changeRep, rate, earn, addXP, openKasir, finalizeCheckout, openProfile, devCheck, buyPremium, applyWallet, deliverOrders, get lbCache() { return lbCache; }, get session() { return session; }, get BK() { return BK; }, startGuest, startUser, begin, authScreen, nameScreen, validateName, openSPG, openReviews, openLeaderboard, openAchievements, openQuiz, openTemp, runInspection, rewardCheck, loginReward, cloudSave, submitLB, trafficMult, diaPrice, checkout, tapFloor, openMenu, version: GAME_VERSION, get S() { return S; }, get day() { return day; }, get customers() { return customers; }, spawnCustomer, pickingModal, upsellModal, openDiamond, openUpgrade, openStock, openDelivery, openMissions, closeModal, qty, rp, get K() { return K; } };
// ===================== v5.8 TOP UP 💎 (DOKU) =====================
// Permata HANYA bertambah lewat klaim ke server setelah webhook DOKU terverifikasi (sekali per pesanan, nonce idempoten).
function topupSan(t) { t = t && typeof t === 'object' ? t : {}; const n = t.nonces && typeof t.nonces === 'object' ? t.nonces : {}; return { claimed: Array.isArray(t.claimed) ? t.claimed.filter(x => typeof x === 'string').slice(-300) : [], nonces: Object.fromEntries(Object.entries(n).filter(([k, v]) => typeof v === 'string').slice(-50)), last: typeof t.last === 'string' ? t.last : '' }; }
const TU58 = { orders: null, loading: false, err: '', claiming: false, tab: '', pollUntil: 0, pollT: 0 };
const TU_ST58 = { PENDING: ['⏳', 'Menunggu pembayaran', '#1565c0'], PAID: ['✅', 'Lunas', '#0b7a5a'], FAILED: ['❌', 'Gagal', '#c62828'], EXPIRED: ['⌛', 'Kedaluwarsa', '#757575'] };
const tuOn58 = () => !!(window.Payment && window.Payment.configured);
const tuUser58 = () => !!(session && session.kind === 'user' && BK);
function tuDate58(ms) { return ms ? new Date(ms).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB' : '-'; }
function tuRefresh58() { if (TU58.tab && !$('#modal').classList.contains('hidden') && $('#mbox [data-tu58]')) openDiamond(TU58.tab); }
async function tuLoad58(silent) {
  if (!tuOn58() || !tuUser58() || TU58.loading) return;
  TU58.loading = true; if (!silent) tuRefresh58();
  try { TU58.orders = await window.Payment.orders({ BK }); TU58.err = ''; } catch (e) { TU58.err = e.message || 'gagal memuat'; }
  TU58.loading = false; await tuClaimAll58(); tuRefresh58(); tuPollKick58();
}
async function tuClaimAll58() {
  if (TU58.claiming || !tuUser58() || !TU58.orders) return 0;
  if (ds511On() && !DS511.ready) { await ds511Flush(); if (!DS511.ready) return 0; }
  TU58.claiming = true; let got = 0; const S0 = S;
  try {
    for (const o of TU58.orders) {
      if (o.status !== 'PAID' || S.topup.claimed.includes(o.invoice)) continue;
      if (o.claimed && !S.topup.nonces[o.invoice]) continue; // sudah diklaim di perangkat/progres lain
      let nonce = S.topup.nonces[o.invoice];
      if (!nonce) { nonce = 'v511-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); S.topup.nonces[o.invoice] = nonce; save(); } // simpan nonce SEBELUM klaim → aman bila koneksi putus
      let r = null; try { r = await window.Payment.claim(o.invoice, nonce, { BK }); } catch (e) { continue; }
      if (S !== S0) break; // progres berganti di tengah jalan
      if (r && r.ok && !S.topup.claimed.includes(o.invoice)) {
        if (r.serverCredited) ds511Server(r.balance); else if (r.serverCredited) ds511Server(r.balance); else if (r.serverCredited) ds511Server(r.balance); else if (r.serverCredited) ds511Server(r.balance); else S.diamonds += r.diamonds; S.topup.claimed.push(o.invoice); delete S.topup.nonces[o.invoice]; o.claimed = true; got += r.diamonds;
        S.stats.diaTopup = (S.stats.diaTopup || 0) + r.diamonds; save(); cloudSave(true);
      } else if (r && r.alreadyClaimed) { delete S.topup.nonces[o.invoice]; save(); }
    }
  } finally { TU58.claiming = false; }
  if (got) { hudCache = ''; staticKey = ''; try { SFX.level(); } catch (e) {} tuCelebrate58(got); }
  return got;
}
function tuCelebrate58(n) {
  float(640, 280, '💎 Top up masuk: +' + n.toLocaleString('id-ID') + ' 💎', '#7b1fa2');
  const open = !$('#modal').classList.contains('hidden'), inShop = open && $('#mbox [data-tu58]');
  if (open && !inShop) return;
  modal('<h2>💎 Top Up Berhasil!</h2><div class="card center tu-ok"><div style="font-size:60px">💎</div><b style="font-size:24px">+' + n.toLocaleString('id-ID') + ' permata</b><br><span class="muted">Pembayaran terverifikasi DOKU. Permata sudah masuk ke akunmu. Terima kasih sudah mendukung Apotek Sehat Mart! 🙏</span><div style="margin-top:6px">Saldo sekarang: <b>💎 ' + S.diamonds.toLocaleString('id-ID') + '</b></div></div><div class="row end"><button class="btn sec" id="tuh">🧾 Riwayat</button><button class="btn gold" id="x">Mantap!</button></div>');
  $('#tuh').onclick = () => openDiamond('riwayat'); bindClose();
}
function tuPending58() { return (TU58.orders || []).some(o => o.status === 'PENDING' && o.expiresAt > Date.now() - 30 * 60e3); }
function tuPollKick58(force) {
  if (force) TU58.pollUntil = Date.now() + 20 * 60e3;
  if (TU58.pollT || !(tuPending58() && Date.now() < TU58.pollUntil)) return;
  TU58.pollT = setTimeout(async () => { TU58.pollT = 0; if (document.visibilityState === 'visible') await tuLoad58(true); else tuPollKick58(); }, 7000);
}
async function tuBuy58(id, btn) {
  if (!tuOn58()) return;
  if (!tuUser58()) { alert('Masuk dengan akun email dulu agar permata tersimpan di akunmu.'); return; }
  const pkg = D.diamondPackages.find(p => p.id === id); if (!pkg) return;
  let w = null; try { w = window.open('', '_blank'); if (w) w.document.write('<title>DOKU</title><p style="font-family:sans-serif;padding:24px;font-size:18px">⏳ Membuka halaman pembayaran DOKU…</p>'); } catch (e) { w = null; } // dibuka saat klik → tidak diblokir popup
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Memproses…'; }
  try {
    const o = await window.Payment.createOrder(pkg, { BK });
    S.topup.last = o.invoice; save();
    TU58.orders = [{ invoice: o.invoice, packageId: id, diamonds: o.diamonds, amount: o.amount, status: 'PENDING', paymentUrl: o.paymentUrl, createdAt: Date.now(), expiresAt: o.expiresAt, claimed: false, paidAt: 0, channel: '' }, ...(TU58.orders || []).filter(x => x.invoice !== o.invoice)];
    if (w && !w.closed) { w.location.href = o.paymentUrl; tuPollKick58(true); openDiamond('riwayat'); }
    else { await Promise.race([cloudSave(true), new Promise(r => setTimeout(r, 3000))]); location.href = o.paymentUrl; }
  } catch (e) { try { if (w) w.close(); } catch (x) {} alert('Top up gagal: ' + e.message); openDiamond('paket'); }
}
function tuPayLink58(url) { const w = window.open(url, '_blank'); if (!w) location.href = url; tuPollKick58(true); }
function tuPaketHtml58() {
  const dv = D.diamond.directValue, ex = D.diamond.exchangeValue, live = tuOn58(), user = tuUser58();
  const head = !live ? '<div class="demo">🔒 <b>Top up segera hadir</b> — pembayaran belum aktif. Tombol beli dinonaktifkan dan <b>tidak memberi permata apa pun</b>.</div>'
    : !user ? '<div class="demo">🔐 <b>Top up butuh akun.</b> Masuk/daftar dengan email dulu agar permata tersimpan di akunmu (progres tamu bisa dipindahkan saat masuk).</div>'
    : '<div class="card small tu-info">💳 Bayar lewat <b>DOKU</b>: Virtual Account bank, Alfamart/Indomaret & metode lain yang tampil di halaman DOKU. Permata <b>masuk otomatis</b> setelah pembayaran terverifikasi server.</div>';
  const pend = (TU58.orders || []).filter(o => o.status === 'PENDING' && o.paymentUrl).length;
  return head + (pend ? '<div class="card small tu-pend">⏳ Ada <b>' + pend + '</b> pembayaran menunggu. <button class="btn small" data-dt="riwayat">Lihat</button></div>' : '')
    + '<div class="grid tu-grid">' + D.diamondPackages.map(p => '<div class="card row tu-pk' + (p.hot ? ' hot' : '') + '">' + (p.hot ? '<span class="tu-hot">' + p.hot + '</span>' : '') + '<span style="font-size:40px">💎</span><div style="flex:1"><b>' + p.label + '</b>' + (p.tag ? ' <span class="ptag ok">' + p.tag + '</span>' : '') + '<br><b style="font-size:20px">' + p.diamonds + ' 💎</b> <span class="muted">· ≈ ' + rpShort(p.diamonds * dv) + ' nilai belanja</span></div>'
      + (live && user ? '<button class="btn gold" data-tubuy="' + p.id + '">' + p.price + '</button>' : '<button class="btn sec" disabled>' + (live ? p.price : 'Segera hadir') + '</button>') + '</div>').join('') + '</div>'
    + '<div class="row"><button class="btn sec small" data-dt="riwayat">🧾 Riwayat Top Up</button><span class="muted" style="font-size:13px">Harga sudah termasuk biaya. Permata adalah item dalam game (tidak bisa diuangkan). Masalah pembayaran? Pakai menu Saran & Keluhan.</span></div>'
    + '<h3>Tukar permata → modal <span class="muted" style="font-size:13px">(kurang untung, tidak disarankan)</span></h3><div class="row"><button class="btn sec" id="ex" ' + (S.diamonds < 10 ? 'disabled' : '') + '>10 💎 → ' + rp(ex * 10) + '</button><span class="muted">1 💎 = ' + rp(dv) + ' kalau dipakai langsung. 💎 gratis kecil: naik level, misi, login harian.</span></div>';
}
function tuRiwayatHtml58() {
  if (!tuOn58()) return '<div class="demo">🔒 Top up belum aktif.</div>';
  if (!tuUser58()) return '<div class="demo">🔐 Masuk dengan akun email untuk melihat riwayat top up.</div>';
  if (!TU58.orders && !TU58.loading) setTimeout(() => tuLoad58(), 0);
  const list = TU58.orders || [];
  const rows = list.map(o => { const st = TU_ST58[o.status] || ['•', o.status, '#555'], pk = D.diamondPackages.find(p => p.id === o.packageId);
    const done = o.status === 'PAID' && (o.claimed || S.topup.claimed.includes(o.invoice));
    const act = o.status === 'PENDING' && o.paymentUrl ? '<button class="btn gold small" data-tupay="' + o.invoice + '">💳 Bayar</button>' : o.status === 'PAID' ? (done ? '<span class="ptag ok">💎 masuk</span>' : '<button class="btn small" data-tuclaim="1">💎 Ambil</button>') : '';
    return '<div class="card row tu-row"><span style="font-size:26px">' + st[0] + '</span><div style="flex:1"><b>' + (pk ? pk.label : o.packageId) + ' · ' + o.diamonds + ' 💎</b> <span class="tu-st" style="background:' + st[2] + '">' + st[1] + '</span><br><span class="muted" style="font-size:12px">' + rp(o.amount) + ' · ' + tuDate58(o.createdAt) + (o.paidAt ? ' · dibayar ' + tuDate58(o.paidAt) : '') + (o.channel ? ' · ' + o.channel.replace(/_/g, ' ') : '') + '<br>No. ' + o.invoice + '</span></div>' + act + '</div>'; }).join('');
  return '<div class="row between"><b>🧾 Riwayat Top Up</b><span><button class="btn sec small" id="turef">' + (TU58.loading ? '⏳ Memuat…' : '🔄 Cek status') + '</button> <button class="btn small" data-dt="paket">💎 Top Up</button></span></div>'
    + (TU58.err ? '<div class="demo">⚠️ ' + esc(TU58.err) + '</div>' : '')
    + (tuPending58() ? '<div class="card small tu-pend">⏳ Selesaikan pembayaran di halaman DOKU. Status diperbarui otomatis; permata langsung masuk begitu lunas.</div>' : '')
    + (rows ? '<div class="tu-list">' + rows + '</div>' : (TU58.loading || !TU58.orders ? '<div class="muted center">⏳ Memuat riwayat…</div>' : '<div class="muted center">Belum ada top up.</div>'));
}
function tuBind58() {
  $$('[data-tubuy]').forEach(b => b.onclick = () => tuBuy58(b.dataset.tubuy, b));
  $$('[data-tupay]').forEach(b => b.onclick = () => { const o = (TU58.orders || []).find(x => x.invoice === b.dataset.tupay); if (o && o.paymentUrl) tuPayLink58(o.paymentUrl); });
  $$('[data-tuclaim]').forEach(b => b.onclick = () => tuLoad58());
  if ($('#turef')) $('#turef').onclick = () => tuLoad58();
}
function tuOnBegin58() {
  let inv = ''; try { const q = new URLSearchParams(location.search); inv = q.get('topup') || ''; if (inv) { q.delete('topup'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } } catch (e) {}
  if (!tuOn58() || !tuUser58()) return;
  if (inv) TU58.pollUntil = Date.now() + 20 * 60e3;
  tuLoad58(true).then(() => { if (inv && $('#modal').classList.contains('hidden')) openDiamond('riwayat'); });
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && tuOn58() && tuUser58() && S && (tuPending58() || !TU58.orders)) tuLoad58(true); });
window.__topup = { TU58, tuLoad58, tuClaimAll58, tuBuy58, topupSan, tuOnBegin58 };
// ===== V59 BEGIN =====

// ===================== v5.9: LAYAR PENUH SUNGGUHAN, HUD SIMPEL, MEJA RESEP, PRODUK SENDIRI, RESTOK SEMUA, TUTORIAL =====================
const V59 = { mode: '', k: 1, colW: 0, sc: 1 };
const ins59 = () => { const cs = getComputedStyle(probe); return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 }; };
// ---------- 1+2. tata letak: kanvas memenuhi layar, HUD di kolom samping (HP landscape) atau pita atas/bawah ----------
fit = function () {
  if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const g = $('#game'), vv = window.visualViewport;
  let vw = Math.max(innerWidth, document.documentElement.clientWidth || 0), vh = Math.max(innerHeight, document.documentElement.clientHeight || 0);
  if (vv && vv.scale === 1) { vw = Math.max(vw, vv.width); vh = Math.max(vh, vv.height); }
  vw = Math.max(200, vw); vh = Math.max(200, vh);
  const ins = ins59(), portrait = vh > vw * 1.05, asp = vw / vh;
  let mode = portrait ? 'port' : asp >= 1.9 ? 'wide' : 'std', k, sc, colW = 0;
  if (mode === 'wide') { k = Math.max(0.72, Math.min(1.35, vh / 430)); colW = Math.round(90 * k); const side = 2 * Math.max(ins.l, ins.r); sc = Math.min((vw - side - 2 * colW) / W, vh / 690); }
  else if (mode === 'std') { sc = Math.min(vw / W, vh / H); k = Math.max(0.62, Math.min(1.6, sc)); }
  else { sc = vw / W; k = Math.max(0.8, Math.min(1.15, vw / 430)); }
  LW = vw / sc; LH = vh / sc; PADX = (LW - W) / 2; PADY = (LH - H) / 2;
  g.style.width = LW + 'px'; g.style.height = LH + 'px'; cv.style.width = LW + 'px'; cv.style.height = LH + 'px';
  g.style.transform = 'scale(' + sc + ')'; g.style.left = '0px'; g.style.top = '0px'; g.dataset.scale = sc;
  g.style.setProperty('--lw', LW + 'px'); g.style.setProperty('--lh', LH + 'px');
  const kk = Math.max(0.6, Math.min(2, sc * Math.min(2, window.devicePixelRatio || 1)));
  if (Math.abs(kk - K) > 0.01 || cv.width !== Math.round(LW * kk) || cv.height !== Math.round(LH * kk)) { K = kk; cv.width = Math.round(LW * K); cv.height = Math.round(LH * K); spriteCache.clear(); staticKey = ''; }
  V59.mode = mode; V59.k = k; V59.colW = colW; V59.sc = sc;
  document.body.dataset.m59 = mode;
  const ui = $('#ui59'); if (ui) { ui.style.setProperty('--k', k.toFixed(3)); ui.style.setProperty('--colw', colW + 'px'); ui.style.setProperty('--band', (mode === 'std' ? Math.max(0, PADY * sc) : 0) + 'px'); }
  // modal di HP: perbesar sedikit agar terbaca (zoom), tetap muat di layar
  const z = mode === 'port' ? 2 : sc < 0.7 ? 1.12 : 1;
  g.style.setProperty('--mz', z.toFixed(3));
  window.scrollTo(0, 0);
};
addEventListener('resize', () => fit()); if (window.visualViewport) visualViewport.addEventListener('resize', () => fit());
// world → koordinat layar (px viewport)
function w2v59(x, y) { const r = $('#game').getBoundingClientRect(), s = r.width / LW; return { x: r.left + (x + PADX) * s, y: r.top + (y + PADY) * s, s }; }
// ---------- pengganti "gambar tambahan kiri/kanan": lanjutan toko yang menyatu (lantai, dinding, plafon, teras) ----------
function drawExt59() {
  const th = theme(), x0 = -PADX - 2, x1 = W + PADX + 2, yT = Math.min(0, -PADY) - 2, yB = Math.max(H, H + PADY) + 2;
  ctx.save(); ctx.setTransform(K, 0, 0, K, PADX * K, PADY * K);
  // plafon (dengan panel lampu tanam)
  const cg = ctx.createLinearGradient(0, yT, 0, TOP); cg.addColorStop(0, shade(th.wall, 0.78)); cg.addColorStop(1, shade(th.wall, 0.95)); ctx.fillStyle = cg; ctx.fillRect(x0, yT, x1 - x0, TOP - yT + 1);
  for (let x = Math.floor(x0 / 160) * 160 + 40; x < x1; x += 160) { const lg = ctx.createLinearGradient(0, TOP - 30, 0, TOP - 18); lg.addColorStop(0, '#fffde7'); lg.addColorStop(1, '#fff59d'); rr(ctx, x, TOP - 30, 80, 10, 4, lg); ctx.fillStyle = 'rgba(255,253,231,.18)'; ctx.beginPath(); ctx.moveTo(x - 6, TOP - 20); ctx.lineTo(x + 86, TOP - 20); ctx.lineTo(x + 110, TOP); ctx.lineTo(x - 30, TOP); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x0, TOP - 3, x1 - x0, 3);
  // teras depan (di bawah lantai toko) + keset
  const tg = ctx.createLinearGradient(0, BOTTOM, 0, yB); tg.addColorStop(0, '#9aa7ad'); tg.addColorStop(0.12, '#c9d2d6'); tg.addColorStop(1, '#aeb9be'); ctx.fillStyle = tg; ctx.fillRect(x0, BOTTOM, x1 - x0, yB - BOTTOM);
  ctx.strokeStyle = 'rgba(70,85,92,.25)'; ctx.lineWidth = 1; for (let y = BOTTOM + 18; y < yB; y += 22) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
  for (let x = Math.floor(x0 / 70) * 70; x < x1; x += 70) for (let y = BOTTOM + 18, r = 0; y < yB; y += 22, r++) { ctx.beginPath(); ctx.moveTo(x + (r % 2) * 35, y); ctx.lineTo(x + (r % 2) * 35, y + 22); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(x0, BOTTOM, x1 - x0, 2); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x0, BOTTOM + 2, x1 - x0, 3);
  { const mg = ctx.createLinearGradient(0, BOTTOM + 6, 0, BOTTOM + 40); mg.addColorStop(0, '#5d4037'); mg.addColorStop(1, '#3e2723'); rr(ctx, 4, BOTTOM + 8, 92, 30, 6, mg); ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 1.5; ctx.strokeRect(9, BOTTOM + 12, 82, 22); txt(ctx, 'SELAMAT DATANG', 50, BOTTOM + 23, 8, '#ffcc80'); }
  // lantai & dinding di area samping (hanya bila layar lebih lebar dari 16:9)
  if (PADX > 0.5) {
    const tw = 64, td = 32, xs = y => (BOTTOM - y) * SKEW;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, WALL_B, -x0 + 0.5, BOTTOM - WALL_B); ctx.rect(W - 0.5, WALL_B, x1 - W + 0.5, BOTTOM - WALL_B); ctx.clip();
    for (let yb = BOTTOM, r = 0; yb > WALL_B; yb -= td, r++) { const yt = Math.max(WALL_B, yb - td);
      const kA = Math.floor((x0 - xs(yt)) / tw) - 1, kB = Math.ceil((x1 - xs(yb)) / tw) + 1;
      for (let kq = kA; kq <= kB; kq++) { const xb = kq * tw + xs(yb), xt = kq * tw + xs(yt); if (xt + tw < x0 || xb > x1 || (xb > 0 && xt + tw < W)) continue; poly(ctx, [[xb, yb], [xb + tw, yb], [xt + tw, yt], [xt, yt]], (kq + r) % 2 ? th.floor1 : th.floor2, 'rgba(0,0,0,.05)'); } }
    const lg = ctx.createRadialGradient(520, 360, 60, 520, 360, 760); lg.addColorStop(0, 'rgba(255,255,255,.38)'); lg.addColorStop(1, 'rgba(0,0,0,.10)'); ctx.fillStyle = lg; ctx.fillRect(x0, WALL_B, x1 - x0, BOTTOM - WALL_B);
    const fg = ctx.createLinearGradient(0, WALL_B, 0, WALL_B + 40); fg.addColorStop(0, 'rgba(0,0,0,.14)'); fg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = fg; ctx.fillRect(x0, WALL_B, x1 - x0, 40);
    ctx.restore();
    // dinding & jendela samping digambar sendiri (v5.10: tidak lagi dicerminkan → teks tidak terbalik) + dekor berdiri
    { const envOn = !!locStyle().env, sy = envOn ? 0 : TOP; sideWall510(sy, x0, x1); decoDraw510(); }
    // bayangan halus sudut ruangan
    const sl = ctx.createLinearGradient(x0, 0, 0, 0); sl.addColorStop(0, 'rgba(0,0,0,.10)'); sl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sl; ctx.fillRect(x0, TOP, -x0, BOTTOM - TOP);
    const sr = ctx.createLinearGradient(W, 0, x1, 0); sr.addColorStop(0, 'rgba(0,0,0,0)'); sr.addColorStop(1, 'rgba(0,0,0,.10)'); ctx.fillStyle = sr; ctx.fillRect(W, TOP, x1 - W, BOTTOM - TOP);
  }
  ctx.restore();
}
drawPad57 = drawExt59;
// ---------- HUD & dok tombol (DOM di atas kanvas, ukuran px layar, sadar safe-area) ----------
function initUi59() {
  if ($('#ui59')) return;
  const ui = document.createElement('div'); ui.id = 'ui59';
  ui.innerHTML = '<div id="hud59"><div class="hg59 hst59"></div><div class="hg59 hsy59"></div></div>'
    + '<div id="dock59">'
    + '<button class="dk59 restok" data-d59="restok" aria-label="Restok Semua"><i>📦</i><b>Restok Semua</b><s class="bd59"></s></button>'
    + '<button class="dk59 hq" data-d59="hq" aria-label="Kantor Pusat"><i>🏛️</i><b>Kantor Pusat</b><s class="bd59"></s></button>'
    + '<button class="dk59 topup" data-d59="topup" aria-label="Top Up permata"><i>💎</i><b>Top Up</b><s class="bd59"></s></button>'
    + '<button class="dk59 menu" data-d59="menu" aria-label="Menu"><i>☰</i><b>Menu</b><s class="bd59"></s></button></div>'
    + '<div id="tut59" class="hidden"></div>';
  document.body.appendChild(ui);
  const st = ui.querySelector('.hst59'), sy = ui.querySelector('.hsy59');
  const pill = (cls, ...els) => { const d = document.createElement('div'); d.className = 'p59 ' + cls; els.forEach(e => e && d.appendChild(e)); return d; };
  const tb = document.querySelector('#hud .timebar'), xb = document.querySelector('#hud .xpbar');
  st.appendChild(pill('day', $('#h-day'), tb));
  st.appendChild(pill('cash', $('#h-cash')));
  const dia = pill('dia', $('#h-dia')); dia.insertAdjacentHTML('beforeend', '<span class="plus59">+</span>'); dia.onclick = () => { SFX.click(); openTopup59(); }; st.appendChild(dia);
  st.appendChild(pill('lvl', $('#h-lvl'), xb));
  st.appendChild(pill('rep', $('#h-rep'), $('#h-weather')));
  const stc = document.createElement('button'); stc.id = 'h-store59'; stc.className = 'p59 store hidden'; stc.onclick = () => { SFX.click(); storeSwitch59(); }; sy.appendChild(stc);
  ['#h-mute', '#h-fs'].forEach(s => { const e = $(s); if (e) { e.classList.add('p59', 'ib59'); sy.appendChild(e); } });
  const sc = $('#sync'); if (sc) sy.appendChild(sc);
  ['#toast56', '#combo56', '#netbanner'].forEach(s => { let e = $(s); if (!e) { e = document.createElement('div'); e.id = s.slice(1); if (s === '#netbanner') e.className = 'hidden'; } ui.appendChild(e); });
  ui.querySelectorAll('[data-d59]').forEach(b => b.onclick = () => { SFX.click(); audio(); ({ restok: () => openRestock59(), hq: () => openKantor59(), topup: () => openTopup59(), menu: () => openMenu59() })[b.dataset.d59](); });
  document.body.classList.add('v59');
  { const mo = () => document.body.classList.toggle('mo59', !$('#modal').classList.contains('hidden')); new MutationObserver(mo).observe($('#modal'), { attributes: true, attributeFilter: ['class'] }); mo(); }
  fit();
}
// koin terbang ke kas (koordinat layar yang benar di semua ukuran)
coinFly56 = function (x, y) {
  const t = $('#h-cash'), ui = $('#ui59'); if (!t || !ui) return; const a = w2v59(x, y), tr = t.getBoundingClientRect(); if (!tr.width) return;
  const c = document.createElement('div'); c.className = 'coin59'; c.textContent = '🪙'; c.style.left = a.x + 'px'; c.style.top = a.y + 'px'; ui.appendChild(c);
  requestAnimationFrame(() => { c.style.left = (tr.left + tr.width / 2) + 'px'; c.style.top = (tr.top + tr.height / 2) + 'px'; c.style.opacity = '0.2'; c.style.transform = 'translate(-50%,-50%) scale(.6)'; });
  setTimeout(() => c.remove(), 750);
};
// tombol terapung lama (instal, roda, event, petunjuk) dilebur ke Menu → tidak ada lagi yang menutupi layar/tombol
funUi57 = function () {}; hintTick56 = function () { const h = $('#hint56'); if (h) h.remove(); };
installUi = function () { const f = $('#instfab57'); if (f) f.remove(); };
// ---------- badge kecil di dok ----------
function badges59() {
  if (!S || !day) return;
  const lowN = rsPlan59().units > 0 ? D.products.filter(p => rsCats59().includes(p.cat) && !p.own && S.stock[p.id] && qty(p.id) - expiredQty(p.id) <= 2).length : 0, expN = D.products.some(p => S.stock[p.id] && expiredQty(p.id) > 0);
  const H0 = HQ(), psReady = psReadyN59(), hqN = (H0.evt.pending || H0.tOffer ? 1 : 0) + psReady;
  const menuN = (giftInboxN || 0) + unreadN() + (mpPending() ? 1 : 0) + (seruBadge() ? 1 : 0) + (spinReady57() ? 1 : 0) + missionsReady57();
  const set = (k, v, warn) => { const b = $('#dock59 [data-d59="' + k + '"] .bd59'); if (!b) return; const t = v ? String(v === true ? '!' : v > 9 ? '9+' : v) : ''; if (b.textContent !== t) b.textContent = t; b.classList.toggle('warn', !!warn); };
  set('restok', expN ? true : lowN >= 3 ? lowN : 0, expN); set('hq', hqN); set('menu', menuN);
  const stc = $('#h-store59'); if (stc) { const show = branchesOpen().length > 0; stc.classList.toggle('hidden', !show); if (show) { const t = storeIcon(HQ().cur) + ' ' + (BR_TAG[baseId(HQ().cur)] || 'Pusat') + ' ▾'; if (stc.textContent !== t) stc.textContent = t; } }
}
function storeSwitch59() {
  const ids = Object.keys(HQ().br).filter(id => HQ().br[id].open !== false);
  modal('<h2>🏬 Pindah Toko</h2><div class="grid">' + ids.map(id => { const o = storeOmset(id), cur = id === HQ().cur; return '<div class="card row"><span style="font-size:30px">' + storeIcon(id) + '</span><div style="flex:1"><b>' + esc(storeName(id)) + '</b>' + (cur ? ' <span class="ptag ok">di sini</span>' : '') + '<br><span class="muted" style="font-size:13px">Omset hari ini ' + rpShort(o.today) + ' · ' + autoLbl(id) + '</span></div>' + (cur ? '' : '<button class="btn small" data-sw59="' + id + '">Pindah</button>') + '</div>'; }).join('') + '</div><div class="row end">' + closeBtn() + '</div>');
  $$('[data-sw59]').forEach(b => b.onclick = () => { closeModal(); switchStore(b.dataset.sw59); }); bindClose();
}
// ---------- Top Up 💎 selalu bisa dibuka (tidak menunggu level) ----------
LV56.diamond = 1;
function openTopup59() { tut59Mark('topup'); openDiamond('paket'); }
// ---------- 7. MENU: semua fitur jarang dipakai dalam satu lembar ----------
const openMenuOld59 = openMenu;
function openSettings59() { openMenuOld59(); const h = $('#mbox h2'); if (h) h.textContent = '⚙️ Akun & Pengaturan'; }
menuGrid56 = function () { return '<label class="row" style="gap:6px;margin:2px 0 8px;justify-content:flex-start"><input type="checkbox" id="ul56" ' + (S.ul56all ? 'checked' : '') + '> 🔓 Tampilkan semua fitur sekarang (untuk pemain berpengalaman)</label>'; };
openMenu = function () { return openMenu59(); };
function openMenu59() {
  tut59Mark('menu');
  const T = [
    ['toko', '🏪', 'Toko & Upgrade', 'Rak baru, tema, merchandise', () => openToko()],
    ['tim', '👥', 'Tim', 'Apoteker pendamping & SPG', () => openSPG()],
    ['kasir', '🧾', 'Slot Kasir', 'Tambah kasir', () => openKasirs(), 'kasir'],
    ['online', '🛒', 'Pesanan Online', 'Kemas & kirim', () => openOnline(), 'online', mpPending()],
    ['seru', '🎪', 'Seru', 'Maskot, racik obat, rival', () => openSeru(), 'seru', seruBadge()],
    ['rank', '🏆', 'Peringkat', 'Omset bulanan', () => openLeaderboard(), 'rank'],
    ['profil', '👤', 'Profil', 'Bingkai, prestasi, hadiah', () => openProfilHub(), '', (giftInboxN || 0) + unreadN()],
    ['misi', '🎯', 'Misi & Streak', 'Harian & mingguan', () => openMissions57(), '', missionsReady57()],
    ['spin', '🎡', 'Roda Harian', 'Gratis 1× sehari', () => openSpin57(), '', spinReady57() ? 'GRATIS' : 0],
    ['album', '📚', 'Album', 'Stiker pelanggan', () => openAlbum57()]
  ];
  if (branchesOpen().length) T.push(['pindah', '🏬', 'Pindah Toko', 'Cabang lain', () => storeSwitch59()]);
  const sysT = [['set', '⚙️', 'Akun & Pengaturan', () => openSettings59()], ['tut', '🎓', 'Ulangi Tutorial', () => { closeModal(); tutStart59(true); }], ['fb', '💬', 'Saran & Keluhan', () => openFeedback57()], ['help', '❓', 'Bantuan', () => openHelp()]];
  if (canInstallUi()) sysT.unshift(['inst', '📲', 'Instal Aplikasi', () => installPrompt(true)]);
  modal('<h2>☰ Menu</h2><div class="m59grid">' + T.map(([k, i, n, d, f, lv, bd]) => { const lk = lv && !unlocked56(lv); return '<button class="m59 ' + (lk ? 'lk' : '') + '" data-m59="' + k + '"><span class="mi">' + i + '</span><b>' + n + '</b><small>' + (lk ? '🔒 Terbuka di Lv ' + LV56[lv] : d) + '</small>' + (bd && !lk ? '<em>' + bd + '</em>' : '') + '</button>'; }).join('') + '</div>'
    + '<div class="m59sys">' + sysT.map(([k, i, n]) => '<button class="btn sec small" data-m59="' + k + '">' + i + ' ' + n + '</button>').join('') + '<button class="btn sec small" id="m59snd">' + (S.muted ? '🔇 Suara mati' : '🔊 Suara nyala') + '</button><button class="btn sec small" id="m59fs">⛶ Layar penuh</button></div>'
    + '<p class="muted" style="font-size:12px;margin:6px 0 0">Versi ' + GAME_VERSION + ' · Hari ke-' + S.day + ' · total dilayani ' + S.totalServed + ' · Game hiburan/edukasi, semua merek fiktif.</p><div class="row end">' + closeBtn() + '</div>', true);
  const all = Object.fromEntries([...T.map(t => [t[0], t[4]]), ...sysT.map(t => [t[0], t[3]])]);
  $$('#mbox [data-m59]').forEach(b => b.onclick = () => { SFX.click(); all[b.dataset.m59](); }); // v5.13: dulu ikut memasang onclick ke <body data-m59>
  $('#m59snd').onclick = () => { S.muted = !S.muted; save(); openMenu59(); };
  $('#m59fs').onclick = () => { closeModal(); toggleFullscreen(); };
  bindClose();
}

// ---------- 6. RESTOK SEMUA (💎 instan, atau kas dikirim supplier) ----------
const RS59 = { target: 12, confirm: false };
function rsCats59() { return [...new Set([...unlockedCats(), 'keras', ...(S.impulse ? ['impuls'] : [])])].filter(c => catById[c]); }
const rsProds59 = c => D.products.filter(p => p.cat === c && !p.own && p.cat !== 'premium' && S.stock[p.id]);
function rsPlan59() {
  const rows = [], items = []; let units = 0, cost = 0, exp = 0;
  rsCats59().forEach(c => { let cu = 0, cc = 0, have = 0, cap = 0, ce = 0;
    rsProds59(c).forEach(p => { const e = expiredQty(p.id), good = qty(p.id) - e, pend = pendingQty(p.id), need = Math.max(0, RS59.target - good - pend); ce += e; cu += need; cc += p.buy * need; if (need) items.push({ id: p.id, need, buy: p.buy }); have += Math.min(RS59.target, Math.max(0, good) + pend); cap += RS59.target; });
    exp += ce; rows.push({ c, units: cu, cost: cc, exp: ce, fill: cap ? have / cap : 1 }); units += cu; cost += cc; });
  cost = Math.round(cost * buyMult());
  const dia = units > 0 ? diaDisc(Math.max(1, Math.ceil(cost / D.diamond.directValue))) : 0;
  // kas kurang? beli sebagian secara proporsional (pemain gratis tidak pernah buntu)
  let part = null; if (units && S.cash < cost) { const bm = buyMult(), f = Math.max(0, S.cash) / Math.max(1, cost); const pi = items.map(it => ({ id: it.id, n: Math.floor(it.need * f) })).filter(x => x.n > 0); let pc = Math.round(pi.reduce((a, x) => a + x.n * prodById[x.id].buy, 0) * bm); part = { items: pi, units: pi.reduce((a, x) => a + x.n, 0), cost: pc }; }
  return { rows, units, cost, exp, dia, items, part };
}
function rsApply59(pm) {
  const pl = rsPlan59(); if (!pl.units && !pl.exp) return false;
  if (pm === 'dia') { if (S.diamonds < pl.dia) { SFX.err(); return false; } }
  else if (pm === 'cash') { if (S.cash < pl.cost && !(pl.part && pl.part.units && S.cash >= pl.part.cost)) { SFX.err(); return false; } }
  let removed = 0; rsCats59().forEach(c => rsProds59(c).forEach(p => { removed += removeExpired(p.id); }));
  if (removed) { day.expRemoved++; }
  rsCats59().forEach(c => rsProds59(c).forEach(p => { const need = Math.max(0, RS59.target - (qty(p.id) - expiredQty(p.id)) - pendingQty(p.id)); if (!need) return; if (pm === 'dia') addStock(p.id, need); else if (pm === 'cash' && S.cash >= pl.cost) orderStock(p.id, need); }));
  const partial = pm === 'cash' && S.cash < pl.cost; if (partial) pl.part.items.forEach(x => orderStock(x.id, x.n));
  if (pm === 'dia' && pl.dia) { S.diamonds -= pl.dia; S.stats.diaSpent += pl.dia; addXP(pl.dia * D.diamond.bonusXpPerDia); float(640, 300, '📦 Semua rak penuh! −' + pl.dia + ' 💎', '#7b1fa2'); }
  else if (pm === 'cash' && pl.cost) { const pay = partial ? pl.part.cost : pl.cost; S.cash -= pay; day.spent += pay; float(640, 300, '🚚 Pesanan supplier dikirim (±' + D.restockDelay + ' dtk)', '#0b7a5a'); }
  else if (removed) float(640, 300, '🗑️ ' + removed + ' unit kedaluwarsa dibuang', '#0b7a5a');
  staticDirty(); checkMissions(); checkAch(); SFX.ok(); save(); if (pm === 'dia') cloudSave(true);
  RS59.flash = performance.now(); return true;
}
function openRestock59(focus) {
  tut59Mark('restok');
  const pl = rsPlan59(), canD = S.diamonds >= pl.dia, full = S.cash >= pl.cost, canC = full || !!(pl.part && pl.part.units);
  const bar = f => '<span class="rsbar"><i style="width:' + Math.round(f * 100) + '%;background:' + (f < 0.34 ? '#e53935' : f < 0.7 ? '#f5b301' : '#2fae4a') + '"></i></span>';
  const rows = pl.rows.map(r => '<div class="rsrow ' + (r.c === focus ? 'foc' : '') + '"><span class="rsic">' + (catById[r.c].emoji || '📦') + '</span><b>' + catById[r.c].name + '</b>' + bar(r.fill) + '<span class="muted">' + (r.units ? '+' + r.units + ' unit' : '✅ penuh') + (r.exp ? ' · <b style="color:#d84343">' + r.exp + ' ED</b>' : '') + '</span></div>').join('');
  const pend = D.products.reduce((a, p) => a + pendingQty(p.id), 0);
  let act;
  if (!pl.units && !pl.exp) act = '<div class="rsdone">✅ Semua rak sudah penuh' + (pend ? ' (🚚 ' + pend + ' unit sedang dikirim)' : '') + '. Mantap!</div>';
  else if (RS59.confirm) act = '<div class="rsconf"><div class="rsbig">Pakai <b>' + pl.dia + ' 💎</b> untuk mengisi <b>' + pl.units + ' unit</b>' + (pl.exp ? ' & membuang ' + pl.exp + ' unit kedaluwarsa' : '') + '?</div><div class="muted">Saldo 💎 ' + S.diamonds + ' → <b>' + (S.diamonds - pl.dia) + '</b>. Barang langsung tiba di rak.</div><div class="row center"><button class="btn sec" id="rsno">Batal</button><button class="btn gold big59" id="rsyes">✅ Ya, restok sekarang</button></div></div>';
  else act = '<div class="rsact">'
    + (pl.units ? '<button class="rsdia ' + (canD ? '' : 'off') + '" id="rsd"><span class="rst">⚡ Restok Semua — instan</span><span class="rsp">💎 ' + pl.dia + '</span><small>' + pl.units + ' unit langsung penuh' + (pl.exp ? ' · ED dibuang gratis' : '') + ' · saldo 💎 ' + S.diamonds + '</small></button>' : '')
    + (pl.units ? '<button class="rscash ' + (canC ? '' : 'off') + '" id="rsc"><span class="rst">🚚 Bayar kas' + (full ? '' : ' (sebagian)') + ' — dikirim ±' + D.restockDelay + ' dtk</span><span class="rsp">' + rp(full ? pl.cost : pl.part ? pl.part.cost : pl.cost) + '</span><small>' + (full ? '' : (pl.part ? pl.part.units : 0) + ' dari ' + pl.units + ' unit (sesuai kas) · ') + 'Kas kamu ' + rp(S.cash) + '</small></button>' : '<button class="rscash" id="rse"><span class="rst">🗑️ Buang ' + pl.exp + ' unit kedaluwarsa</span><span class="rsp">Gratis</span></button>')
    + (!canD && pl.units ? '<button class="btn sec small" id="rstop">💎 Kurang? Top Up</button>' : '') + '</div>';
  modal('<h2>📦 Restok Semua</h2><p class="muted" style="margin:0 0 8px">Satu ketukan mengisi <b>semua rak</b> (termasuk obat resep di belakang Meja Apoteker) sampai <b>' + RS59.target + ' unit/produk</b>. Harga 💎 dihitung dari kekurangan: 1 💎 = ' + rp(D.diamond.directValue) + ' nilai barang' + (vipOn() ? ' (diskon Prime)' : '') + '.</p><div class="rslist">' + rows + '</div>' + act + '<div class="row end">' + closeBtn() + '</div>');
  const rd = $('#rsd'), rc = $('#rsc'), re = $('#rse');
  if (rd) rd.onclick = () => { if (!canD) { SFX.err(); return openTopup59(); } RS59.confirm = true; SFX.click(); openRestock59(focus); };
  if (rc) rc.onclick = () => { if (!canC) return SFX.err(); rsApply59('cash'); openRestock59(focus); };
  if (re) re.onclick = () => { rsApply59('exp'); openRestock59(focus); };
  if ($('#rsno')) $('#rsno').onclick = () => { RS59.confirm = false; openRestock59(focus); };
  if ($('#rsyes')) $('#rsyes').onclick = () => { RS59.confirm = false; if (rsApply59('dia')) confetti56(); openRestock59(focus); };
  if ($('#rstop')) $('#rstop').onclick = () => openTopup59();
  bindClose(); { const x = $('#x'); if (x) x.addEventListener('click', () => { RS59.confirm = false; }); }
}
// tombol/menu stok lama → Restok Semua
openStock = function (cat) { return openRestock59(cat); };
// ---------- 3. MEJA APOTEKER khusus RESEP + Meja Konsultasi untuk keluhan ----------
const DESK59 = { k: { x: 958, w: 112, cx: 1014 }, a: { x: 1092, w: 160, cx: 1172 } };
const deskOf59 = c => c.type === 'rx' ? 'a' : 'k';
function deskPos59(c) {
  const d = deskOf59(c), q = queueOf('counter').filter(x => deskOf59(x) === d), i = Math.max(0, q.indexOf(c)), cx = DESK59[d].cx;
  if (i < 4) return { x: cx + (i % 2 ? 6 : 0), y: 262 + i * 36 };
  return { x: cx - 46 - (i - 4) * 40, y: 372 };
}
const spawnOld59 = spawnCustomer;
spawnCustomer = function (force) {
  const n0 = customers.length; const r = spawnOld59(force);
  if (customers.length > n0) { const c = customers[customers.length - 1]; if (c.state === 'toCounter') { const d = DESK59[deskOf59(c)]; c.path = [{ x: DOOR.x, y: DOOR.y }, { x: DOOR.x, y: AISLE[0] }, { x: CORR_X, y: AISLE[0] }, { x: d.cx - 30, y: 300 }]; } }
  return r;
};
openCounter = function (p) {
  const all = queueOf('counter').filter(c => !c.path.length);
  let desk = p && p.x != null ? (p.x < 1080 ? 'k' : 'a') : null;
  let q = all.filter(c => !desk || deskOf59(c) === desk);
  if (!q.length && desk) q = all; // ketuk meja sebelah yang kosong → layani yang ada
  if (q.length) { tut59Mark('desk'); return pickingModal(q[0]); }
  SFX.click();
  const walking = queueOf('counter').length + customers.filter(c => c.state === 'toCounter').length;
  modal('<h2>' + (desk === 'k' ? '💬 Meja Konsultasi' : '℞ Meja Apoteker — Layanan Resep') + '</h2><div class="card center desk59info"><div style="font-size:46px">' + (desk === 'k' ? '💬' : '📄') + '</div>'
    + (desk === 'k' ? 'Pembeli dengan <b>keluhan ringan</b> (swamedikasi) antre di sini. Ketuk meja saat ada yang menunggu, pilih produk yang tepat, atau <b>rujuk ke dokter</b> bila ada tanda bahaya.' : 'Pasien yang membawa <b>resep dokter</b> antre di Meja Apoteker. Ketuk meja → baca resep → ambil obat yang tepat (hati-hati obat mirip nama/LASA) → pilih <b>etiket aturan pakai</b> yang benar → serahkan.')
    + '<br><span class="muted">' + (walking ? '🚶 ' + walking + ' orang sedang menuju meja.' : 'Belum ada yang menunggu saat ini.') + '</span></div><div class="row end"><button class="btn sec" id="rsq">📦 Cek stok obat resep</button>' + closeBtn() + '</div>');
  $('#rsq').onclick = () => openRestock59('keras'); bindClose();
};
// gambar dua meja: Konsultasi (kiri) & Meja Apoteker resep (kanan)
function deskBox59(g, x, w, top, side, front, label, sub) {
  const y0 = COUNTER.y0, y1 = COUNTER.y1, h = COUNTER.h, dx = (y1 - y0) * SKEW, ft = y1 - h;
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(x + 4, y1 + 3); g.lineTo(x + w + 8, y1 + 3); g.lineTo(x + w + dx + 18, y0 + 6); g.lineTo(x + dx + 10, y0 + 6); g.fill();
  const sg = g.createLinearGradient(x + w, 0, x + w + dx, 0); sg.addColorStop(0, shade(side, 0.75)); sg.addColorStop(1, shade(side, 0.55)); poly(g, [[x + w, ft], [x + w + dx, y0 - h], [x + w + dx, y0], [x + w, y1]], sg);
  const tg = g.createLinearGradient(0, y0 - h, 0, ft); tg.addColorStop(0, '#ffffff'); tg.addColorStop(1, '#e3e9ec'); poly(g, [[x, ft], [x + w, ft], [x + w + dx, y0 - h], [x + dx, y0 - h]], tg);
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, ft); g.lineTo(x + w, ft); g.stroke();
  const fg = g.createLinearGradient(0, ft, 0, y1); fg.addColorStop(0, shade(front, 1.12)); fg.addColorStop(0.55, front); fg.addColorStop(1, shade(front, 0.72)); g.fillStyle = fg; g.fillRect(x, ft, w, h);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, ft, w, 6); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y1 - 5, w, 5);
  // panel label menyala
  const lw = Math.min(w - 16, 150), lx = x + (w - lw) / 2; const lg = g.createLinearGradient(0, ft + 10, 0, ft + 34); lg.addColorStop(0, 'rgba(255,255,255,.95)'); lg.addColorStop(1, 'rgba(225,245,238,.95)'); rr(g, lx, ft + 10, lw, 22, 6, lg); g.strokeStyle = shade(front, 0.6); g.lineWidth = 1.2; g.strokeRect(lx + 0.5, ft + 10.5, lw - 1, 21);
  txt(g, label, x + w / 2, ft + 21, w > 130 ? 13 : 11, shade(front, 0.55));
  if (sub) txt(g, sub, x + w / 2, ft + 40, 7.5, 'rgba(255,255,255,.9)', 'center', 800);
}
drawCounter = function (g) {
  const th = theme(), acc = th.accent || '#0b7a5a';
  deskBox59(g, DESK59.k.x, DESK59.k.w, '#fff', '#5c6bc0', '#3949ab', '💬 KONSULTASI', 'keluhan ringan');
  deskBox59(g, DESK59.a.x, DESK59.a.w, '#fff', acc, acc, '℞ MEJA APOTEKER', 'KHUSUS RESEP DOKTER');
  const ty = COUNTER.y1 - COUNTER.h;
  // perlengkapan meja apoteker: monitor, mortir, botol, map resep
  rr(g, 1196, ty - 30, 40, 26, 3, '#263238'); const mg = g.createLinearGradient(0, ty - 27, 0, ty - 8); mg.addColorStop(0, '#80deea'); mg.addColorStop(1, '#26a69a'); rr(g, 1199, ty - 27, 34, 19, 2, mg); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(1201, ty - 25, 10, 2); g.fillStyle = '#37474f'; g.fillRect(1213, ty - 4, 6, 4);
  g.fillStyle = '#eceff1'; g.beginPath(); g.ellipse(1118, ty - 7, 11, 6, 0, 0, Math.PI); g.fill(); g.fillStyle = '#cfd8dc'; g.beginPath(); g.ellipse(1118, ty - 8, 11, 3, 0, 0, 7); g.fill(); g.strokeStyle = '#8d6e63'; g.lineWidth = 3; g.beginPath(); g.moveTo(1120, ty - 10); g.lineTo(1130, ty - 22); g.stroke();
  A.product(g, 'bottle', '#ef9a9a', 1146, ty - 3, 18); A.product(g, 'box', '#90caf9', 1166, ty - 3, 15);
  rr(g, 1176, ty - 12, 16, 10, 2, '#fff8e1'); g.fillStyle = '#e53935'; g.fillRect(1178, ty - 10, 6, 1.5);
  // meja konsultasi: brosur & tablet
  rr(g, 972, ty - 16, 22, 14, 2, '#fff'); g.fillStyle = '#7986cb'; g.fillRect(974, ty - 14, 18, 4); g.fillStyle = '#c5cae9'; g.fillRect(974, ty - 8, 12, 2);
  rr(g, 1032, ty - 14, 22, 12, 2, '#37474f'); rr(g, 1034, ty - 12, 18, 8, 1, '#9fa8da');
};
function drawKonsulStaff59() {
  const L = KON59.look || (KON59.look = P.make('spg', { uniform: '#3949ab' }));
  P.draw(ctx, L, DESK59.k.cx, 176, 0, false, { reach: queueOf('counter').some(c => deskOf59(c) === 'k' && !c.path.length) && Math.sin(performance.now() / 300) > 0.6 });
}
const KON59 = { look: null };

// ---------- 5. ASET TOKO DETAIL (bukan kotak datar): rak, kulkas, booth promo, tanaman, kursi tunggu ----------
function lin59(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; }
function softShadow59(g, pts, a = 0.2) { for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(0,0,0,' + (a / (k + 1.4)).toFixed(3) + ')'; poly(g, pts.map(([px, py], i) => [px + (i === 0 || i === 3 ? -k : k) * 1.5, py + k * 1.2])); } }
function priceTag59(g, x, y, w, t) { rr(g, x, y, w, 9, 1.5, lin59(g, 0, y, 0, y + 9, ['#fffde7', '#ffe082'])); g.fillStyle = '#e53935'; g.fillRect(x, y, 2.2, 9); txt(g, t, x + 1 + w / 2, y + 4.6, 6.4, '#3e2723', 'center', 900); }
function crown59(g, x, y, w, color, label, ic) {
  rr(g, x - 2, y - 1, w + 4, 17, [5, 5, 1, 1], lin59(g, 0, y, 0, y + 16, [shade(color, 1.25), color, shade(color, 0.75)]));
  rr(g, x, y, w, 7, [4, 4, 0, 0], 'rgba(255,255,255,.22)');
  const fs = label.length > 20 ? 6.5 : label.length > 14 ? 7.5 : 9; g.save(); g.font = '900 ' + fs + 'px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 2.2; g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeText(label, x + w / 2 + (ic ? 5 : 0), y + 8); g.fillStyle = '#fff'; g.fillText(label, x + w / 2 + (ic ? 5 : 0), y + 8); g.restore();
  if (ic) emoji(g, ic, x + 9, y + 8.5, 9);
}
drawShelf = function (g, i) {
  const r = shelfRect(i), cat = catById[shelfCat(i)], prods = D.products.filter(p => p.cat === cat.id);
  const { x, y0, y1, w, h } = r, dx = SH.depth * SKEW, ft = y1 - h;
  softShadow59(g, [[x + 2, y1 + 1], [x + w + 6, y1 + 1], [x + w + dx + 14, y0 + 3], [x + dx + 8, y0 + 3]], 0.26);
  if (cat.chiller) return chiller59(g, x, y0, y1, w, h, dx, ft, cat, prods);
  const sp = theme().shelf || ['#f4f6f7', '#fbfcfc', '#b8c4c9'];
  poly(g, [[x + w, ft], [x + w + dx, y0 - h], [x + w + dx, y0], [x + w, y1]], lin59(g, x + w, 0, x + w + dx, 0, [shade(sp[2], 0.98), shade(sp[2], 0.7)]));
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + w + 0.5, ft); g.lineTo(x + w + 0.5, y1); g.stroke();
  poly(g, [[x, ft], [x + w, ft], [x + w + dx, y0 - h], [x + dx, y0 - h]], lin59(g, 0, y0 - h, 0, ft, [shade(sp[1], 1.04), shade(sp[1], 0.9)]));
  g.fillStyle = lin59(g, 0, ft, 0, y1, [shade(sp[0], 0.86), shade(sp[0], 0.74)]); g.fillRect(x + 3, ft + 15, w - 6, h - 19);
  g.fillStyle = 'rgba(0,0,0,.07)'; for (let yy = ft + 20; yy < y1 - 6; yy += 6) for (let xx = x + 7; xx < x + w - 5; xx += 6) g.fillRect(xx, yy, 1.2, 1.2);
  [x, x + w - 4].forEach(px => { g.fillStyle = lin59(g, px, 0, px + 4, 0, ['#fafafa', '#b0bec5', '#eceff1']); g.fillRect(px, ft, 4, h); });
  const tiers = 3, th = (h - 20) / tiers, per = Math.max(1, Math.ceil(prods.length / tiers)), slotW = (w - 8) / per;
  for (let t = 0; t < tiers; t++) {
    const top = ft + 16 + t * th, lip = top + th - 3;
    g.fillStyle = lin59(g, 0, top, 0, top + 8, ['rgba(0,0,0,.22)', 'rgba(0,0,0,0)']); g.fillRect(x + 4, top, w - 8, 8);
    let list = prods.slice(t * per, (t + 1) * per); if (!list.length) list = prods.slice(0, per);
    list.forEach((p, k) => {
      const L = look(p.id), sz = L[0] === 'blister' ? th * 0.55 : L[0] === 'key' ? th * 0.8 : th - 6;
      const itemW = L[0] === 'blister' ? sz * 1.05 : L[0] === 'pet' ? sz * 0.46 : sz * 0.78;
      const cap = Math.max(1, Math.floor((slotW - 2) / itemW)), n = Math.min(cap, Math.ceil(cap * Math.min(1, qty(p.id) / 12)));
      const sx = x + 4 + k * slotW;
      for (let j = 0; j < cap; j++) {
        const cx = sx + itemW / 2 + 1 + j * itemW;
        if (j < n) { g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(cx + 1, lip - 0.5, itemW * 0.42, 1.4, 0, 0, 7); g.fill();
          if (L[0] === 'blister') { for (let s = 0; s < 3; s++) A.product(g, 'blister', L[1], cx, lip - s * sz * 0.5, sz); } else A.product(g, L[0], L[1], cx, lip, sz);
          g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(cx - itemW * 0.3, lip - sz + 2, Math.max(1, itemW * 0.1), sz * 0.7); }
        else { g.strokeStyle = 'rgba(0,0,0,.10)'; g.setLineDash([2, 2]); g.strokeRect(cx - itemW / 2 + 1, lip - sz + 2, itemW - 2, sz - 2); g.setLineDash([]); }
      }
      if (p.own) { g.fillStyle = '#ffd54f'; g.beginPath(); for (let a = 0; a < 10; a++) { const rad = a % 2 ? 2.2 : 5, an = -Math.PI / 2 + a * Math.PI / 5; g.lineTo(sx + slotW - 6 + Math.cos(an) * rad, lip - sz + 3 + Math.sin(an) * rad); } g.fill(); g.strokeStyle = '#c77c00'; g.lineWidth = 0.8; g.stroke(); }
      if (expiredQty(p.id) > 0) { g.fillStyle = '#d84343'; g.beginPath(); g.arc(sx + 6, lip - sz + 4, 4.5, 0, 7); g.fill(); txt(g, '!', sx + 6, lip - sz + 4, 7, '#fff'); }
      priceTag59(g, sx + 1, lip + 0.5, Math.min(slotW - 2, 30), rpTag(price(p.id)));
    });
    g.fillStyle = lin59(g, 0, lip - 1, 0, lip + 4, ['#ffffff', '#cfd8dc', '#90a4ae']); g.fillRect(x + 1, lip - 1, w - 2, 4); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 3, lip + 3, w - 6, 1.5);
    if (hasInt('led')) ledStrip(g, x, lip, w);
  }
  g.fillStyle = lin59(g, x, ft, x + w, y1, ['rgba(255,255,255,0)', 'rgba(255,255,255,.10)', 'rgba(255,255,255,0)']); g.fillRect(x + 3, ft + 15, w - 6, h - 19);
  g.fillStyle = lin59(g, 0, y1 - 6, 0, y1, [shade(sp[2], 0.8), shade(sp[2], 0.55)]); g.fillRect(x, y1 - 6, w, 6);
  crown59(g, x, ft, w, cat.color, cat.name.toUpperCase(), cat.emoji);
  shelfBadges59(g, x, y0, y1, w, h, dx, ft, cat, prods);
};
function shelfBadges59(g, x, y0, y1, w, h, dx, ft, cat, prods) {
  const total = prods.reduce((s, p) => s + qty(p.id), 0);
  if (cat.id === day.promoCat) { rr(g, x + w - 8, ft + 22, 26, 16, 3, lin59(g, 0, ft + 22, 0, ft + 38, ['#ff5252', '#c62828'])); txt(g, '-15%', x + w + 5, ft + 30, 8, '#fff'); poly(g, [[x + w - 8, ft + 38], [x + w - 2, ft + 38], [x + w - 8, ft + 44]], '#8e0000'); }
  if (total === 0) { rr(g, x + 20, ft + 38, w - 40, 22, 6, 'rgba(216,67,67,.92)'); txt(g, 'KOSONG', x + w / 2, ft + 49, 12, '#fff'); }
  else if (total < 15) { rr(g, x + dx + 4, y0 - h - 10, 70, 14, 7, '#f5b301'); txt(g, 'Stok menipis ' + total, x + dx + 39, y0 - h - 3, 8, '#3b2a00'); }
}
function chiller59(g, x, y0, y1, w, h, dx, ft, cat, prods) {
  poly(g, [[x + w, ft], [x + w + dx, y0 - h], [x + w + dx, y0], [x + w, y1]], lin59(g, x + w, 0, x + w + dx, 0, ['#b0bec5', '#78909c']));
  poly(g, [[x, ft], [x + w, ft], [x + w + dx, y0 - h], [x + dx, y0 - h]], lin59(g, 0, y0 - h, 0, ft, ['#fafafa', '#cfd8dc']));
  g.fillStyle = lin59(g, 0, ft, 0, y1, ['#eceff1', '#b0bec5']); g.fillRect(x, ft, w, h);
  const ix = x + 5, iy = ft + 17, iw = w - 10, ih = h - 27;
  g.fillStyle = lin59(g, 0, iy, 0, iy + ih, ['#e1f5fe', '#4fc3f7', '#0d47a1']); g.fillRect(ix, iy, iw, ih);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(ix, iy, iw, 2.5); g.fillStyle = lin59(g, 0, iy, 0, iy + 16, ['rgba(255,255,255,.55)', 'rgba(255,255,255,0)']); g.fillRect(ix, iy, iw, 16);
  const tiers = 3, th = ih / tiers;
  for (let t = 0; t < tiers; t++) { const lip = iy + (t + 1) * th - 1;
    prods.forEach((p, k) => { const n = Math.min(3, Math.ceil(qty(p.id) / 4)); const L = look(p.id); for (let j = 0; j < n; j++) A.product(g, L[0], L[1], ix + 7 + (k * 3 + j) * 9.4, lip - 1, th - 6); });
    g.fillStyle = lin59(g, 0, lip - 1, 0, lip + 2, ['#ffffff', '#90a4ae']); g.fillRect(ix, lip - 1, iw, 3); }
  g.fillStyle = 'rgba(255,255,255,.18)'; poly(g, [[ix + 6, iy + ih], [ix + 26, iy], [ix + 36, iy], [ix + 16, iy + ih]]); poly(g, [[ix + iw / 2 + 8, iy + ih], [ix + iw / 2 + 22, iy], [ix + iw / 2 + 27, iy], [ix + iw / 2 + 13, iy + ih]]);
  g.strokeStyle = '#eceff1'; g.lineWidth = 3; g.strokeRect(ix - 1, iy - 1, iw + 2, ih + 2); g.strokeStyle = '#90a4ae'; g.lineWidth = 1; g.strokeRect(ix - 2.5, iy - 2.5, iw + 5, ih + 5);
  g.strokeStyle = '#eceff1'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + w / 2, iy); g.lineTo(x + w / 2, iy + ih); g.stroke();
  [-6, 4].forEach(o => { g.fillStyle = lin59(g, x + w / 2 + o, 0, x + w / 2 + o + 2.5, 0, ['#ffffff', '#78909c']); g.fillRect(x + w / 2 + o, iy + 22, 2.5, 22); });
  g.fillStyle = '#546e7a'; for (let k = 0; k < 9; k++) g.fillRect(x + 10 + k * 10.5, y1 - 7, 7, 1.6);
  crown59(g, x, ft, w, cat.color, '❄ ' + cat.name.toUpperCase());
  shelfBadges59(g, x, y0, y1, w, h, dx, ft, cat, prods);
}
// ---- merchandise lebih hidup ----
const drawMerchOld59 = drawMerch;
drawMerch = function (g, m) {
  const x = m.x, b = 575;
  if (m.id === 'standee') {
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x + 2, b, 28, 6, 0, 0, 7); g.fill();
    rr(g, x - 16, b - 6, 32, 6, 3, lin59(g, 0, b - 6, 0, b, ['#cfd8dc', '#607d8b'])); g.fillStyle = lin59(g, x - 3, 0, x + 3, 0, ['#eceff1', '#78909c']); g.fillRect(x - 3, b - 32, 6, 28);
    rr(g, x - 28, b - 100, 56, 72, 7, lin59(g, 0, b - 100, 0, b - 28, ['#ff6f60', '#e53935', '#b71c1c'])); rr(g, x - 28, b - 100, 56, 14, [7, 7, 0, 0], 'rgba(255,255,255,.2)');
    rr(g, x - 23, b - 95, 46, 18, 4, '#fff'); txt(g, 'PROMO', x, b - 86, 10, '#e53935');
    g.fillStyle = '#ffd54f'; g.beginPath(); for (let a = 0; a < 16; a++) { const rad = a % 2 ? 7 : 12, an = a * Math.PI / 8; g.lineTo(x + 16 + Math.cos(an) * rad, b - 66 + Math.sin(an) * rad); } g.fill(); txt(g, '%', x + 16, b - 66, 9, '#b71c1c');
    txt(g, 'HEMAT!', x - 8, b - 66, 8, '#fff'); A.product(g, 'bottle', '#ffb300', x - 10, b - 34, 26); A.product(g, 'box', '#43a047', x + 11, b - 34, 22);
  } else if (m.id === 'endcap') {
    softShadow59(g, [[x - 44, b + 1], [x + 50, b + 1], [x + 60, b - 24], [x - 34, b - 24]], 0.22);
    box3d(g, x - 45, b - 26, b, 90, 62, '#eceff1', '#fafafa', '#b0bec5');
    g.fillStyle = lin59(g, 0, b - 50, 0, b, ['#cfd8dc', '#eceff1']); g.fillRect(x - 42, b - 50, 84, 48);
    for (let t = 0; t < 2; t++) { const ly = b - 28 + t * 24; for (let k = 0; k < 6; k++) A.product(g, ['box', 'bottle', 'jar'][k % 3], ['#ef6c00', '#43a047', '#1e88e5', '#8d6e63', '#d81b60', '#00897b'][k], x - 37 + k * 15, ly, 15); g.fillStyle = lin59(g, 0, ly, 0, ly + 3, ['#fff', '#90a4ae']); g.fillRect(x - 45, ly, 90, 3); }
    crown59(g, x - 45, b - 63, 90, '#ef6c00', 'PILIHAN SEHAT');
  } else if (m.id === 'booth') { booth59(g, x, b, '#ef6c00', '🍊 BOOTH VITAMIN', 'GRATIS KONSULTASI', ['#ff9800', '#fdd835', '#ef6c00', '#ffa726', '#f57c00'], true); }
  else { drawMerchOld59(g, m); if (m.id !== 'chiller') { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x - 56, b - 40, 112, 6); } }
};
function booth59(g, x, b, col, title, sub, cols, premium) {
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x + 4, b + 1, 62, 8, 0, 0, 7); g.fill();
  // tiang
  [x - 52, x + 48].forEach(px => { g.fillStyle = lin59(g, px, 0, px + 5, 0, ['#ffffff', shade(col, 0.7), shade(col, 0.5)]); g.fillRect(px, b - 98, 5, 80); });
  // kanopi bergaris dengan tepi bergelombang
  const ky = b - 102; for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#ffffff' : col; g.beginPath(); g.moveTo(x - 58 + k * 14.5, ky); g.lineTo(x - 58 + (k + 1) * 14.5, ky); g.lineTo(x - 58 + (k + 1) * 14.5 + 2, ky + 14); g.lineTo(x - 58 + k * 14.5 + 2, ky + 14); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x - 58, ky + 10, 118, 4);
  for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#eeeeee' : shade(col, 0.85); g.beginPath(); g.arc(x - 50.5 + k * 14.5, ky + 14, 7.2, 0, Math.PI); g.fill(); }
  // spanduk
  rr(g, x - 46, ky + 24, 92, 16, 5, lin59(g, 0, ky + 24, 0, ky + 40, ['#fff8e1', '#ffe082'])); g.strokeStyle = shade(col, 0.7); g.lineWidth = 1; g.strokeRect(x - 45.5, ky + 24.5, 91, 15); txt(g, title, x, ky + 32, title.length > 16 ? 7.5 : 8.5, '#3e2723');
  // lampu untai (titik bercahaya)
  for (let k = 0; k < 9; k++) { const lx = x - 50 + k * 12.5, ly = ky + 46 + Math.sin(k * 0.9) * 2; const c = ['#ffeb3b', '#ff5252', '#69f0ae', '#40c4ff'][k % 4]; const rg = g.createRadialGradient(lx, ly, 0, lx, ly, 5); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.beginPath(); g.arc(lx, ly, 5, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(lx, ly, 1.6, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(60,60,60,.5)'; g.lineWidth = 0.6; g.beginPath(); for (let k = 0; k < 9; k++) { const lx = x - 50 + k * 12.5, ly = ky + 46 + Math.sin(k * 0.9) * 2; k ? g.lineTo(lx, ly) : g.moveTo(lx, ly); } g.stroke();
  // meja booth 3D
  const tt = b - 34; poly(g, [[x + 50, tt], [x + 62, tt - 8], [x + 62, b - 8], [x + 50, b]], lin59(g, x + 50, 0, x + 62, 0, [shade(col, 0.7), shade(col, 0.5)]));
  poly(g, [[x - 50, tt], [x + 50, tt], [x + 62, tt - 8], [x - 38, tt - 8]], lin59(g, 0, tt - 8, 0, tt, ['#fff3e0', '#ffcc80']));
  g.fillStyle = lin59(g, 0, tt, 0, b, [shade(col, 1.15), col, shade(col, 0.72)]); g.fillRect(x - 50, tt, 100, 34); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x - 50, tt, 100, 5);
  txt(g, sub, x, b - 15, sub.length > 16 ? 7 : 8, '#fff');
  cols.forEach((c, k) => A.product(g, k % 2 ? 'jar' : 'bottle', c, x - 36 + k * 18, tt - 3, 19));
  if (premium) { g.fillStyle = '#ffd54f'; txt(g, '★', x + 54, ky + 30, 10, '#ffd54f'); }
}
// ---- dekor & booth promo harian gratis ----
function plant59(g, x, y, s = 1, kind = 0) {
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x + 3, y, 17 * s, 5 * s, 0, 0, 7); g.fill();
  const pw = 22 * s, ph = 24 * s; g.beginPath(); g.moveTo(x - pw / 2, y - ph); g.lineTo(x + pw / 2, y - ph); g.lineTo(x + pw * 0.38, y); g.lineTo(x - pw * 0.38, y); g.closePath();
  g.fillStyle = lin59(g, x - pw / 2, 0, x + pw / 2, 0, kind ? ['#eceff1', '#ffffff', '#90a4ae'] : ['#d7895b', '#f0a774', '#9c5a35']); g.fill();
  rr(g, x - pw / 2 - 2, y - ph - 4, pw + 4, 6, 2, kind ? '#cfd8dc' : '#b86b3f'); g.fillStyle = '#4e342e'; g.beginPath(); g.ellipse(x, y - ph - 1, pw / 2, 2.5 * s, 0, 0, 7); g.fill();
  const leaves = kind ? 9 : 11; for (let i = 0; i < leaves; i++) { const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.28, len = (26 + (i % 3) * 7) * s; const ex = x + Math.cos(a) * len, ey = y - ph - 2 + Math.sin(a) * len;
    g.fillStyle = lin59(g, x, y - ph, ex, ey, ['#1b5e20', i % 2 ? '#43a047' : '#66bb6a']); g.beginPath(); g.moveTo(x, y - ph - 2); g.quadraticCurveTo(x + Math.cos(a - 0.5) * len * 0.6, y - ph - 2 + Math.sin(a - 0.5) * len * 0.6, ex, ey); g.quadraticCurveTo(x + Math.cos(a + 0.5) * len * 0.6, y - ph - 2 + Math.sin(a + 0.5) * len * 0.6, x, y - ph - 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, y - ph - 2); g.lineTo((x + ex) / 2 + (ex - x) * 0.3, (y - ph - 2 + ey) / 2 + (ey - y + ph) * 0.3); g.stroke(); }
}
function chairs59(g, x, y) {
  for (let k = 0; k < 2; k++) { const cx = x + k * 26, cy = y + k * 4;
    g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(cx + 3, cy + 1, 13, 3.5, 0, 0, 7); g.fill();
    g.strokeStyle = '#78909c'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 9, cy); g.lineTo(cx - 8, cy - 14); g.moveTo(cx + 9, cy); g.lineTo(cx + 8, cy - 14); g.stroke();
    rr(g, cx - 11, cy - 18, 22, 6, 3, lin59(g, 0, cy - 18, 0, cy - 12, ['#4db6ac', '#00796b'])); rr(g, cx - 10, cy - 36, 20, 18, 5, lin59(g, 0, cy - 36, 0, cy - 18, ['#80cbc4', '#00897b'])); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(cx - 7, cy - 34, 3, 12); }
  rr(g, x - 6, y - 52, 46, 12, 6, '#00695c'); txt(g, 'TUNGGU RESEP', x + 17, y - 46, 6.5, '#fff');
}
function extraScene59(list) {
  const now = performance.now();
  list.push({ y: 206, f: () => sprite('pl59a', 'p' + S.theme, 2, 140, 48, 72, g => plant59(g, 24, 206, 1, 0)) });
  list.push({ y: 398, f: () => sprite('pl59b', 'p' + S.theme, 2, 330, 48, 72, g => plant59(g, 24, 398, 1, 1)) });
  if (!S.impulse) list.push({ y: 552, f: () => sprite('pl59c', 'p' + S.theme, 1238, 486, 44, 70, g => plant59(g, 1260, 552, 0.85, 0)) });
  if (!hasInt('akuarium')) list.push({ y: 336, f: () => sprite('ch59', 'c', 1206, 276, 72, 64, g => chairs59(g, 1226, 330)) });
  if (!hasMerch('booth') && S.level >= 2) { const pc = catById[day.promoCat] || { color: '#e53935', name: 'Promo' };
    list.push({ y: 575, f: () => { sprite('pb59', 'pb' + day.promoCat + S.theme, 400, 462, 140, 128, g => booth59(g, 470, 575, pc.color, '🏷️ PROMO ' + pc.name.toUpperCase().slice(0, 12), 'DISKON 15% HARI INI', (catById[day.promoCat] && catById[day.promoCat].box) || ['#ff9800', '#fdd835', '#ef6c00', '#ffa726', '#f57c00'], false));
      for (let k = 0; k < 9; k += 2) { const lx = 420 + k * 12.5, ly = 575 - 102 + 46 + Math.sin(k * 0.9) * 2, on = Math.sin(now / 250 + k) > 0.2; if (!on) continue; ctx.fillStyle = 'rgba(255,255,220,.85)'; ctx.beginPath(); ctx.arc(lx, ly, 2.4, 0, 7); ctx.fill(); } } });
  }
  // gelembung "Ketuk" di atas pasien terdepan tiap meja
  const firsts = {}; queueOf('counter').filter(c => !c.path.length).forEach(c => { const d = deskOf59(c); if (!firsts[d]) firsts[d] = c; });
  Object.entries(firsts).forEach(([d, c]) => list.push({ y: c.y + 0.5, f: () => { const bob = Math.sin(now / 220) * 2.5, bx = c.x, by = c.y - 126 + bob, col = d === 'a' ? '#0b7a5a' : '#3949ab'; rr(ctx, bx - 40, by - 11, 80, 22, 11, col); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(bx - 40, by - 11, 80, 22, 11); ctx.stroke(); poly(ctx, [[bx - 6, by + 11], [bx + 6, by + 11], [bx, by + 18]], col); txt(ctx, d === 'a' ? '👆 Resep' : '👆 Keluhan', bx, by, 11, '#fff'); } }));
  // kilau setelah Restok Semua
  if (RS59.flash && now - RS59.flash < 1400) { const a = 1 - (now - RS59.flash) / 1400; for (let i = 0; i < S.shelves; i++) { const r = shelfRect(i); list.push({ y: r.y1 + 1, f: () => { ctx.globalAlpha = a * 0.6; rr(ctx, r.x - 4, r.y1 - r.h - 6, r.w + 8, r.h + 10, 8, null, '#ffd54f', 3); ctx.globalAlpha = a; txt(ctx, '✨', r.x + r.w / 2, r.y1 - r.h - 12 - (1 - a) * 20, 16, '#f5b301'); ctx.globalAlpha = 1; } }); } }
}

// ---------- 4b. PRODUK SENDIRI: merek rumah (fiktif) — kategori → formula → kemasan → nama → uji mutu → produksi → peluncuran ----------
const PS59 = {
  lv: 3,
  groups: {
    sup: { n: 'Suplemen', ings: [['vitc', 'Vitamin C 500 mg', '🍊', 1, 1, 0.12], ['zinc', 'Zinc', '⚙️', 1, 0.5, 0.08], ['d3', 'Vitamin D3', '☀️', 1, 1, 0.12], ['madu', 'Madu Hutan', '🍯', 0.5, 1.5, 0.16], ['jahe', 'Jahe Merah', '🫚', 0.5, 1, 0.08], ['kunyit', 'Kunyit & Temulawak', '🌿', 0.5, 1, 0.08], ['meniran', 'Ekstrak Meniran', '🍃', 1, 0.5, 0.12], ['kolagen', 'Kolagen', '✨', 0.3, 1.5, 0.22]], syn: [['vitc', 'zinc'], ['madu', 'jahe'], ['kunyit', 'jahe'], ['d3', 'zinc']] },
    obat: { n: 'Obat Bebas', ings: [['para', 'Parasetamol 500 mg', '💊', 1.2, 0.5, 0.1], ['salut', 'Salut selaput (mudah ditelan)', '🔵', 0.5, 1, 0.08], ['mentol', 'Mentol penyejuk', '❄️', 0.5, 1, 0.06], ['jahe', 'Ekstrak Jahe', '🫚', 0.5, 1, 0.08], ['madu', 'Madu', '🍯', 0.3, 1.2, 0.12], ['jeruk', 'Rasa jeruk', '🍊', 0.2, 1, 0.04]], syn: [['para', 'salut'], ['jahe', 'madu'], ['mentol', 'jahe']] },
    kulit: { n: 'Perawatan Kulit', ings: [['aloe', 'Lidah Buaya', '🌵', 0.8, 1, 0.08], ['nia', 'Niacinamide', '🧪', 1.2, 1, 0.16], ['vite', 'Vitamin E', '💛', 0.8, 0.8, 0.1], ['spf', 'Filter UV SPF 30', '☀️', 1, 1, 0.16], ['centella', 'Centella', '🍃', 1, 1, 0.14], ['zaitun', 'Minyak Zaitun', '🫒', 0.5, 0.8, 0.08], ['wangi', 'Pewangi lembut', '🌸', 0, 1.2, 0.04]], syn: [['aloe', 'centella'], ['nia', 'centella'], ['vite', 'spf']] },
    minum: { n: 'Minuman Sehat', ings: [['elek', 'Elektrolit', '⚡', 1, 1, 0.08], ['vitc', 'Vitamin C', '🍊', 0.8, 1, 0.08], ['madu', 'Madu', '🍯', 0.5, 1.2, 0.12], ['jahe', 'Jahe', '🫚', 0.5, 0.8, 0.06], ['gula', 'Rendah gula', '🍬', 0.8, 0.8, 0.06], ['lemon', 'Rasa lemon', '🍋', 0.2, 1.2, 0.04], ['kolagen', 'Kolagen', '✨', 0.3, 1.2, 0.2]], syn: [['elek', 'lemon'], ['madu', 'jahe'], ['vitc', 'lemon']] },
    makan: { n: 'Makanan Sehat', ings: [['oat', 'Oat utuh', '🌾', 1, 0.8, 0.08], ['chia', 'Biji chia', '⚫', 1, 0.8, 0.12], ['almond', 'Kacang almond', '🥜', 0.8, 1.2, 0.16], ['madu', 'Madu', '🍯', 0.4, 1.2, 0.1], ['protein', 'Tinggi protein', '💪', 1, 1, 0.16], ['gula', 'Rendah gula', '🍬', 0.8, 0.6, 0.06], ['coklat', 'Coklat hitam', '🍫', 0.3, 1.5, 0.12]], syn: [['oat', 'madu'], ['almond', 'coklat'], ['chia', 'oat']] },
    bayi: { n: 'Ibu & Bayi', ings: [['hypo', 'Formula hipoalergenik', '🛡️', 1.2, 1, 0.16], ['telon', 'Minyak telon', '🫙', 0.8, 1.2, 0.08], ['aloe', 'Lidah buaya', '🌵', 0.8, 0.8, 0.08], ['nopar', 'Tanpa pewangi', '🚫', 1, 0.6, 0.04], ['kamomil', 'Kamomil', '🌼', 0.8, 1, 0.1], ['vite', 'Vitamin E', '💛', 0.6, 0.8, 0.08]], syn: [['hypo', 'nopar'], ['aloe', 'kamomil'], ['telon', 'kamomil']] },
    gigi: { n: 'Kesehatan Gigi', ings: [['fluor', 'Fluoride', '🦷', 1.2, 0.8, 0.08], ['mint', 'Mint segar', '🌱', 0.3, 1.3, 0.04], ['siwak', 'Siwak', '🪵', 0.8, 1, 0.08], ['arang', 'Arang aktif', '⚫', 0.5, 1.2, 0.1], ['xylitol', 'Xylitol', '🍬', 1, 0.8, 0.1], ['putih', 'Pemutih lembut', '✨', 0.5, 1.3, 0.12]], syn: [['fluor', 'xylitol'], ['mint', 'siwak'], ['arang', 'mint']] }
  },
  catGroup: { vitamin: 'sup', nutrisi: 'sup', sportnut: 'sup', lansia: 'sup', herbal: 'sup', jamu: 'sup', diabetes: 'sup', obat: 'obat', perawatan: 'kulit', skincare: 'kulit', kosmetik: 'kulit', suncare: 'kulit', beauty: 'kulit', minuman: 'minum', kulkas: 'minum', makanan: 'makan', bayi: 'bayi', ibu: 'bayi', gigi: 'gigi' },
  shapes: { sup: ['bottle', 'jar', 'box'], obat: ['blister', 'box', 'bottle'], kulit: ['tube', 'bottle', 'jar'], minum: ['pet', 'bottle'], makan: ['pack', 'box', 'jar'], bayi: ['bottle', 'tube', 'jar'], gigi: ['tube', 'box'] },
  shapeName: { bottle: 'Botol', jar: 'Toples', box: 'Dus', blister: 'Strip', tube: 'Tube', pet: 'Botol PET', pack: 'Kemasan', sachet: 'Sachet' },
  colors: ['#e53935', '#ef6c00', '#fdd835', '#43a047', '#00897b', '#1e88e5', '#3949ab', '#8e24aa', '#d81b60', '#6d4c41'],
  styles: [['klasik', 'Klasik', 1, 0], ['modern', 'Modern', 1.02, 0.15], ['natural', 'Natural', 1.02, 0.15], ['premium', 'Premium', 1.1, 0.4]],
  batches: [[24, 45], [48, 75], [96, 120]],
  promos: [['none', 'Tanpa promo', 0, 1, 0], ['banner', '🪧 Spanduk & poster', 150000, 1.5, 3], ['sampling', '🎁 Tester gratis + SPG demo', 350000, 2, 3]],
  bad: /panadol|bodrex|tolak ?angin|betadine|enervon|redoxon|sangobion|promag|komix|antangin|hemaviton|imboost|mixagrip|paramex|neozep|decolgen|woods|obh|vicks|insto|rohto|cetaphil|ponds|pond's|nivea|vaseline|citra|lifebuoy|dettol|pepsodent|sensodyne|pocari|aqua|yakult|milo|sgm|bebelac|dancow|zwitsal|cussons|kalpanax|salonpas|counterpain|hansaplast|sakatonik|curcuma|diapet|entrostop|oskadon|konidin|laserin|tempra|proris|sanmol|stimuno|ester-?c|wardah|garnier|scarlett|emina|somethinc|bioaqua|kahf|marina|kalbe|kimia farma|sido ?muncul|combantrin|caladine|sariayu|mustika ratu|fatigon|neurobion|cdr|blackmores|nature'?s|holisticare|you c ?1000|kratingdaeng|extra ?joss|hydro ?coco|ultra|indomilk|frisian|nestle|danone|unilever|wings|mayora|indofood/i
};
const psS59 = () => (S.ps59 = S.ps59 && typeof S.ps59 === 'object' ? S.ps59 : { list: [], batch: null, made: 0, sold: 0, rev: 0 });
const psLine59 = id => psS59().list.find(l => l.id === id);
const psMax59 = () => Math.min(6, 1 + Math.floor(Math.max(0, S.level - PS59.lv) / 5));
const psCats59 = () => unlockedCats().filter((c, i, a) => a.indexOf(c) === i && PS59.catGroup[c] && catById[c] && !catById[c].fixture);
const psRef59 = cat => { const ps = D.products.filter(p => p.cat === cat && !p.own); return ps.length ? ps.reduce((a, p) => a + p.sell, 0) / ps.length : 50000; };
function psRegister59(m) {
  for (let i = D.products.length - 1; i >= 0; i--) if (D.products[i].own) { delete prodById[D.products[i].id]; D.products.splice(i, 1); }
  const st = (m && m.ps59 && Array.isArray(m.ps59.list)) ? m.ps59.list : [];
  st.forEach(l => { if (!l || !l.id || !catById[l.cat]) return; const p = { id: l.id, cat: l.cat, name: l.name, gen: 'Produk Sendiri · ' + (l.ingsN || []).slice(0, 2).join(' + '), unit: l.unit || 'kemasan', emoji: '⭐', sell: l.price, buy: l.cost, own: true }; D.products.push(p); prodById[p.id] = p; D.looks[p.id] = [l.shape, l.color]; });
  const fix = sto => { if (!sto) return; st.forEach(l => { if (!Array.isArray(sto[l.id])) sto[l.id] = []; }); };
  if (m) { fix(m.stock); Object.values((m.hq && m.hq.stores) || {}).forEach(s => fix(s.stock)); }
}
function psSync59(l) { const p = prodById[l.id]; if (p) { p.sell = l.price; p.buy = l.cost; p.name = l.name; } staticKey = ''; }
function psSugg59(l) { return Math.max(1000, Math.round(psRef59(l.cat) * (0.8 + 0.09 * l.q) / 500) * 500); }
function psDemand59(p) {
  const l = psLine59(p.id); if (!l) return 1;
  const pr = l.price / Math.max(1, psSugg59(l)), priceF = Math.max(0.12, Math.min(2.2, Math.pow(1 / pr, 2.2)));
  const promo = (l.promoUntil || 0) >= S.day ? (l.promoMul || 1) : 1, lvF = 1 + 0.12 * ((l.lv || 1) - 1), fame = 1 + Math.min(0.5, (l.sold || 0) / 400);
  return (0.5 + 0.4 * l.q) * priceF * promo * lvF * fame;
}
function pickProd59(pool) {
  if (!S.ps59 || !S.ps59.list.length || !pool.some(p => p.own)) return pick(pool);
  const ws = pool.map(p => p.own ? psDemand59(p) : 1), tot = ws.reduce((a, b) => a + b, 0); let r = Math.random() * tot;
  for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; } return pool[pool.length - 1];
}
// penjualan tercatat saat pembayaran selesai (kasir manual, auto-kasir & apoteker pendamping)
const fcOld59 = finalizeCheckout;
finalizeCheckout = function (c, o = {}) {
  let own = []; try { own = (c && c.items || []).filter(i => prodById[i.id] && prodById[i.id].own && !i.exp).map(i => [i.id, price(i.id)]); } catch (e) {}
  const r = fcOld59(c, o);
  if (own.length) { const s = psS59(); own.forEach(([id, pz]) => { const l = psLine59(id); if (!l) return; l.sold = (l.sold || 0) + 1; l.rev = (l.rev || 0) + pz; l.margin = (l.margin || 0) + (pz - l.cost); s.sold++; s.rev += pz; }); if (own.length) float(c.x, c.y - 135, '⭐ Produk Sendiri terjual ×' + own.length, '#c77c00'); }
  return r;
};
function psTick59() {
  if (!S || !S.ps59) return; const s = S.ps59, b0 = s.batch; if (!b0) return;
  if (Date.now() >= b0.readyAt) { const l = psLine59(b0.id); s.batch = null; if (!l) return save();
    if (!Array.isArray(S.stock[l.id])) S.stock[l.id] = []; S.stock[l.id].push({ q: b0.n, ed: S.day + 25 }); l.made = (l.made || 0) + b0.n; s.made += b0.n; staticKey = '';
    SFX.level(); toast56('🏭 Produksi selesai! <b>' + b0.n + '× ' + esc(l.name) + '</b> sudah di rak ' + esc(catById[l.cat].name) + ' ⭐', 6000); float(640, 280, '🏭 ' + l.name + ' masuk rak!', '#c77c00'); save(); if ($('#mbox [data-ps59]')) openPS59(); }
}
const psReadyN59 = () => S && S.ps59 && S.ps59.batch && Date.now() >= S.ps59.batch.readyAt ? 1 : 0;
const psCost59 = (g, ings, style, cat) => { const st = PS59.styles.find(s => s[0] === style) || PS59.styles[0]; const add = ings.reduce((a, id) => a + ((PS59.groups[g].ings.find(x => x[0] === id) || [])[5] || 0), 0); return Math.max(500, Math.round(psRef59(cat) * (0.36 + add) * st[2] / 100) * 100); };
function psBaseQ59(g, ings, style) {
  const G = PS59.groups[g], st = PS59.styles.find(s => s[0] === style) || PS59.styles[0];
  const q = ings.reduce((a, id) => a + ((G.ings.find(x => x[0] === id) || [])[3] || 0), 0), ap = ings.reduce((a, id) => a + ((G.ings.find(x => x[0] === id) || [])[4] || 0), 0);
  const syn = G.syn.filter(([a1, b1]) => ings.includes(a1) && ings.includes(b1)).length;
  return { q: Math.max(1, Math.min(3.5, 1.2 + q * 0.35 + ap * 0.15 + syn * 0.45 + st[3])), syn };
}
const psDevFee59 = n => 250000 + 75000 * n;
// gambar kemasan (pratinjau besar, detail: bayangan, kilap, label, stempel)
function drawPack59(g, shape, color, name, style, cx, by, s) {
  g.save(); g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(cx + s * 0.06, by + 2, s * 0.42, s * 0.07, 0, 0, 7); g.fill();
  A.product(g, shape, color, cx, by, s);
  const lw = shape === 'pet' ? s * 0.32 : shape === 'blister' ? s * 0.8 : shape === 'tube' ? s * 0.36 : s * 0.5, ly = by - s * (shape === 'blister' ? 0.5 : shape === 'tube' ? 0.6 : 0.55), lh = s * (shape === 'blister' ? 0.14 : 0.24);
  const lg = g.createLinearGradient(0, ly, 0, ly + lh); lg.addColorStop(0, '#ffffff'); lg.addColorStop(1, style === 'premium' ? '#fff3c4' : style === 'natural' ? '#eef7e6' : '#eef3f6');
  g.fillStyle = lg; g.beginPath(); g.roundRect(cx - lw / 2, ly, lw, lh, s * 0.02); g.fill();
  g.strokeStyle = style === 'premium' ? '#c9a227' : shade(color, 0.7); g.lineWidth = Math.max(1, s * 0.012); g.stroke();
  g.fillStyle = shade(color, 0.6); g.font = '900 ' + Math.max(6, s * 0.07) + 'px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let nm = String(name || 'Produk').toUpperCase(); while (g.measureText(nm).width > lw * 0.92 && nm.length > 3) nm = nm.slice(0, -1); g.fillText(nm, cx, ly + lh * 0.42);
  g.fillStyle = style === 'premium' ? '#c9a227' : '#90a4ae'; g.font = '800 ' + Math.max(5, s * 0.045) + 'px Nunito,sans-serif'; g.fillText(style === 'natural' ? '🌿 ALAMI' : style === 'premium' ? '★ PREMIUM ★' : 'APOTEK SEHAT MART', cx, ly + lh * 0.8);
  const sh = g.createLinearGradient(cx - s * 0.3, 0, cx + s * 0.3, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.35, 'rgba(255,255,255,.35)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(cx - s * 0.3, by - s, s * 0.6, s);
  g.fillStyle = '#ffd54f'; g.beginPath(); const sx = cx + s * 0.26, sy = by - s * 0.82, R = s * 0.09; for (let a = 0; a < 16; a++) { const rad = a % 2 ? R * 0.6 : R, an = a * Math.PI / 8; g.lineTo(sx + Math.cos(an) * rad, sy + Math.sin(an) * rad); } g.fill(); g.fillStyle = '#7a4f00'; g.font = '900 ' + Math.max(5, s * 0.05) + 'px Nunito,sans-serif'; g.fillText('BARU', sx, sy + 0.5);
  g.restore();
}
const psImgCache59 = {};
function psImg59(l, sz = 84) { const k = [l.id, l.shape, l.color, l.name, l.style, sz].join('|'); if (psImgCache59[k]) return psImgCache59[k]; const c = document.createElement('canvas'); c.width = sz * 2; c.height = sz * 2; const g = c.getContext('2d'); g.scale(2, 2); const bg = g.createRadialGradient(sz / 2, sz * 0.45, 4, sz / 2, sz / 2, sz * 0.7); bg.addColorStop(0, '#fffde7'); bg.addColorStop(1, '#e0f2f1'); g.fillStyle = bg; g.fillRect(0, 0, sz, sz); drawPack59(g, l.shape, l.color, l.name, l.style, sz / 2, sz * 0.88, sz * 0.74); return (psImgCache59[k] = c.toDataURL()); }
// ---- wizard ----
let PSW = null;
const PS_STEPS = ['Kategori', 'Formula', 'Kemasan', 'Nama', 'Uji Mutu', 'Produksi', 'Peluncuran'];
function psNew59() { const cats = psCats59(); const cat = cats[0]; const g = PS59.catGroup[cat]; PSW = { step: 0, cat, g, ings: [], shape: PS59.shapes[g][0], color: PS59.colors[5], style: 'klasik', name: '', test: [], q: 0, base: 0, price: 0, batch: 0, promo: 'none', id: '' }; }
function psStepper59() { return '<div class="psst">' + PS_STEPS.map((s, i) => '<span class="' + (i < PSW.step ? 'ok' : i === PSW.step ? 'on' : '') + '"><i>' + (i < PSW.step ? '✓' : i + 1) + '</i><b>' + s + '</b></span>').join('<em></em>') + '</div>'; }
function psPrevBox59() { return '<div class="psprev"><canvas id="pscv" width="360" height="380"></canvas><div class="psprevt">' + esc(PSW.name || 'Produk kamu') + '<br><span class="muted">' + esc(catById[PSW.cat] ? catById[PSW.cat].name : '') + '</span></div></div>'; }
function psDrawPrev59() { const c = $('#pscv'); if (!c) return; const g = c.getContext('2d'), t = performance.now() / 1000; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 360, 380);
  const bg = g.createRadialGradient(180, 170, 20, 180, 190, 240); bg.addColorStop(0, '#fffde7'); bg.addColorStop(1, '#b2dfdb'); g.fillStyle = bg; g.fillRect(0, 0, 360, 380);
  g.save(); g.globalAlpha = 0.25; g.translate(180, 170); g.rotate(t * 0.3); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillStyle = i % 2 ? '#fff' : '#ffe082'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -260); g.lineTo(30, -260); g.fill(); } g.restore();
  rr(g, 70, 318, 220, 22, 11, 'rgba(0,0,0,.12)'); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(180, 322, 120, 20, 0, 0, 7); g.fill(); g.fillStyle = '#cfd8dc'; g.beginPath(); g.ellipse(180, 326, 120, 16, 0, 0, Math.PI); g.fill();
  const bob = Math.sin(t * 2) * 4; drawPack59(g, PSW.shape, PSW.color, PSW.name || 'Produk', PSW.style, 180, 318 + bob * 0.3, 230 + bob);
  for (let i = 0; i < 5; i++) { const a = t * 1.5 + i * 1.3, x = 180 + Math.cos(a) * 140, y = 150 + Math.sin(a * 1.3) * 90; g.fillStyle = 'rgba(255,255,255,' + (0.5 + 0.5 * Math.sin(t * 4 + i)) + ')'; g.font = '16px ' + EMOJI_FONT; g.fillText('✨', x, y); }
  if ($('#pscv') && !$('#modal').classList.contains('hidden')) PSW.raf = requestAnimationFrame(psDrawPrev59); }
function psWizard59() {
  cancelAnimationFrame(PSW.raf || 0);
  const G = PS59.groups[PSW.g], s = PSW.step, cost = psCost59(PSW.g, PSW.ings, PSW.style, PSW.cat), bq = psBaseQ59(PSW.g, PSW.ings, PSW.style);
  let body = '', can = true, nextTxt = 'Lanjut ›';
  if (s === 0) { const cats = psCats59(); body = '<h3>1. Pilih kategori produk</h3><p class="muted">Produk akan dijual di rak kategori ini. Harga acuan dihitung dari produk sejenis di tokomu.</p><div class="pscats">' + cats.map(c => '<button class="pscat ' + (c === PSW.cat ? 'on' : '') + '" data-pc="' + c + '" style="--cc:' + catById[c].color + '"><span>' + (catById[c].emoji || '📦') + '</span><b>' + catById[c].name + '</b><small>acuan ' + rpShort(psRef59(c)) + '</small></button>').join('') + '</div>'; }
  if (s === 1) { body = '<h3>2. Racik formula <span class="muted" style="font-size:14px">(pilih 2–3 bahan)</span></h3><div class="psings">' + G.ings.map(([id, n, ic, q, ap, c]) => '<button class="psing ' + (PSW.ings.includes(id) ? 'on' : '') + '" data-pi="' + id + '"><span>' + ic + '</span><b>' + n + '</b><small>mutu ' + '●'.repeat(Math.round(q * 2)) + ' · daya tarik ' + '●'.repeat(Math.round(ap * 2)) + ' · biaya +' + Math.round(c * 100) + '%</small></button>').join('') + '</div><div class="pssyn">' + (bq.syn ? '✨ <b>Kombinasi cocok!</b> Bonus mutu +' + (bq.syn * 0.45).toFixed(1) + '★' : '💡 Coba cari pasangan bahan yang cocok untuk bonus mutu.') + ' · Perkiraan mutu awal <b>' + bq.q.toFixed(1) + '★</b> · modal/unit ±' + rp(cost) + '</div>'; can = PSW.ings.length >= 2; }
  if (s === 2) { body = '<h3>3. Desain kemasan</h3><div class="psrow"><b>Bentuk</b>' + PS59.shapes[PSW.g].map(sh => '<button class="btn small ' + (sh === PSW.shape ? '' : 'sec') + '" data-psh="' + sh + '">' + PS59.shapeName[sh] + '</button>').join('') + '</div><div class="psrow"><b>Warna</b>' + PS59.colors.map(c => '<button class="pssw ' + (c === PSW.color ? 'on' : '') + '" data-pco="' + c + '" style="background:' + c + '"></button>').join('') + '</div><div class="psrow"><b>Gaya label</b>' + PS59.styles.map(([id, n, m, b]) => '<button class="btn small ' + (id === PSW.style ? '' : 'sec') + '" data-pst="' + id + '">' + n + (b ? ' <small>+' + b.toFixed(2).replace(/0$/, '') + '★</small>' : '') + (m > 1 ? ' <small>biaya +' + Math.round((m - 1) * 100) + '%</small>' : '') + '</button>').join('') + '</div>'; }
  if (s === 3) { const sug = psNameIdeas59(); body = '<h3>4. Beri nama merek <span class="muted" style="font-size:14px">(fiktif, bukan merek asli)</span></h3><input id="psnm" maxlength="22" placeholder="mis. ' + esc(sug[0]) + '" value="' + esc(PSW.name) + '" style="font-size:20px;padding:8px 12px;border-radius:10px;border:2px solid #b2dfdb;width:100%;box-sizing:border-box"><div class="psrow"><b>Ide</b>' + sug.map(n => '<button class="btn small sec" data-pn="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div><div id="psnmerr" class="muted"></div>'; can = psNameOk59(PSW.name) === ''; }
  if (s === 4) { body = '<h3>5. Uji mutu di laboratorium</h3><p class="muted">Hentikan jarum tepat di zona hijau. 3 uji: <b>stabilitas</b>, <b>rasa/aroma</b>, <b>keamanan</b>. Makin tepat, makin tinggi bintang mutu.</p><canvas id="psqc" width="560" height="110" style="width:100%;max-width:560px;border-radius:14px"></canvas><div class="row center"><button class="btn gold big59" id="psgo" ' + (PSW.test.length >= 3 ? 'disabled' : '') + '>⏹ Uji ' + ['Stabilitas', 'Rasa/Aroma', 'Keamanan', 'selesai'][Math.min(3, PSW.test.length)] + '</button></div><div class="pssyn">Hasil: ' + (PSW.test.length ? PSW.test.map(v => v >= 0.5 ? '🌟 Sempurna' : v > 0 ? '✅ Lulus' : '⚠️ Meleset').join(' · ') : '—') + (PSW.test.length >= 3 ? ' → Mutu akhir <b>' + PSW.q.toFixed(1) + '★</b>' : '') + '</div>'; can = PSW.test.length >= 3; }
  if (s === 5) { const fee = psDevFee59(PSW.ings.length); body = '<h3>6. Produksi batch pertama</h3><p class="muted">Biaya pengembangan & izin edar (fiktif) <b>' + rp(fee) + '</b> dibayar sekali. Pilih jumlah produksi:</p><div class="psbat">' + PS59.batches.map(([n, sec], i) => { const tot = cost * n + 50000; return '<button class="psb ' + (i === PSW.batch ? 'on' : '') + '" data-pb="' + i + '"><b>' + n + ' unit</b><span>' + rp(tot) + '</span><small>⏱ ' + sec + ' dtk · modal ' + rp(cost) + '/unit</small></button>'; }).join('') + '</div>'; const tot = psDevFee59(PSW.ings.length) + cost * PS59.batches[PSW.batch][0] + 50000; body += '<div class="pssyn">Total: <b>' + rp(tot) + '</b> · Kas kamu ' + rp(S.cash) + (S.cash < tot ? ' — <b style="color:#d84343">kas kurang</b>' : '') + '</div>'; can = S.cash >= tot; nextTxt = '🏭 Bayar & mulai produksi'; }
  if (s === 6) { const l = psLine59(PSW.id); if (!l) { PSW = null; return openPS59(); } const sug = psSugg59(l); if (!PSW.price) PSW.price = sug; const m = PSW.price - l.cost;
    body = '<h3>7. Harga jual & promo peluncuran</h3><div class="psrow"><b>Harga</b><input type="range" id="psprice" min="' + Math.round(sug * 0.6) + '" max="' + Math.round(sug * 1.6) + '" step="500" value="' + PSW.price + '" style="flex:1"><b id="pspv">' + rp(PSW.price) + '</b></div><div class="pssyn">Saran ' + rp(sug) + ' · modal ' + rp(l.cost) + ' · margin <b style="color:' + (m > 0 ? '#0b7a5a' : '#d84343') + '">' + rp(m) + '/unit</b> · minat pembeli <b id="psdm">' + psDemandTxt59(l, PSW.price) + '</b></div>'
      + '<div class="psbat">' + PS59.promos.map(([id, n, c, mul, d]) => '<button class="psb ' + (id === PSW.promo ? 'on' : '') + '" data-pp="' + id + '"><b>' + n + '</b><span>' + (c ? rp(c) : 'Gratis') + '</span><small>' + (mul > 1 ? 'minat ×' + mul + ' selama ' + d + ' hari' : 'Biasa saja') + '</small></button>').join('') + '</div>' + psBatchHtml59(); nextTxt = '🎉 Luncurkan!'; const pc = PS59.promos.find(p => p[0] === PSW.promo); can = S.cash >= pc[2]; }
  modal('<div data-ps59="w"><h2>🧪 Produk Sendiri <span class="muted" style="font-size:14px">· kas ' + rp(S.cash) + '</span></h2>' + psStepper59() + '<div class="pswrap"><div class="psmain">' + body + '</div>' + psPrevBox59() + '</div><div class="row between"><button class="btn sec" id="psback">' + (s === 0 ? '← Kantor Pusat' : s === 6 ? '' : '‹ Kembali') + '</button><span class="muted" style="font-size:12px">Merek & produk fiktif · hiburan/edukasi</span><button class="btn ' + (s >= 5 ? 'gold' : '') + '" id="psnext" ' + (can ? '' : 'disabled') + '>' + nextTxt + '</button></div></div>', true);
  if (s === 6) $('#psback').style.visibility = 'hidden';
  psDrawPrev59();
  $('#psback').onclick = () => { if (s === 0) { PSW = null; return openKantor59(); } if (s === 6) return; PSW.step--; if (PSW.step === 4) { PSW.test = []; } psWizard59(); };
  $('#psnext').onclick = () => psNext59();
  $$('[data-pc]').forEach(b => b.onclick = () => { PSW.cat = b.dataset.pc; const g = PS59.catGroup[PSW.cat]; if (g !== PSW.g) { PSW.g = g; PSW.ings = []; PSW.shape = PS59.shapes[g][0]; } SFX.click(); psWizard59(); });
  $$('[data-pi]').forEach(b => b.onclick = () => { const id = b.dataset.pi, i = PSW.ings.indexOf(id); if (i >= 0) PSW.ings.splice(i, 1); else if (PSW.ings.length < 3) PSW.ings.push(id); else return SFX.err(); SFX.pop(); psWizard59(); });
  $$('[data-psh]').forEach(b => b.onclick = () => { PSW.shape = b.dataset.psh; SFX.click(); psWizard59(); });
  $$('[data-pco]').forEach(b => b.onclick = () => { PSW.color = b.dataset.pco; SFX.click(); psWizard59(); });
  $$('[data-pst]').forEach(b => b.onclick = () => { PSW.style = b.dataset.pst; SFX.click(); psWizard59(); });
  $$('[data-pn]').forEach(b => b.onclick = () => { PSW.name = b.dataset.pn; psWizard59(); });
  const nm = $('#psnm'); if (nm) { nm.oninput = () => { PSW.name = nm.value; const e = psNameOk59(nm.value); $('#psnmerr').textContent = e; $('#psnext').disabled = !!e; const t = $('.psprevt'); if (t) t.firstChild.textContent = nm.value || 'Produk kamu'; }; }
  $$('[data-pb]').forEach(b => b.onclick = () => { PSW.batch = +b.dataset.pb; SFX.click(); psWizard59(); });
  $$('[data-pp]').forEach(b => b.onclick = () => { PSW.promo = b.dataset.pp; SFX.click(); psWizard59(); });
  const pr = $('#psprice'); if (pr) pr.oninput = () => { PSW.price = +pr.value; const l = psLine59(PSW.id); $('#pspv').textContent = rp(PSW.price); $('#psdm').textContent = psDemandTxt59(l, PSW.price); };
  if (s === 4) psQc59();
  bindRush59();
}
function psDemandTxt59(l, price) { const o = l.price; l.price = price; const d = psDemand59({ id: l.id }); l.price = o; return d >= 2 ? '🔥 sangat tinggi' : d >= 1.4 ? '😍 tinggi' : d >= 0.9 ? '🙂 normal' : d >= 0.5 ? '😕 rendah' : '🥶 sangat rendah'; }
function psNameIdeas59() { const G = { sup: ['VitaNusa', 'ImunKu', 'SehatPrima', 'FitHarian'], obat: ['ParaSehat', 'MeriRedam', 'DemamPergi', 'NyamanKu'], kulit: ['GlowDaun', 'KulitCeria', 'LembutKu', 'SegarAloe'], minum: ['SegarIon', 'JahePlus', 'LemonFit', 'MaduSegar'], makan: ['OatBahagia', 'CemilSehat', 'ProteinKu', 'BijiEmas'], bayi: ['BundaLembut', 'TelonCilik', 'BayiNyaman', 'SusuSayang'], gigi: ['GigiCeria', 'MintKilau', 'SenyumKu', 'SiwakFresh'] }[PSW.g] || ['SehatMart']; return G; }
function psNameOk59(n) { n = String(n || '').trim(); if (n.length < 3) return 'Minimal 3 huruf.'; if (!/^[\p{L}\p{N} .'&-]{3,22}$/u.test(n)) return 'Pakai huruf/angka saja (3–22).'; if (PS59.bad.test(n)) return '⚠️ Mirip merek asli — pakai nama fiktif buatanmu sendiri.'; if (BADRE.test(n)) { BADRE.lastIndex = 0; return 'Nama tidak sopan.'; } BADRE.lastIndex = 0; if (psS59().list.some(l => l.name.toLowerCase() === n.toLowerCase() && l.id !== PSW.id)) return 'Nama sudah dipakai produkmu.'; return ''; }
function psQc59() {
  const c = $('#psqc'); if (!c) return; const g = c.getContext('2d'); const round = PSW.test.length; if (round >= 3) { drawQc(1, 0.5, 0.2, true); return; }
  const zw = [0.24, 0.18, 0.13][round], zc = 0.2 + Math.random() * 0.6, sp = [0.9, 1.15, 1.4][round]; let t0 = performance.now(), stopped = false, pos = 0;
  function drawQc(p, z, w, done) { g.clearRect(0, 0, 560, 110); const bg = g.createLinearGradient(0, 0, 0, 110); bg.addColorStop(0, '#263238'); bg.addColorStop(1, '#37474f'); g.fillStyle = bg; g.fillRect(0, 0, 560, 110);
    rr(g, 30, 44, 500, 26, 13, '#eceff1'); const zg = g.createLinearGradient(0, 44, 0, 70); zg.addColorStop(0, '#69f0ae'); zg.addColorStop(1, '#00c853'); rr(g, 30 + (z - w / 2) * 500, 44, w * 500, 26, 8, zg); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(30 + z * 500 - 1, 44, 2, 26);
    for (let i = 0; i <= 10; i++) { g.fillStyle = '#90a4ae'; g.fillRect(30 + i * 50, 74, 1.5, 6); }
    const nx = 30 + p * 500; g.fillStyle = '#ff5252'; g.beginPath(); g.moveTo(nx, 40); g.lineTo(nx - 8, 26); g.lineTo(nx + 8, 26); g.fill(); g.fillRect(nx - 1.5, 40, 3, 34);
    g.fillStyle = '#fff'; g.font = '800 15px Nunito,sans-serif'; g.textAlign = 'left'; g.fillText('🧪 Uji ' + (round + 1) + '/3 · ' + ['Stabilitas', 'Rasa/Aroma', 'Keamanan'][Math.min(2, round)], 30, 18); if (done) { g.textAlign = 'right'; g.fillText('Selesai ✔', 530, 18); } }
  function loop(now) { if (stopped || !$('#psqc')) return; const t = (now - t0) / 1000; pos = 0.5 + 0.5 * Math.sin(t * sp * 2.4); drawQc(pos, zc, zw); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  $('#psgo').onclick = () => { if (stopped) return; stopped = true; const d = Math.abs(pos - zc) / (zw / 2); const v = d <= 0.35 ? 0.5 : d <= 1 ? 0.3 : 0; PSW.test.push(v); v >= 0.5 ? SFX.level() : v ? SFX.ok() : SFX.err();
    if (PSW.test.length >= 3) { PSW.base = psBaseQ59(PSW.g, PSW.ings, PSW.style).q; PSW.q = Math.max(1, Math.min(5, Math.round((PSW.base + PSW.test.reduce((a, x) => a + x, 0)) * 2) / 2)); }
    setTimeout(psWizard59, 350); };
}
function psNext59() {
  const s = PSW.step;
  if (s === 3) { const e = psNameOk59(PSW.name); if (e) return SFX.err(); PSW.name = PSW.name.trim(); }
  if (s === 5) { // bayar & produksi
    const cost = psCost59(PSW.g, PSW.ings, PSW.style, PSW.cat), [n, sec] = PS59.batches[PSW.batch], tot = psDevFee59(PSW.ings.length) + cost * n + 50000;
    if (S.cash < tot || psS59().list.length >= psMax59()) return SFX.err();
    if (psS59().batch) { toast56('🏭 Pabrik sedang memproduksi batch lain — tunggu selesai dulu.', 4000); return SFX.err(); }
    S.cash -= tot; day.capex = (day.capex || 0) + tot;
    const G = PS59.groups[PSW.g], id = 'ps_' + Date.now().toString(36);
    const l = { id, cat: PSW.cat, g: PSW.g, name: PSW.name, ings: PSW.ings.slice(), ingsN: PSW.ings.map(i => (G.ings.find(x => x[0] === i) || [0, i])[1]), shape: PSW.shape, color: PSW.color, style: PSW.style, q: PSW.q, cost, price: 0, lv: 1, sold: 0, rev: 0, margin: 0, made: 0, day: S.day, unit: PS59.shapeName[PSW.shape].toLowerCase(), promoUntil: 0, promoMul: 1, launched: false };
    l.price = psSugg59(l); psS59().list.push(l); psRegister59(S); psS59().batch = { id, n, readyAt: Date.now() + sec * 1000, total: sec * 1000 };
    PSW.id = id; PSW.price = l.price; PSW.step = 6; SFX.level(); addXP(30); save(); if (session && session.kind === 'user') cloudSave(true); return psWizard59();
  }
  if (s === 6) { const l = psLine59(PSW.id), pc = PS59.promos.find(p => p[0] === PSW.promo); if (!l || S.cash < pc[2]) return SFX.err();
    S.cash -= pc[2]; l.price = PSW.price; if (pc[3] > 1) { l.promoUntil = S.day + pc[4] - 1; l.promoMul = pc[3]; if (PSW.promo === 'sampling') changeRep(1); } l.launched = true; psSync59(l); save();
    const l2 = l; PSW = null; return psLaunchShow59(l2); }
  PSW.step++; if (PSW.step === 4) PSW.test = []; SFX.click(); psWizard59();
}
function psLaunchShow59(l) {
  confetti56(); SFX.level();
  modal('<div class="pslaunch"><h2>🎉 ' + esc(l.name) + ' resmi diluncurkan!</h2><div class="pslimg"><img src="' + psImg59(l, 160) + '" alt=""><span class="psribbon">✂️ GUNTING PITA</span></div><p>Produk akan tampil di rak <b>' + esc(catById[l.cat].name) + '</b> ' + (psS59().batch && psS59().batch.id === l.id ? 'begitu produksi selesai (⏱ ' + Math.max(0, Math.ceil((psS59().batch.readyAt - Date.now()) / 1000)) + ' dtk)' : 'sekarang') + '. Mutu <b>' + l.q.toFixed(1) + '★</b> · harga ' + rp(l.price) + ' · margin ' + rp(l.price - l.cost) + '/unit.</p><div class="row center"><button class="btn gold" id="psdash">📊 Lihat Produk Sendiri</button><button class="btn sec" id="x">Kembali main</button></div></div>');
  $('#psdash').onclick = () => openPS59(); bindClose();
}
function psBatchHtml59() { const b0 = psS59().batch; if (!b0) return ''; const l = psLine59(b0.id); if (!l) return ''; const left = Math.max(0, b0.readyAt - Date.now()), p = 1 - left / (b0.total || 1); const dia = Math.max(1, Math.ceil(left / 40000));
  return '<div class="psbatch"><span>🏭 Produksi <b>' + b0.n + '× ' + esc(l.name) + '</b></span><span class="rsbar big"><i style="width:' + Math.round(p * 100) + '%;background:#26a69a"></i></span><b id="pstime">' + (left ? Math.ceil(left / 1000) + ' dtk' : '✅ selesai') + '</b>' + (left > 2000 ? '<button class="btn gold small" id="psrush">⚡ Selesaikan · 💎 ' + dia + '</button>' : '') + '</div>'; }
function bindRush59() { const b = $('#psrush'); if (!b) return; b.onclick = () => { const b0 = psS59().batch; if (!b0) return; const left = Math.max(0, b0.readyAt - Date.now()), dia = Math.max(1, Math.ceil(left / 40000)); if (S.diamonds < dia) { SFX.err(); return openTopup59(); } S.diamonds -= dia; S.stats.diaSpent += dia; b0.readyAt = Date.now(); psTick59(); save(); cloudSave(true); if (PSW) psWizard59(); else openPS59(); }; }
// ---- dasbor Produk Sendiri ----
function openPS59() {
  tut59Mark('ps');
  if (S.level < PS59.lv && !S.ul56all) { SFX.err(); modal('<h2>🧪 Produk Sendiri</h2><div class="card center"><div style="font-size:54px">🔒</div>Terbuka di <b>Level ' + PS59.lv + '</b>. Layani pelanggan & resep untuk naik level, lalu ciptakan merek apotekmu sendiri!</div><div class="row end"><button class="btn sec" id="psb">← Kantor Pusat</button>' + closeBtn() + '</div>'); $('#psb').onclick = () => openKantor59(); bindClose(); return; }
  const s = psS59(), list = s.list, full = list.length >= psMax59();
  const cards = list.map(l => { const st = S.stock[l.id] ? qty(l.id) : 0, sugg = psSugg59(l), up = l.lv < 5, upc = Math.round(400000 * Math.pow(l.lv, 1.4) / 1000) * 1000, dm = psDemand59({ id: l.id }), promo = (l.promoUntil || 0) >= S.day;
    return '<div class="pscard"><img src="' + psImg59(l, 96) + '" alt=""><div class="psinfo"><b>' + esc(l.name) + '</b> <span class="ptag">v' + l.lv + '</span> ' + (promo ? '<span class="ptag ok">promo ×' + l.promoMul + '</span>' : '') + '<br><span class="muted" style="font-size:12px">' + esc(catById[l.cat].name) + ' · mutu ' + '★'.repeat(Math.floor(l.q)) + (l.q % 1 ? '½' : '') + ' · ' + esc((l.ingsN || []).join(', ')) + '</span>'
      + '<div class="psstat"><span>🗄️ Stok <b>' + st + '</b></span><span>🛒 Terjual <b>' + (l.sold || 0) + '</b></span><span>💰 Omset <b>' + rpShort(l.rev || 0) + '</b></span><span>📈 Laba <b>' + rpShort(l.margin || 0) + '</b></span></div>'
      + '<div class="psstat"><span>Harga <b>' + rp(l.price) + '</b></span><span>Modal ' + rp(l.cost) + '</span><span>Minat <b>' + psDemandTxt59(l, l.price) + '</b></span></div>'
      + '<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn small" data-psprod="' + l.id + '">🏭 Produksi lagi</button>' + (up ? '<button class="btn small gold" data-psup="' + l.id + '" ' + (S.cash < upc ? 'disabled' : '') + '>⬆️ Formula v' + (l.lv + 1) + ' · ' + rpShort(upc) + '</button>' : '<span class="ptag ok">Formula maksimal</span>') + '<button class="btn small sec" data-psprice="' + l.id + '">🏷️ Harga</button><button class="btn small sec" data-pspromo="' + l.id + '">📣 Promo</button></div></div></div>'; }).join('');
  modal('<div data-ps59="d"><h2>🧪 Produk Sendiri <span class="muted" style="font-size:14px">· kas ' + rp(S.cash) + '</span></h2><div class="pshero"><div><b>Merek rumah apotekmu</b><br><span class="muted">Margin lebih besar dari produk biasa, dijual di rak kategori pilihanmu, bisa di-upgrade. Total terjual <b>' + s.sold + '</b> · omset <b>' + rpShort(s.rev) + '</b></span></div><button class="btn gold big59" id="psnew" ' + (full || s.batch ? 'disabled' : '') + '>➕ Buat produk baru</button></div>'
    + (full ? '<div class="muted" style="font-size:13px">Slot produk ' + list.length + '/' + psMax59() + ' — slot bertambah tiap 5 level.</div>' : '') + (s.batch ? '<div class="muted" style="font-size:13px">Satu batch produksi berjalan dalam satu waktu.</div>' : '')
    + psBatchHtml59() + (cards || '<div class="card center muted" style="padding:20px">Belum ada produk. Tekan <b>➕ Buat produk baru</b> — 7 langkah seru dari meracik formula sampai gunting pita! ✂️</div>')
    + '<div class="row between"><button class="btn sec" id="psb">← Kantor Pusat</button>' + closeBtn() + '</div></div>', true);
  $('#psb').onclick = () => openKantor59(); bindClose(); bindRush59();
  const nb = $('#psnew'); if (nb) nb.onclick = () => { psNew59(); if (!PSW.cat) { SFX.err(); return toast56('Buka rak kategori yang cocok dulu (vitamin, obat bebas, minuman, dll).', 4000); } psWizard59(); };
  $$('[data-psprod]').forEach(b => b.onclick = () => psProduce59(b.dataset.psprod));
  $$('[data-psup]').forEach(b => b.onclick = () => { const l = psLine59(b.dataset.psup), upc = Math.round(400000 * Math.pow(l.lv, 1.4) / 1000) * 1000; if (S.cash < upc || l.lv >= 5) return SFX.err(); S.cash -= upc; day.capex = (day.capex || 0) + upc; l.lv++; l.q = Math.min(5, l.q + 0.5); l.cost = Math.max(500, Math.round(l.cost * 0.97 / 100) * 100); psSync59(l); SFX.level(); confetti56(); addXP(20); save(); openPS59(); });
  $$('[data-psprice]').forEach(b => b.onclick = () => psPriceModal59(b.dataset.psprice));
  $$('[data-pspromo]').forEach(b => b.onclick = () => psPromoModal59(b.dataset.pspromo));
  clearInterval(PSW_T59); PSW_T59 = setInterval(() => { if (!$('#mbox [data-ps59="d"]')) return clearInterval(PSW_T59); const t = $('#mbox .psbatch'); const b0 = psS59().batch; if (t && b0) { const left = Math.max(0, b0.readyAt - Date.now()); const p = 1 - left / (b0.total || 1); const i = t.querySelector('.rsbar i'); if (i) i.style.width = Math.round(p * 100) + '%'; const tm = $('#pstime'); if (tm) tm.textContent = left ? Math.ceil(left / 1000) + ' dtk' : '✅ selesai'; } }, 500);
}
let PSW_T59 = 0;
function psProduce59(id) { const l = psLine59(id); if (!l) return; if (psS59().batch) { SFX.err(); return toast56('🏭 Pabrik masih memproduksi batch lain.', 3500); }
  modal('<h2>🏭 Produksi ' + esc(l.name) + '</h2><div class="psbat">' + PS59.batches.map(([n, sec], i) => { const tot = l.cost * n + 50000; return '<button class="psb" data-pb="' + i + '" ' + (S.cash < tot ? 'disabled' : '') + '><b>' + n + ' unit</b><span>' + rp(tot) + '</span><small>⏱ ' + sec + ' dtk</small></button>'; }).join('') + '</div><p class="muted">Kas ' + rp(S.cash) + ' · modal ' + rp(l.cost) + '/unit + biaya setup ' + rp(50000) + '.</p><div class="row end"><button class="btn sec" id="psb">‹ Kembali</button></div>');
  $('#psb').onclick = () => openPS59();
  $$('[data-pb]').forEach(b => b.onclick = () => { const [n, sec] = PS59.batches[+b.dataset.pb], tot = l.cost * n + 50000; if (S.cash < tot || psS59().batch) return SFX.err(); S.cash -= tot; day.spent += tot; psS59().batch = { id: l.id, n, readyAt: Date.now() + sec * 1000, total: sec * 1000 }; SFX.ok(); save(); openPS59(); });
}
function psPriceModal59(id) { const l = psLine59(id), sug = psSugg59(l); let v = l.price;
  modal('<h2>🏷️ Harga ' + esc(l.name) + '</h2><div class="psrow"><input type="range" id="psprice" min="' + Math.round(sug * 0.6) + '" max="' + Math.round(sug * 1.6) + '" step="500" value="' + v + '" style="flex:1"><b id="pspv">' + rp(v) + '</b></div><div class="pssyn">Saran ' + rp(sug) + ' · modal ' + rp(l.cost) + ' · minat <b id="psdm">' + psDemandTxt59(l, v) + '</b></div><div class="row end"><button class="btn sec" id="psb">Batal</button><button class="btn" id="psok">Simpan harga</button></div>');
  $('#psprice').oninput = e => { v = +e.target.value; $('#pspv').textContent = rp(v); $('#psdm').textContent = psDemandTxt59(l, v); };
  $('#psb').onclick = () => openPS59(); $('#psok').onclick = () => { l.price = v; psSync59(l); SFX.ok(); save(); openPS59(); };
}
function psPromoModal59(id) { const l = psLine59(id);
  modal('<h2>📣 Promo ' + esc(l.name) + '</h2><div class="psbat">' + PS59.promos.filter(p => p[2]).map(([pid, n, c, mul, d]) => '<button class="psb" data-pp="' + pid + '" ' + (S.cash < c ? 'disabled' : '') + '><b>' + n + '</b><span>' + rp(c) + '</span><small>minat ×' + mul + ' · ' + d + ' hari</small></button>').join('') + '</div><div class="row end"><button class="btn sec" id="psb">‹ Kembali</button></div>');
  $('#psb').onclick = () => openPS59();
  $$('[data-pp]').forEach(b => b.onclick = () => { const p = PS59.promos.find(x => x[0] === b.dataset.pp); if (S.cash < p[2]) return SFX.err(); S.cash -= p[2]; day.spent += p[2]; l.promoUntil = S.day + p[4] - 1; l.promoMul = p[3]; if (p[0] === 'sampling') changeRep(1); SFX.ok(); confetti56(); save(); openPS59(); });
}

// ---------- 4. KANTOR PUSAT: hub hidup (banner animasi, ubin fitur berwarna, Produk Sendiri) ----------
const HQ59 = { raf: 0, t0: 0, sparks: [] };
function openKantor59() {
  tut59Mark('hq'); cancelAnimationFrame(HQ59.raf);
  const H0 = HQ(), nOpen = Object.keys(H0.br).filter(id => H0.br[id].open !== false).length, om = allOmset(), ps = psS59();
  const L = (k) => !unlocked56(k), lvOf = k => LV56[k] || 1;
  const tiles = [
    ['ps', '🧪', 'Produk Sendiri', ps.list.length ? ps.list.length + ' produk · terjual ' + ps.sold : 'Ciptakan merek apotekmu', '#ff8f00', '#ff5252', S.level < PS59.lv && !S.ul56all ? PS59.lv : 0, psReadyN59() ? '✅ Siap' : 'BARU'],
    ['kantor', '🏢', 'Kantor & Rapat', 'Rapat pagi, piala, dekorasi', '#26a69a', '#00796b', 0, hq57().meet !== wibDate() ? 'Rapat!' : ''],
    ['cabang', '🗺️', 'Cabang', nOpen + ' toko · buka kota baru', '#42a5f5', '#1565c0', L('hq_cabang') ? lvOf('hq_cabang') : 0, ''],
    ['ringkas', '📊', 'Laporan', 'Omset & laba semua toko', '#7e57c2', '#4527a0', L('hq_ringkas') ? lvOf('hq_ringkas') : 0, ''],
    ['event', '🎪', 'Event & Tender', H0.evt.pending || H0.tOffer ? 'Ada yang menunggu!' : 'Kontrak besar', '#ec407a', '#ad1457', L('hq_event') ? lvOf('hq_event') : 0, H0.evt.pending || H0.tOffer ? '!' : ''],
    ['keuangan', '💰', 'Keuangan', 'Investasi & pinjaman', '#66bb6a', '#2e7d32', L('hq_keuangan') ? lvOf('hq_keuangan') : 0, ''],
    ['usaha', '🏭', 'Usaha & Program', 'R&D, CSR, marketing', '#8d6e63', '#4e342e', L('hq_usaha') ? lvOf('hq_usaha') : 0, ''],
    ['auto', '👔', 'Manajer & Auto', 'Cabang jalan sendiri', '#5c6bc0', '#283593', L('auto') ? lvOf('auto') : 0, ''],
    ['lux', '🏎️', 'Aset Mewah', 'Motor, mobil, villa', '#ffca28', '#ff8f00', L('lux') ? lvOf('lux') : 0, ''],
    ['ipo', '📈', 'IPO & Saham', 'Go public (fiktif)', '#26c6da', '#00838f', L('hq_ipo') ? lvOf('hq_ipo') : 0, '']
  ];
  modal('<div data-hq59="1"><h2>🏛️ Kantor Pusat</h2><div class="hq59ban"><canvas id="hq59cv" width="1100" height="230"></canvas></div>'
    + '<div class="hq59stats"><span>💰<b>' + rpShort(S.cash) + '</b><small>Kas</small></span><span>💎<b>' + S.diamonds.toLocaleString('id-ID') + '</b><small>Permata</small></span><span>🏬<b>' + nOpen + '</b><small>Toko</small></span><span>📈<b>' + rpShort(om.today) + '</b><small>Omset hari ini</small></span><span>⭐<b>' + ps.list.length + '</b><small>Produk Sendiri</small></span><span>🎖️<b>Lv ' + S.level + '</b><small>' + esc(prestigeTitle()) + '</small></span></div>'
    + '<div class="hq59tiles">' + tiles.map(([k, i, n, d, c1, c2, lk, bd], ix) => '<button class="hqt59 ' + (lk ? 'lk' : '') + (k === 'ps' ? ' big' : '') + '" data-hq59="' + k + '" style="--c1:' + c1 + ';--c2:' + c2 + ';--d:' + (ix * 0.05) + 's"><span class="ic">' + i + '</span><b>' + n + '</b><small>' + (lk ? '🔒 Terbuka di Lv ' + lk : d) + '</small>' + (bd && !lk ? '<em>' + bd + '</em>' : '') + '</button>').join('') + '</div>'
    + '<div class="row end">' + closeBtn() + '</div></div>', true);
  const go = { ps: () => openPS59(), kantor: () => openHQ('kantor'), cabang: () => openHQ('cabang'), ringkas: () => openHQ('ringkas'), event: () => openHQ('event'), keuangan: () => openHQ('keuangan'), usaha: () => openHQ('usaha'), auto: () => openAuto(), lux: () => openLux(), ipo: () => openHQ('ipo') };
  $$('[data-hq59]').forEach(b => { if (b.tagName === 'BUTTON') b.onclick = () => { SFX.click(); if (b.classList.contains('lk')) { SFX.err(); return toast56('🔒 ' + b.querySelector('b').textContent + ' terbuka di level ' + (tiles.find(t => t[0] === b.dataset.hq59) || [])[6] + '. Terus layani pelanggan!', 3500); } go[b.dataset.hq59](); }; });
  bindClose(); HQ59.t0 = performance.now(); HQ59.sparks = [];
  const cvh = $('#hq59cv'); if (cvh) cvh.onpointerdown = e => { const r = cvh.getBoundingClientRect(), x = (e.clientX - r.left) * 1100 / r.width, y = (e.clientY - r.top) * 230 / r.height; for (let i = 0; i < 14; i++) HQ59.sparks.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 260, t: 0, c: ['#ffd54f', '#fff', '#69f0ae', '#ff8a80'][i % 4] }); SFX.pop(); };
  hqBanner59();
}
function hqBanner59() {
  const c = $('#hq59cv'); if (!c || $('#modal').classList.contains('hidden')) return; const g = c.getContext('2d'), t = (performance.now() - HQ59.t0) / 1000, Wb = 1100, Hb = 230;
  const f = day ? Math.min(1, day.t / day.len) : 0.3, night = f > 0.82;
  const sk = g.createLinearGradient(0, 0, 0, Hb); if (night) { sk.addColorStop(0, '#0d1b3e'); sk.addColorStop(1, '#3f51b5'); } else { sk.addColorStop(0, '#4fc3f7'); sk.addColorStop(0.7, '#b3e5fc'); sk.addColorStop(1, '#fff3e0'); } g.fillStyle = sk; g.fillRect(0, 0, Wb, Hb);
  // matahari/bulan & awan
  const sx = 120 + f * 860, sy = 60 + Math.pow(f - 0.5, 2) * 220; const sg = g.createRadialGradient(sx, sy, 4, sx, sy, 60); sg.addColorStop(0, night ? '#fffde7' : '#fff59d'); sg.addColorStop(0.3, night ? 'rgba(255,253,231,.6)' : 'rgba(255,235,59,.6)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, 60, 0, 7); g.fill();
  for (let i = 0; i < 5; i++) { const cx = ((i * 260 + t * (12 + i * 4)) % (Wb + 200)) - 100, cy = 30 + i * 13; g.fillStyle = night ? 'rgba(200,210,255,.25)' : 'rgba(255,255,255,.9)'; [[0, 0, 22], [20, -8, 26], [44, 0, 20], [22, 6, 22]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(cx + dx, cy + dy, r, 0, 7); g.fill(); }); }
  // gedung latar
  const R = lcg(77); for (let i = 0; i < 16; i++) { const bw = 40 + R() * 50, bh = 50 + R() * 90, bx = i * 72 - 20; g.fillStyle = night ? '#1a237e' : '#90a4ae'; g.fillRect(bx, Hb - 40 - bh, bw, bh); g.fillStyle = night ? 'rgba(255,241,118,.8)' : 'rgba(255,255,255,.45)'; for (let wy = Hb - 34 - bh; wy < Hb - 46; wy += 12) for (let wx = bx + 5; wx < bx + bw - 6; wx += 10) if (R() > (night ? 0.45 : 0.3) || (night && Math.sin(t * 2 + wx + wy) > 0.96)) g.fillRect(wx, wy, 5, 6); }
  // menara kantor pusat
  const tx = 470, tw = 160, th = 175, ty = Hb - 40 - th; const tg = g.createLinearGradient(tx, 0, tx + tw, 0); tg.addColorStop(0, '#26a69a'); tg.addColorStop(0.5, '#4db6ac'); tg.addColorStop(1, '#00695c'); g.fillStyle = tg; g.fillRect(tx, ty, tw, th);
  for (let wy = ty + 34; wy < Hb - 50; wy += 16) for (let wx = tx + 10; wx < tx + tw - 10; wx += 18) { const on = night ? Math.sin(wx * 3 + wy + t * 0.7) > -0.2 : true; g.fillStyle = on ? (night ? '#fff59d' : 'rgba(225,245,254,.9)') : '#004d40'; g.fillRect(wx, wy, 12, 10); }
  const shine = ((t * 120) % (tw + 160)) - 80; g.save(); g.beginPath(); g.rect(tx, ty, tw, th); g.clip(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(tx + shine, ty); g.lineTo(tx + shine + 40, ty); g.lineTo(tx + shine - 40, ty + th); g.lineTo(tx + shine - 80, ty + th); g.fill(); g.restore();
  rr(g, tx - 14, ty - 2, tw + 28, 28, 8, '#ffffff'); g.fillStyle = '#0b7a5a'; g.font = '900 16px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; let nm = ('✚ ' + (S.apotekName || 'Apotek Sehat Mart')).toUpperCase(); while (g.measureText(nm).width > tw + 16 && nm.length > 4) nm = nm.slice(0, -1); g.fillText(nm, tx + tw / 2, ty + 12);
  g.strokeStyle = '#455a64'; g.lineWidth = 3; g.beginPath(); g.moveTo(tx + tw - 20, ty - 2); g.lineTo(tx + tw - 20, ty - 40); g.stroke(); g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(tx + tw - 20, ty - 40); for (let k = 0; k <= 10; k++) g.lineTo(tx + tw - 20 + k * 3, ty - 40 + Math.sin(t * 6 + k * 0.6) * 2.5); g.lineTo(tx + tw + 10, ty - 28); for (let k = 10; k >= 0; k--) g.lineTo(tx + tw - 20 + k * 3, ty - 28 + Math.sin(t * 6 + k * 0.6) * 2.5); g.fill(); g.fillStyle = '#fff'; g.fillRect(tx + tw - 20, ty - 34, 30, 3);
  // jalan & mobil
  g.fillStyle = '#455a64'; g.fillRect(0, Hb - 40, Wb, 40); g.fillStyle = '#eceff1'; for (let x = -((t * 80) % 60); x < Wb; x += 60) g.fillRect(x, Hb - 21, 30, 3);
  ['#e53935', '#fdd835', '#1e88e5', '#43a047'].forEach((col, i) => { const dir = i % 2 ? -1 : 1, cx = ((i * 300 + t * (90 + i * 25) * dir) % (Wb + 120) + Wb + 120) % (Wb + 120) - 60, cy = Hb - (dir > 0 ? 14 : 30); rr(g, cx - 22, cy - 12, 44, 12, 4, col); rr(g, cx - 12, cy - 20, 24, 9, 4, shade(col, 1.2)); g.fillStyle = '#212121'; g.beginPath(); g.arc(cx - 13, cy, 4, 0, 7); g.arc(cx + 13, cy, 4, 0, 7); g.fill(); g.fillStyle = night ? '#fff59d' : 'rgba(255,255,255,.7)'; g.fillRect(dir > 0 ? cx + 20 : cx - 23, cy - 9, 3, 3); });
  // maskot Punai terbang
  if (typeof drawPetBird === 'function' && S.pet) { const bx = ((t * 70) % (Wb + 100)) - 50, by = 70 + Math.sin(t * 2) * 14; try { drawPetBird(g, bx, by, t, S.pet, true); } catch (e) {} }
  // koin & percikan
  HQ59.sparks.forEach(p => { p.t += 1 / 60; p.vy += 420 / 60; p.x += p.vx / 60; p.y += p.vy / 60; g.globalAlpha = Math.max(0, 1 - p.t / 1.1); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 4, 0, 7); g.fill(); g.globalAlpha = 1; }); HQ59.sparks = HQ59.sparks.filter(p => p.t < 1.1);
  g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, 14, 12, 250, 26, 13, 'rgba(0,0,0,.35)'); g.fillStyle = '#fff'; g.font = '800 13px Nunito,sans-serif'; g.textAlign = 'left'; g.fillText('👆 Ketuk langit untuk kembang api · Hari ' + S.day, 26, 25);
  HQ59.raf = requestAnimationFrame(hqBanner59);
}
// kantor (rapat, piala, dekorasi) bisa dibuka sejak awal
LV56.hq_kantor = 1;
// ---------- 8. TUTORIAL PEMAIN BARU (sorotan + panah, bisa dilewati & diulang) ----------
const TUT59 = [
  { k: 'kasir', t: '🧾 Pembeli memilih barang lalu <b>antre di KASIR</b>. Ketuk kasir untuk scan barang & menagih.', w: () => ({ x: KASIR.x - 14, y: KASIR.y0 - KASIR.h - 44, w: KASIR.w + 36, h: KASIR.h + 80 }), done: () => S.totalServed > TT59.served },
  { k: 'desk', t: '📄 Pasien <b>pembawa resep</b> antre di <b>MEJA APOTEKER ℞</b>. Ketuk mejanya → ambil obat sesuai resep → pilih etiket aturan pakai yang benar. Keluhan ringan dilayani di meja 💬 Konsultasi (kiri).', w: () => ({ x: DESK59.k.x - 8, y: 60, w: DESK59.a.x + DESK59.a.w - DESK59.k.x + 24, h: 250 }), start: () => { if (!customers.some(c => c.type === 'rx')) spawnCustomer('rx'); }, done: () => TT59.desk },
  { k: 'restok', t: '📦 Rak mulai kosong? Satu ketukan <b>Restok Semua</b> mengisi semua rak. Bayar 💎 = langsung penuh, atau pakai kas = dikirim supplier.', el: '[data-d59="restok"]', done: () => TT59.restok },
  { k: 'hq', t: '🏛️ <b>Kantor Pusat</b>: ciptakan <b>🧪 Produk Sendiri</b> (merek apotekmu), rapat pagi, buka cabang & banyak lagi.', el: '[data-d59="hq"]', done: () => TT59.hq || TT59.ps },
  { k: 'topup', t: '💎 <b>Top Up</b> permata lewat DOKU (perlu akun email). Permata masuk otomatis setelah pembayaran terverifikasi server.', el: '[data-d59="topup"]', done: () => TT59.topup },
  { k: 'menu', t: '☰ Fitur lain — Tim, Toko & Upgrade rak, Peringkat, Profil, Misi — ada di <b>Menu</b>. Tutorial ini bisa diulang dari sana. Selamat bertugas, Apoteker! 💚', el: '[data-d59="menu"]', done: () => TT59.menu, last: true }
];
const TT59 = { served: 0, desk: false, restok: false, hq: false, ps: false, topup: false, menu: false, step: -1 };
function tut59Mark(k) { if (k in TT59) TT59[k] = true; }
function tutStart59(restart) {
  if (!S) return; if (restart) S.tut59 = 0; if ((S.tut59 | 0) >= TUT59.length) return;
  Object.assign(TT59, { served: S.totalServed, desk: false, restok: false, hq: false, ps: false, topup: false, menu: false });
  TT59.step = S.tut59 | 0; const st = TUT59[TT59.step]; if (st.start) st.start(); save(); tutRender59();
}
function tutEnd59(skip) {
  const first = !S.tut59done; S.tut59 = 99; S.tut59done = true; TT59.step = -1; try { localStorage.setItem('asm_tut59', '1'); } catch (e) {}
  const el = $('#tut59'); if (el) { el.classList.add('hidden'); el.innerHTML = ''; }
  if (!skip && first) { S.cash += 250000; confetti56(); SFX.level(); float(640, 260, '🎓 Tutorial selesai! +Rp250.000', '#7b1fa2'); toast56('🎓 Mantap! Kamu siap mengelola apotek.', 5000); }
  save();
}
function tutNext59() { if (TT59.step < 0) return; S.tut59 = TT59.step + 1; if (S.tut59 >= TUT59.length) return tutEnd59(false); Object.assign(TT59, { served: S.totalServed, desk: false, restok: false, hq: false, ps: false, topup: false, menu: false }); TT59.step = S.tut59; const st = TUT59[TT59.step]; if (st.start) st.start(); SFX.pop(); save(); tutRender59(); }
function tutRender59() {
  const el = $('#tut59'), st = TUT59[TT59.step]; if (!el || !st) return;
  el.innerHTML = '<div class="hole59"></div><div class="arr59">👇</div><div class="tip59"><div class="st59">Langkah ' + (TT59.step + 1) + ' / ' + TUT59.length + '</div><div class="tx59">' + st.t + '</div><div class="row end"><button class="btn sec small" id="tq59">Lewati tutorial</button><button class="btn small" id="tn59">' + (st.last ? 'Selesai 🎉' : 'Lanjut ›') + '</button></div></div>';
  $('#tq59').onclick = () => tutEnd59(true); $('#tn59').onclick = () => tutNext59(); el.classList.remove('hidden'); tutPos59();
}
function tutRect59(st) {
  if (st.el) { const e = $(st.el); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left - 6, y: r.top - 6, w: r.width + 12, h: r.height + 12 }; }
  const w = st.w(), a = w2v59(w.x, w.y), b2 = w2v59(w.x + w.w, w.y + w.h); return { x: a.x, y: a.y, w: b2.x - a.x, h: b2.y - a.y };
}
function tutPos59() {
  const el = $('#tut59'), st = TUT59[TT59.step]; if (!el || !st || TT59.step < 0) return;
  const open = !$('#modal').classList.contains('hidden'); el.classList.toggle('hid59', open); if (open) return;
  const r = tutRect59(st); if (!r) return; const hole = el.querySelector('.hole59'), tip = el.querySelector('.tip59'), arr = el.querySelector('.arr59');
  Object.assign(hole.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
  const vw = innerWidth, vh = innerHeight, tw = Math.min(360, vw - 20), th = tip.offsetHeight || 140;
  // tempatkan tip di sisi yang paling lapang & tidak menutupi sorotan
  const spaces = [['left', r.x], ['right', vw - r.x - r.w], ['top', r.y], ['bottom', vh - r.y - r.h]];
  let side = spaces.filter(([s, v]) => (s === 'left' || s === 'right') ? v >= tw + 30 : v >= th + 30).sort((a1, b1) => b1[1] - a1[1])[0]; side = side ? side[0] : 'top';
  let tx, ty, ax, ay, ar;
  if (side === 'left') { tx = r.x - tw - 30; ty = r.y + r.h / 2 - th / 2; ax = r.x - 28; ay = r.y + r.h / 2 - 14; ar = '👉'; }
  else if (side === 'right') { tx = r.x + r.w + 30; ty = r.y + r.h / 2 - th / 2; ax = r.x + r.w + 2; ay = r.y + r.h / 2 - 14; ar = '👈'; }
  else if (side === 'top') { tx = r.x + r.w / 2 - tw / 2; ty = r.y - th - 34; ax = r.x + r.w / 2 - 14; ay = r.y - 32; ar = '👇'; }
  else { tx = r.x + r.w / 2 - tw / 2; ty = r.y + r.h + 34; ax = r.x + r.w / 2 - 14; ay = r.y + r.h + 2; ar = '👆'; }
  tx = Math.max(8, Math.min(vw - tw - 8, tx)); ty = Math.max(8, Math.min(vh - th - 8, ty));
  Object.assign(tip.style, { left: tx + 'px', top: ty + 'px', width: tw + 'px' }); Object.assign(arr.style, { left: ax + 'px', top: ay + 'px' }); arr.textContent = ar; arr.dataset.side = side;
}
function tutTick59() { if (TT59.step < 0 || !S || (S.tut59 | 0) >= TUT59.length) return; const st = TUT59[TT59.step]; if (!st) return; if (st.done() && $('#modal').classList.contains('hidden')) return tutNext59(); tutPos59(); }
// matikan tutorial & tur lama (diganti tutorial v5.9)
tutStart56 = function () {}; startTour = function () {};
const showResultOld59 = showResult; showResult = function (r) { TT59.desk = true; return showResultOld59(r); };
tutorial = function (next) {
  modal('<div class="wel59"><h2>🏪 Selamat datang di ' + esc(S.apotekName || 'apotekmu') + '!</h2><div class="wel59c"><div class="big59i">🧾 ℞ 📦 🏛️</div>Layani pembeli di <b>Kasir</b>, pasien resep di <b>Meja Apoteker</b>, isi rak dengan <b>Restok Semua</b>, lalu kembangkan usaha di <b>Kantor Pusat</b>.<br><span class="muted">Tutorial singkat 6 langkah — bisa dilewati & diulang dari Menu.</span></div><div class="disc">Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.</div><div class="row end"><button class="btn sec" id="tskip56">Lewati tutorial</button><button class="btn" id="st">Mulai main ▶</button></div></div>');
  const go = skip => { S.tutorialDone = true; S.notice = null; S.tut56 = 99; audio(); SFX.chime(); closeModal(); if (skip) { S.tut59 = 99; S.tut59done = true; save(); } else setTimeout(() => tutStart59(true), 700); if (next) next(); };
  $('#st').onclick = () => go(false); $('#tskip56').onclick = () => go(true);
};
function whatsNew59(n) {
  if (S.seen59) return n(); S.seen59 = true; save();
  const newbie = (S.totalServed | 0) < 30 && !S.tut59done;
  modal('<h2>🆕 v5.9 — Lebih rapi, lebih seru!</h2><ul class="wn"><li>⛶ Layar penuh tanpa gambar tambahan di kiri-kanan; tombol tidak saling tindih lagi.</li><li>🧭 HUD simpel: <b>📦 Restok Semua</b>, <b>🏛️ Kantor Pusat</b>, <b>💎 Top Up</b>, <b>☰ Menu</b>.</li><li>℞ <b>Meja Apoteker</b> kini khusus resep; keluhan ringan di meja 💬 Konsultasi.</li><li>🧪 <b>Produk Sendiri</b> di Kantor Pusat: racik, desain kemasan, uji mutu, produksi & luncurkan mereknya!</li><li>🎨 Rak, kulkas, booth promo & dekor lebih detail.</li><li>🎓 Tutorial baru (bisa diulang dari Menu).</li></ul><div class="row end">' + (newbie ? '' : '<button class="btn sec" id="wntut">🎓 Lihat tutorial</button>') + '<button class="btn" id="wnok">Gas!</button></div>');
  $('#wnok').onclick = () => { closeModal(); if (newbie) setTimeout(() => tutStart59(true), 500); n(); };
  if ($('#wntut')) $('#wntut').onclick = () => { closeModal(); setTimeout(() => tutStart59(true), 400); n(); };
}
whatsNew57 = (function (old) { return function (n) { if (!S.seen59) { S.seen57 = true; return whatsNew59(n); } return old(n); }; })(whatsNew57);
// ---------- migrasi simpanan ----------
const sanitizeOld59 = sanitize;
sanitize = function (m, ...rest) {
  m = sanitizeOld59(m, ...rest);
  m.ps59 = m.ps59 && typeof m.ps59 === 'object' ? m.ps59 : { list: [], batch: null, made: 0, sold: 0, rev: 0 };
  m.ps59.list = Array.isArray(m.ps59.list) ? m.ps59.list.filter(l => l && l.id && /^ps_[a-z0-9]+$/.test(l.id) && catById[l.cat]).slice(0, 6) : [];
  m.ps59.list.forEach(l => { l.q = Math.max(1, Math.min(5, +l.q || 2)); l.lv = Math.max(1, Math.min(5, l.lv | 0 || 1)); l.cost = Math.max(500, +l.cost || 10000); l.price = Math.max(500, +l.price || l.cost * 2); ['sold', 'rev', 'margin', 'made'].forEach(k => l[k] = Math.max(0, +l[k] || 0)); if (!PS59.colors.includes(l.color)) l.color = PS59.colors[0]; if (!PS59.shapeName[l.shape]) l.shape = 'box'; l.name = String(l.name || 'Produk').slice(0, 22); });
  ['made', 'sold', 'rev'].forEach(k => m.ps59[k] = Math.max(0, +m.ps59[k] || 0));
  if (m.ps59.batch && !(m.ps59.batch.id && m.ps59.list.some(l => l.id === m.ps59.batch.id))) m.ps59.batch = null;
  psRegister59(m);
  m.tour53 = true; m.tut56 = 99; // tur/tutorial lama dimatikan
  if (m.tut59done) m.tut59 = 99;
  return m;
};
// ---------- loop UI v5.9 ----------
function ui59() { if (!S || !day) return; try { initUi59(); badges59(); tutTick59(); psTick59(); } catch (e) { loopErr(e); } }
setInterval(ui59, 400);
initUi59();
window.__v59 = { rsPlan59, rsApply59, openRestock59, openKantor59, openPS59, psS59, psLine59, psDemand59, psTick59, psRegister59, get PSW() { return PSW; }, set PSW(v) { PSW = v; }, psNew59, psWizard59, psNext59, tutStart59, tutNext59, tutEnd59, get TT59() { return TT59; }, TUT59, openMenu59, openCounter: p => openCounter(p), deskOf59, DESK59, V59, w2v59, openTopup59, storeSwitch59, pickProd59, PS59 };

// ================= v5.10: rak lebih banyak, dekor, kirim 💎 tanpa batas, cari pemain instan, hadiah DEV =================
// ---------- 0. SATU PINTU perubahan permata (siap dipindah ke server) ----------
// Semua perubahan S.diamonds (kode lama maupun baru) lewat setter ini → dicatat di S.diaLog510.
// Kode v5.10 memakai diaAdd510(n, alasan). Untuk pindah ke server cukup ganti isi diaAdd510/diaCommit510.
const DIA510 = { reason: '' };
function diaCommit510(st, delta, reason) { const l = Array.isArray(st.diaLog510) ? st.diaLog510 : (st.diaLog510 = []); l.unshift([Date.now(), delta, String(reason || 'game').slice(0, 48)]); if (l.length > 40) l.length = 40; }
function diaHook510(st) {
  if (!st || typeof st !== 'object') return st; const d0 = Object.getOwnPropertyDescriptor(st, 'diamonds'); if (d0 && d0.get) return st;
  let v = Math.floor(+st.diamonds || 0); if (!(v >= 0)) v = 0;
  Object.defineProperty(st, 'diamonds', { enumerable: true, configurable: true, get: () => v, set: n => { n = Math.floor(+n || 0); if (n === v) return; const old = v; v = n; try { diaCommit510(st, n - old, DIA510.reason || 'game'); } catch (e) {} } });
  return st;
}
function diaAdd510(n, reason) { n = Math.floor(+n || 0); DIA510.reason = reason || 'game'; try { S.diamonds = S.diamonds + n; } finally { DIA510.reason = ''; } return S.diamonds; }
const sanOld510 = sanitize;
sanitize = function (m) { pad510(m); const r = sanOld510(m); pad510(r); try { if (r && r.gift) { r.gift.pend510 = r.gift.pend510 || null; } } catch (e) {} return diaHook510(r); };
// ---------- 1. RAK LEBIH BANYAK (7 kolom × 2 baris = 14) ----------
D.maxShelves = 14;
D.shelfOrder = [...D.shelfOrder.slice(0, 12), 'gigi', 'herbal'];
SH.w = 96; // + sisi 3D 14 = 110 < jarak 112 → tidak bertumpuk
function pad510(st) { try { const fix = o => { if (o && Array.isArray(o.shelfCats)) while (o.shelfCats.length < D.maxShelves) o.shelfCats.push(D.shelfOrder[o.shelfCats.length] || 'obat'); }; st = st || S; if (!st) return; fix(st); Object.values((st.hq && st.hq.stores) || {}).forEach(fix); } catch (e) {} }
pad510();
const ssOld510 = switchStore; switchStore = function (...a) { pad510(); const r = ssOld510.apply(this, a); pad510(); if (r && r.then) r.then(() => pad510()); return r; };
shelfRect = function (i) { const row = i < 7 ? 0 : 1, col = i % 7, y0 = row ? 385 : 215; return { x: 90 + col * 112, y0, y1: y0 + SH.depth, w: SH.w, h: SH.h, row }; };
// dekor & tata letak: semua dekor di dalam toko berupa stiker lantai (tidak menghalangi), dekor berdiri hanya di area samping
const WALK510 = [ // jalur pelanggan (dipakai uji otomatis: dekor berdiri tidak boleh menimpa)
  { x: 30, y: 290, w: 32, h: 330 }, { x: 30, y: 286, w: 890, h: 24 }, { x: 30, y: 466, w: 890, h: 24 }, { x: 890, y: 286, w: 30, h: 330 }, { x: 30, y: 594, w: 890, h: 26 },
  { x: 960, y: 240, w: 110, h: 150 }, { x: 1120, y: 240, w: 110, h: 150 }, { x: 1070, y: 495, w: 110, h: 150 }];
function deco510() { // dekor berdiri di area samping (koordinat dunia; hanya tampil bila layar lebih lebar dari 16:9)
  const out = []; if (PADX < 60) return out; const L = -PADX, R = W + PADX;
  out.push({ k: 'etalase', x: L + 14, y: 455, w: Math.min(118, PADX - 26), h: 120 });
  out.push({ k: 'tensi', x: L + 16, y: 600, w: 58, h: 92 });
  if (PADX > 120) out.push({ k: 'timbang', x: L + 82, y: 600, w: 40, h: 60 });
  out.push({ k: 'vending', x: R - Math.min(112, PADX - 22) - 12, y: 340, w: Math.min(112, PADX - 22), h: 150 });
  out.push({ k: 'galon', x: R - 64, y: 480, w: 44, h: 86 });
  if (PADX > 120) out.push({ k: 'atm', x: W + 14, y: 480, w: 52, h: 96 });
  out.push({ k: 'plant', x: R - 64, y: 640, w: 50, h: 76 });
  return out;
}
function sideWall510(sy, x0, x1) { // menggantikan dinding cermin (teks terbalik) — dinding & jendela digambar sendiri
  const th = theme(), pads = [[x0, 0], [W, x1]];
  pads.forEach(([a, b], side) => { const w = b - a; if (w < 4) return;
    const wg = ctx.createLinearGradient(0, sy, 0, WALL_B); wg.addColorStop(0, shade(th.wall, 1.04)); wg.addColorStop(1, shade(th.wall, 0.9)); ctx.fillStyle = wg; ctx.fillRect(a, sy, w, WALL_B - sy);
    // jendela besar dengan pemandangan luar
    const wx = a + 10, ww = w - 20, wy = sy + 10, wh = WALL_B - sy - 26; if (ww > 30 && wh > 20) {
      const sk = ctx.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, '#81d4fa'); sk.addColorStop(1, '#e1f5fe'); ctx.fillStyle = sk; ctx.fillRect(wx, wy, ww, wh);
      for (let k = 0; k < 5; k++) { const bx = wx + (k * 37 + side * 19) % Math.max(20, ww - 16), bh = 18 + ((k * 23 + side * 11) % 26); ctx.fillStyle = ['#90a4ae', '#b0bec5', '#a1887f', '#9fa8da', '#80cbc4'][k]; ctx.fillRect(bx, wy + wh - bh, 22, bh); ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let yy = wy + wh - bh + 4; yy < wy + wh - 4; yy += 7) { ctx.fillRect(bx + 4, yy, 4, 3); ctx.fillRect(bx + 13, yy, 4, 3); } }
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(wx + ww * 0.3, wy + 14, 14, 6, 0, 0, 7); ctx.ellipse(wx + ww * 0.3 + 12, wy + 11, 10, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#558b2f'; ctx.beginPath(); ctx.arc(wx + ww - 18, wy + wh - 14, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#6d4c41'; ctx.fillRect(wx + ww - 20, wy + wh - 6, 4, 6);
      const gl = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh); gl.addColorStop(0, 'rgba(255,255,255,.35)'); gl.addColorStop(0.4, 'rgba(255,255,255,0)'); gl.addColorStop(0.55, 'rgba(255,255,255,.18)'); gl.addColorStop(0.7, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(wx, wy, ww, wh);
      ctx.strokeStyle = shade(th.wall, 0.55); ctx.lineWidth = 4; ctx.strokeRect(wx, wy, ww, wh); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
      rr(ctx, wx - 4, wy + wh, ww + 8, 6, 2, shade(th.wall, 0.7)); }
    // lis bawah dinding
    ctx.fillStyle = shade(th.wall, 0.62); ctx.fillRect(a, WALL_B - 6, w, 6);
  });
}
function decoDraw510() { const list = deco510(); list.forEach(o => { ctx.save(); try { DECO510[o.k](o); } catch (e) {} ctx.restore(); }); }
function shadow510(x, y, w) { const g = ctx.createRadialGradient(x + w / 2, y, 2, x + w / 2, y, w * 0.6); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x + w / 2, y, w * 0.6, 8, 0, 0, 7); ctx.fill(); }
const DECO510 = {
  etalase(o) { const { x, y, w, h } = o, t = y - h; shadow510(x, y, w);
    const b = ctx.createLinearGradient(x, 0, x + w, 0); b.addColorStop(0, '#6d4c41'); b.addColorStop(0.5, '#8d6e63'); b.addColorStop(1, '#5d4037'); rr(ctx, x, y - 34, w, 34, 4, b);
    const gl = ctx.createLinearGradient(0, t, 0, y - 34); gl.addColorStop(0, 'rgba(225,245,254,.75)'); gl.addColorStop(1, 'rgba(179,229,252,.55)'); rr(ctx, x + 3, t, w - 6, h - 34, 4, gl, '#b0bec5', 2);
    const cols = ['#e53935', '#43a047', '#1e88e5', '#fb8c00', '#8e24aa', '#00897b']; for (let s = 0; s < 3; s++) { const sy = t + 8 + s * ((h - 44) / 3); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 6, sy + 22, w - 12, 2); for (let k = 0; k < Math.floor((w - 16) / 15); k++) { const c = cols[(k + s * 2) % 6]; const px = x + 9 + k * 15; rr(ctx, px, sy + 6, 11, 16, 2, c); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(px + 2, sy + 11, 7, 4); } }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(x + 8, t + 4); ctx.lineTo(x + 22, t + 4); ctx.lineTo(x + 10, y - 38); ctx.lineTo(x + 6, y - 38); ctx.fill();
    rr(ctx, x + w / 2 - 34, y - 26, 68, 16, 4, '#fff8e1', '#ffb300', 1.5); txt(ctx, '🩺 ETALASE ALKES', x + w / 2, y - 18, 8, '#5d4037'); },
  tensi(o) { const { x, y, w, h } = o, t = y - h; shadow510(x, y, w);
    const b = ctx.createLinearGradient(x, 0, x + w, 0); b.addColorStop(0, '#00897b'); b.addColorStop(1, '#00695c'); rr(ctx, x, t + 26, w, h - 26, 6, b); rr(ctx, x + 6, t, w - 12, 30, 6, '#eceff1', '#90a4ae', 1.5);
    const sc = ctx.createLinearGradient(0, t + 4, 0, t + 24); sc.addColorStop(0, '#263238'); sc.addColorStop(1, '#37474f'); rr(ctx, x + 10, t + 4, w - 20, 20, 3, sc); txt(ctx, '120/80', x + w / 2, t + 14, 9, '#69f0ae');
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 8, t + 40, w - 16, 18); txt(ctx, 'CEK TENSI', x + w / 2, t + 46, 8, '#00695c'); txt(ctx, 'GRATIS', x + w / 2, t + 54, 8, '#e53935');
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + w - 6, t + 64); ctx.quadraticCurveTo(x + w + 10, t + 72, x + w - 2, t + 84); ctx.stroke(); rr(ctx, x + w - 12, t + 80, 14, 9, 3, '#5c6bc0'); },
  timbang(o) { const { x, y, w, h } = o, t = y - h; shadow510(x, y, w); rr(ctx, x + w / 2 - 3, t + 14, 6, h - 22, 2, '#b0bec5'); const p = ctx.createLinearGradient(0, y - 10, 0, y); p.addColorStop(0, '#eceff1'); p.addColorStop(1, '#90a4ae'); rr(ctx, x, y - 10, w, 10, 3, p); rr(ctx, x + 2, t, w - 4, 18, 9, '#fafafa', '#78909c', 1.5); txt(ctx, '⚖️', x + w / 2, t + 9, 10, '#455a64'); },
  plant(o) { plant59(ctx, o.x + o.w / 2, o.y, o.w / 46, 1); },
  vending(o) { const { x, y, w, h } = o, t = y - h; shadow510(x, y, w);
    const b = ctx.createLinearGradient(x, 0, x + w, 0); b.addColorStop(0, '#c62828'); b.addColorStop(0.5, '#e53935'); b.addColorStop(1, '#b71c1c'); rr(ctx, x, t, w, h, 8, b);
    rr(ctx, x + 6, t + 6, w - 32, h - 40, 4, 'rgba(225,245,254,.9)', '#263238', 2);
    const cc = ['#29b6f6', '#66bb6a', '#ffca28', '#ff7043', '#ab47bc', '#26a69a']; const cols = Math.max(2, Math.floor((w - 40) / 14)); for (let r = 0; r < 4; r++) { ctx.fillStyle = '#90a4ae'; ctx.fillRect(x + 8, t + 30 + r * ((h - 50) / 4.2), w - 36, 2); for (let k = 0; k < cols; k++) { const px = x + 10 + k * 14, py = t + 12 + r * ((h - 50) / 4.2); rr(ctx, px, py, 10, 17, 3, cc[(k + r) % 6]); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(px + 2, py + 3, 3, 9); } }
    for (let k = 0; k < 6; k++) { rr(ctx, x + w - 22, t + 12 + k * 13, 14, 9, 2, k % 2 ? '#ffd54f' : '#eceff1'); }
    rr(ctx, x + 6, y - 30, w - 32, 22, 3, '#212121'); txt(ctx, 'MINUMAN SEGAR', x + (w - 26) / 2, y - 19, 8, '#fff');
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x + 8, t + 8, 6, h - 46); },
  galon(o) { const { x, y, w, h } = o, t = y - h; shadow510(x, y, w);
    const b = ctx.createLinearGradient(x, 0, x + w, 0); b.addColorStop(0, '#eceff1'); b.addColorStop(1, '#b0bec5'); rr(ctx, x, t + 34, w, h - 34, 5, b, '#90a4ae', 1);
    const gw = ctx.createLinearGradient(x, 0, x + w, 0); gw.addColorStop(0, 'rgba(129,212,250,.85)'); gw.addColorStop(0.5, 'rgba(225,245,254,.9)'); gw.addColorStop(1, 'rgba(79,195,247,.85)'); rr(ctx, x + 6, t, w - 12, 36, 10, gw, '#4fc3f7', 1.5);
    rr(ctx, x + 10, t + 50, 8, 8, 2, '#e53935'); rr(ctx, x + w - 18, t + 50, 8, 8, 2, '#1e88e5'); rr(ctx, x + 8, t + 66, w - 16, 4, 2, '#78909c'); },
  atm(o) { const { x, y, w, h } = o, t = y - h; shadow510(x, y, w);
    const b = ctx.createLinearGradient(x, 0, x + w, 0); b.addColorStop(0, '#1565c0'); b.addColorStop(1, '#0d47a1'); rr(ctx, x, t, w, h, 6, b); rr(ctx, x + 6, t + 6, w - 12, 14, 3, '#ffca28'); txt(ctx, 'ATM', x + w / 2, t + 13, 9, '#0d47a1');
    rr(ctx, x + 8, t + 26, w - 16, 26, 3, '#263238'); txt(ctx, 'Rp', x + w / 2, t + 39, 9, '#80deea'); for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) rr(ctx, x + 10 + k * 11, t + 58 + r * 8, 9, 6, 1.5, '#cfd8dc'); rr(ctx, x + 8, t + 86, w - 16, 4, 2, '#000'); }
};
// stiker lantai & topper rak (tanpa memakan ruang jalan)
function floor510(list) {
  list.push({ y: -5, f: () => { ctx.save(); ctx.globalAlpha = 0.85;
    const dec = (x, y, w, t, c) => { ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, -SKEW * 0.5, 0.5, 0, 0); rr(ctx, -w / 2, -14, w, 28, 14, c); ctx.restore(); txt(ctx, t, x, y, 10, '#fff'); };
    dec(905, 430, 120, '➡ KASIR', 'rgba(46,125,50,.78)');
    ctx.restore(); } });
  for (let i = 0; i < S.shelves; i++) { const r = shelfRect(i), top = r.y0 - 70, c = (catById[shelfCat(i)] || {}).box || ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28'];
    list.push({ y: r.y1 + 0.2, f: () => { for (let k = 0; k < 3; k++) { const bx = r.x + r.w - 26 + (k === 2 ? 6 : k * 11), by = top - (k === 2 ? 22 : 11), cc = c[k % c.length]; const g = ctx.createLinearGradient(bx, by, bx + 12, by + 11); g.addColorStop(0, shade(cc, 1.15)); g.addColorStop(1, shade(cc, 0.82)); rr(ctx, bx, by, 12, 11, 2, g, 'rgba(0,0,0,.18)', 1); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(bx + 2, by + 4, 8, 2.5); } } }); }
}
const exOld510 = extraScene59; extraScene59 = function (list) { exOld510(list); try { floor510(list); } catch (e) {} };
// ---------- 2. KIRIM 💎 TANPA BATAS (batas = saldo sendiri) ----------
const GS510 = { busy: false };
function giftBlock510(t) {
  if (!giftOnline()) return 'Kirim hadiah butuh akun online (Menu → Daftar / Masuk).';
  const u = BK.currentUser(), G = D.gift; if (!u) return 'Masuk dulu.';
  if (!u.emailVerified) return 'Verifikasi email dulu (Profil → Kirim ulang verifikasi).';
  if (S.level < G.minLevel) return 'Butuh Level ' + G.minLevel + ' (kamu Lv ' + S.level + ').';
  const age = (Date.now() - (u.createdAt || Date.now())) / 864e5; if (age < G.minAgeDays) return 'Akun harus berumur ≥ ' + G.minAgeDays + ' hari (sekarang ' + age.toFixed(1) + ' hari).';
  giftDayReset(); if (t === 'cash' && S.gift.n >= G.maxPerDay) return 'Batas ' + G.maxPerDay + '× kirim kas per hari tercapai.';
  return '';
}
giftBlock = function () { return giftBlock510(''); };
const diaFee510 = a => Math.ceil(a * D.gift.fee);
const diaMaxSend510 = () => { let a = Math.floor(S.diamonds / (1 + D.gift.fee)); while (a > 0 && a + diaFee510(a) > S.diamonds) a--; return Math.max(0, a); };
async function giftSendDia510(target, a, msg) {
  if (GS510.busy) throw new Error('Pengiriman sebelumnya masih berjalan.'); if (!(a >= 1)) throw new Error('Jumlah minimal 1 💎.');
  const fee = diaFee510(a); if (S.diamonds < a + fee) throw new Error('💎 tidak cukup (butuh ' + (a + fee) + ').');
  GS510.busy = true; const id = 'g' + String(session.uid).slice(0, 10) + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const base = { from: session.uid, to: target.uid, type: 'diamond', msg, fromName: (S.playerName || 'Apoteker').slice(0, 24), fromApotek: (S.apotekName || 'Apotek').slice(0, 24), fromCode: S.gift.code || '' };
  // potong saldo dulu & simpan tanda "sedang kirim" → aman dari kirim-ganda / reload di tengah jalan
  diaAdd510(-(a + fee), 'gift-send ' + id); S.gift.pend510 = { id, a, fee, to: target.uid, toName: target.apotekName || '', at: Date.now() }; save(); try { await cloudSave(true); } catch (e) {}
  try {
    let parts = 1;
    try { await BK.gift.send({ ...base, id, amount: a }); }
    catch (e) { // aturan server lama (maks 50 💎/hadiah) → kirim ATOMIK dalam beberapa paket ≤50 💎 (satu batch)
      if (!(/permission/i.test(String(e && (e.code || e.message))) && a > 50 && BK.gift.sendBatch)) throw e;
      const n = Math.ceil(a / 50); if (n > 450) { const er = new Error('Server masih memakai aturan lama (maks ' + (450 * 50) + ' 💎 sekali kirim). Minta admin mempublikasikan firestore.rules v5.10.'); er.code = 'rules-old'; throw er; }
      const list = []; for (let k = 0, left = a; k < n; k++) { const amt = Math.min(50, left); left -= amt; list.push({ ...base, id: id + '_' + k, amount: amt }); }
      await BK.gift.sendBatch(list); parts = n; }
    S.gift.pend510 = null; S.gift.log.unshift({ id, to: target.apotekName, t: 'diamond', a, d: wibDate() }); S.gift.log = S.gift.log.slice(0, 10); save(); cloudSave(true);
    return { id, fee, parts };
  } catch (e) {
    let sent = false; try { sent = !!(await BK.gift.exists(id)) || !!(await BK.gift.exists(id + '_0')); } catch (x) { sent = null; }
    if (sent === false) { diaAdd510(a + fee, 'gift-refund ' + id); S.gift.pend510 = null; save(); cloudSave(true); throw e; }
    if (sent === true) { S.gift.pend510 = null; save(); cloudSave(true); return { id, fee, parts: 1 }; }
    throw e; // status tidak pasti (offline) → pend510 dicek ulang saat online (giftRecover510)
  } finally { GS510.busy = false; }
}
async function giftRecover510() { // kirim yang terputus (tab ditutup/offline) → kembalikan saldo bila hadiah TIDAK pernah tercatat di server
  const p = S && S.gift && S.gift.pend510; if (!p || !giftOnline() || GS510.busy) return;
  try { const sent = !!(await BK.gift.exists(p.id)) || !!(await BK.gift.exists(p.id + '_0')); if (S.gift.pend510 !== p) return;
    if (!sent) { if (Date.now() - p.at < 20000) return; diaAdd510(p.a + p.fee, 'gift-refund ' + p.id); toast56('↩️ Kiriman ' + p.a + ' 💎 tidak tercatat di server — saldo dikembalikan.', 5000); }
    S.gift.pend510 = null; save(); cloudSave(true); } catch (e) {}
}
// ---------- 3. CARI PEMAIN (instan) ----------
async function emailHash510(email) { try { if (!email || !crypto.subtle) return ''; const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(email).trim().toLowerCase())); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } }
const REG510 = { ok: false, busy: false, at: 0, sig: '', fails: 0, legacy: false, pub: false };
async function registerCode510(force) {
  if (!giftOnline() || REG510.busy || !S) return null; const u = BK.currentUser(); if (!u) return null;
  const v = { uid: u.uid, apotekName: (S.apotekName || 'Apotek').slice(0, 24), name: (S.playerName || 'Apoteker').slice(0, 24) }, sig = u.uid + '|' + v.apotekName + '|' + v.name;
  if (!force && REG510.ok && REG510.sig === sig) return S.gift.code;
  REG510.busy = true; REG510.at = Date.now();
  try { const eh = await emailHash510(u.email), order = [...new Set([S.gift.salt | 0, 0, 1, 2, 3, 4, 5])];
    for (const salt of order) { const code = playerCode(u.uid, salt), ex = await BK.gift.getCode(code); if (ex && ex.uid !== u.uid) continue;
      const need = !ex || ex.apotekName !== v.apotekName || ex.name !== v.name || (!REG510.legacy && (ex.nameLower !== v.name.toLowerCase() || (eh && ex.emailHash !== eh)));
      if (need) { try { if (REG510.legacy) throw Object.assign(new Error('legacy'), { code: 'permission-denied' }); await BK.gift.setCode(code, { ...v, nameLower: v.name.toLowerCase(), emailHash: eh }); }
        catch (e) { if (!/permission/i.test(String(e && (e.code || e.message)))) throw e; REG510.legacy = true; await BK.gift.setCode(code, v); } }
      const back = await BK.gift.getCode(code); if (!back || back.uid !== u.uid) throw new Error('kode belum tercatat');
      S.gift.code = code; S.gift.salt = salt; REG510.ok = true; REG510.sig = sig; REG510.fails = 0; save();
      if (!REG510.pub) { REG510.pub = true; try { S.social.lastPub = 0; await pushPublic(true); } catch (e) {} }
      return code; }
  } catch (e) { REG510.ok = false; REG510.fails++; console.warn('kode pemain', e && (e.code || e.message)); } finally { REG510.busy = false; }
  return null;
}
registerCode = function () { return registerCode510(true); };
async function search510(q0) {
  const q = String(q0 || '').trim().replace(/^#/, '').replace(/\s+/g, ' '); if (!giftOnline()) return { q, list: [], err: 'Butuh akun online.' };
  if (q.length < 2) return { q, list: [], err: 'Ketik minimal 2 huruf (kode, nama apotek, nama pemain, atau email).' };
  const me = session.uid, out = new Map(); let self = false; const add = arr => (arr || []).forEach(x => { if (!x || !x.uid) return; if (x.uid === me) { self = true; return; } if (!out.has(x.uid)) out.set(x.uid, x); });
  const up = q.toUpperCase().replace(/\s/g, ''), jobs = [];
  if (/^[A-Z0-9]{6}$/.test(up)) jobs.push(BK.gift.getCode(up).then(r => add(r ? [r] : [])));
  if (/@/.test(q)) { const h = await emailHash510(q); if (h) jobs.push(BK.gift.search('emailHash', h, false).then(add)); }
  else { const lq = q.toLowerCase(); jobs.push(BK.gift.search('apotekLower', lq, true).then(add)); jobs.push(BK.gift.search('nameLower', lq, true).then(add)); }
  const rs = await Promise.allSettled(jobs), bad = rs.filter(r => r.status === 'rejected');
  const list = [...out.values()].sort((a, b) => (a.code === up ? -1 : 0) - (b.code === up ? -1 : 0)).slice(0, 12);
  return { q, list, self, err: bad.length && bad.length === rs.length ? String((bad[0].reason && (bad[0].reason.code || bad[0].reason.message)) || 'gagal') : '' };
}
function searchHtml510(r, btn) {
  if (!r.list.length) { if (r.err) return '<div class="sr510 no">⚠️ ' + esc(r.err) + '</div>'; return '<div class="sr510 no"><b>❌ Tidak ditemukan</b> untuk “' + esc(r.q) + '”' + (r.self ? ' (itu akunmu sendiri)' : '') + '.<br><span class="muted">Coba kode pemain 6 huruf, awal nama apotek / nama pemain, atau email lengkap. Pemain baru bisa dicari begitu masuk ke game.</span></div>'; }
  return '<div class="sr510 ok"><b>✅ Ditemukan ' + r.list.length + ' pemain</b></div>' + r.list.map((x, i) => '<div class="card row small sr510i"><div style="flex:1">🏪 <b>' + esc(x.apotekName || 'Apotek') + '</b> · ' + esc(x.name || '') + ' <span class="muted">kode <b>' + esc(x.code || '') + '</b></span></div>' + btn(x, i) + '</div>').join('');
}
// tombol cari di Teman & Chat (menggantikan kolom "kode saja")
const ofOld510 = openFriends;
openFriends = async function (msg) {
  const r = await ofOld510(msg); const box = $('#fcode') && $('#fcode').closest('.card'); if (!box || !socOnline()) return r;
  box.outerHTML = '<div class="card"><div class="row"><input id="fq510" maxlength="60" placeholder="Cari: kode pemain, nama apotek, nama pemain, atau email" style="flex:1"><button class="btn" id="fs510">🔎 Cari pemain</button><button class="btn sec small" id="fref">🔄</button></div><div id="fr510" class="muted" style="margin-top:6px"></div></div>';
  $('#fref').onclick = async () => { SOC.at = 0; await pollSocial(true); openFriends(); };
  const me = session.uid, X = BK.social, go = async () => { const el = $('#fr510'); el.innerHTML = '⏳ Mencari…'; const res = await search510($('#fq510').value); if (!$('#fr510')) return;
    el.innerHTML = searchHtml510(res, x => SOC.friends.some(f => f.uid === x.uid) ? '<span class="ptag ok">✔ Teman</span>' : SOC.reqs.some(q => q.from === me && q.to === x.uid && q.status === 'pending') ? '<span class="ptag">⏳ Menunggu</span>' : '<button class="btn small" data-sr510="' + esc(x.uid) + '">➕ Tambah teman</button>');
    $$('[data-sr510]').forEach(b => b.onclick = async () => { const t = res.list.find(x => x.uid === b.dataset.sr510); b.disabled = true; b.textContent = '⏳';
      try { await X.sendReq(t.uid, { fromName: (S.playerName || 'Apoteker').slice(0, 24), fromApotek: (S.apotekName || 'Apotek').slice(0, 24), fromCode: S.gift.code || '' }); SOC.at = 0; await pollSocial(true); openFriends('📨 Permintaan pertemanan terkirim ke ' + (t.apotekName || 'pemain') + '.'); }
      catch (e) { b.textContent = '⚠️ ' + (e && (e.code || e.message)); SFX.err(); } }); };
  $('#fs510').onclick = go; $('#fq510').onkeydown = e => { if (e.key === 'Enter') go(); };
  return r;
};
// kirim hadiah (versi v5.10)
openGiftSend = function (pre = {}) {
  const G = D.gift; giftDayReset(); const blk = giftBlock510('');
  modal('<h2>🎁 Kirim Hadiah</h2><div class="card small">Kirim 💎 atau kas ke pemain lain. 💎 <b>tanpa batas maksimal</b> — cukup sesuai saldomu (biaya layanan ' + Math.round(G.fee * 100) + '% ditanggung pengirim). Kas: ' + rpShort(G.minCash) + '–' + rpShort(G.maxCash) + ' per kirim, maks ' + G.maxPerDay + '×/hari. Syarat: Lv ' + G.minLevel + '+, email terverifikasi, akun ≥ ' + G.minAgeDays + ' hari.</div>'
    + (blk ? '<div class="demo">🔒 ' + esc(blk) + '</div>' : '')
    + '<div class="card"><div class="row"><input id="gq" maxlength="60" placeholder="Kode pemain, nama apotek, nama pemain, atau email" value="' + esc(pre.q || '') + '" style="flex:1"><button class="btn small" id="gfind">🔎 Cari</button></div><div id="gres" class="muted" style="margin-top:6px"></div></div>'
    + '<div class="card"><div class="row"><label><input type="radio" name="gt" value="diamond" checked> 💎 Permata</label><label><input type="radio" name="gt" value="cash"> 💰 Kas</label><input id="gamt" type="number" min="1" style="width:150px" placeholder="Jumlah"><button class="btn sec small" id="gmax">Maks</button><span id="gsum" class="muted"></span></div>'
    + '<input id="gmsg" maxlength="' + G.msgMax + '" placeholder="Pesan singkat (opsional, maks ' + G.msgMax + ' huruf)" style="width:100%;margin-top:6px"></div>'
    + '<div class="row end"><span id="gerr" class="muted"></span><button class="btn sec" id="back">← Profil</button><button class="btn gold" id="gsend" disabled>🎁 Kirim</button></div>');
  let target = null; const typeOf = () => ($$('[name=gt]').find(r => r.checked) || {}).value || 'diamond';
  const calc = () => { const t = typeOf(), a = Math.floor(+$('#gamt').value || 0), fee = t === 'diamond' ? diaFee510(a) : Math.round(a * G.fee);
    $('#gsum').textContent = a > 0 ? 'Kamu bayar ' + (t === 'diamond' ? (a + fee).toLocaleString('id-ID') + ' 💎' : rp(a + fee)) + ' (biaya ' + (t === 'diamond' ? fee + ' 💎' : rp(fee)) + ') · teman terima ' + (t === 'diamond' ? a.toLocaleString('id-ID') + ' 💎' : rp(a)) : (t === 'diamond' ? 'Saldo ' + S.diamonds.toLocaleString('id-ID') + ' 💎 · bisa kirim s/d ' + diaMaxSend510().toLocaleString('id-ID') + ' 💎' : rpShort(G.minCash) + '–' + rpShort(G.maxCash));
    $('#gsend').disabled = !!giftBlock510(t) || !target || a <= 0 || GS510.busy; return { t, a, fee }; };
  $$('[name=gt]').forEach(r => r.onchange = calc); $('#gamt').oninput = calc; calc();
  $('#gmax').onclick = () => { $('#gamt').value = typeOf() === 'diamond' ? diaMaxSend510() : Math.min(G.maxCash, Math.floor(S.cash / (1 + G.fee))); calc(); };
  $('#back').onclick = openProfilHub;
  const find = async () => { $('#gres').textContent = '⏳ Mencari…'; target = null; calc(); const res = await search510($('#gq').value); if (!$('#gres')) return;
    $('#gres').innerHTML = searchHtml510(res, (x, i) => '<label class="btn small sec"><input type="radio" name="gto" value="' + i + '"> Pilih</label>');
    if (res.list.length) { target = res.list[0]; const r0 = $('[name=gto]'); if (r0) r0.checked = true; $$('[name=gto]').forEach(r => r.onchange = () => { target = res.list[+r.value]; calc(); }); } calc(); };
  $('#gfind').onclick = find; $('#gq').onkeydown = e => { if (e.key === 'Enter') find(); }; if (pre.q) find();
  $('#gsend').onclick = async () => {
    const { t, a, fee } = calc(), err = m => { $('#gerr').textContent = '⚠️ ' + m; SFX.err(); };
    const b2 = giftBlock510(t); if (b2) return err(b2); if (!target || target.uid === session.uid) return err('Pilih penerima lain.');
    const msg = $('#gmsg').value.replace(/\s+/g, ' ').trim().slice(0, G.msgMax);
    $('#gsend').disabled = true; $('#gerr').textContent = '⏳ Mengirim…';
    try {
      if (t === 'diamond') { if (a < G.minDia) return err('Minimal ' + G.minDia + ' 💎.'); if (S.diamonds < a + fee) return err('💎 tidak cukup (butuh ' + (a + fee) + ').'); await giftSendDia510(target, a, msg); }
      else { if (a < G.minCash || a > G.maxCash) return err('Jumlah ' + rpShort(G.minCash) + '–' + rpShort(G.maxCash) + '.'); if (S.gift.cash + a > G.maxCashDay) return err('Sisa batas kas hari ini ' + rp(G.maxCashDay - S.gift.cash) + '.'); if (S.cash < a + fee) return err('Kas tidak cukup.');
        S.cash -= a + fee; S.gift.n++; S.gift.cash += a; save();
        try { const id = await BK.gift.send({ from: session.uid, to: target.uid, type: 'cash', amount: a, msg, fromName: (S.playerName || 'Apoteker').slice(0, 24), fromApotek: (S.apotekName || 'Apotek').slice(0, 24), fromCode: S.gift.code || '' }); S.gift.log.unshift({ id, to: target.apotekName, t, a, d: wibDate() }); S.gift.log = S.gift.log.slice(0, 10); save(); cloudSave(true); }
        catch (e) { S.cash += a + fee; S.gift.n--; S.gift.cash -= a; save(); throw e; } }
      SFX.level();
      modal('<h2>🎁 Hadiah terkirim!</h2><div class="card center"><div style="font-size:54px">' + (t === 'diamond' ? '💎' : '💰') + '</div><b>' + (t === 'diamond' ? a.toLocaleString('id-ID') + ' 💎' : rp(a)) + '</b> untuk <b>' + esc(target.apotekName || '') + '</b>' + (msg ? '<br>“' + esc(msg) + '”' : '') + '<br><span class="muted">Biaya layanan ' + (t === 'diamond' ? fee + ' 💎' : rp(fee)) + '. Penerima mengklaim dari Kotak Hadiah.</span></div><div class="row end"><button class="btn" id="x">OK</button></div>'); bindClose();
    } catch (e) { err('Gagal mengirim (saldo dikembalikan bila belum terkirim): ' + (e && (e.message || e.code))); if ($('#gsend')) $('#gsend').disabled = false; }
  };
};
// kotak hadiah tanpa batas terima harian
async function claim510(g) { const d = await BK.gift.claim(g.id), amt = Math.max(0, Math.floor(+d.amount || 0));
  if (d.type === 'diamond') diaAdd510(amt, 'gift-claim ' + g.id); else if (d.type === 'cash') S.cash += Math.min(amt, D.gift.maxCash); return { type: d.type, amt, from: d.fromApotek }; }
openGiftInbox = async function () {
  if (!giftOnline()) { modal('<h2>📬 Kotak Hadiah</h2><div class="demo">Butuh akun online (Menu → Daftar / Masuk).</div><div class="row end">' + closeBtn() + '</div>'); return bindClose(); }
  modal('<h2>📬 Kotak Hadiah</h2><div class="muted">⏳ Memuat…</div>'); const list = await refreshInbox();
  const totD = list.filter(g => g.type === 'diamond').reduce((a, g) => a + (+g.amount || 0), 0);
  modal('<h2>📬 Kotak Hadiah <span class="muted" style="font-size:14px">· kodemu <b>' + esc(S.gift.code || '…') + '</b></span></h2>'
    + (list.length > 1 ? '<div class="row between card small"><span>' + list.length + ' hadiah' + (totD ? ' · total <b>' + totD.toLocaleString('id-ID') + ' 💎</b>' : '') + '</span><button class="btn gold small" id="gall">🎁 Klaim semua</button></div>' : '')
    + (list.length ? '<div class="grid">' + list.map((g, i) => '<div class="card row"><span style="font-size:34px">' + (g.type === 'diamond' ? '💎' : '💰') + '</span><div style="flex:1"><b>' + (g.type === 'diamond' ? (+g.amount).toLocaleString('id-ID') + ' 💎' : rp(g.amount)) + '</b> dari 🏪 <b>' + esc(g.fromApotek || '?') + '</b> (' + esc(g.fromName || '') + (g.fromCode ? ' · ' + esc(g.fromCode) : '') + ')<br><span class="muted">' + (g.msg ? '“' + esc(g.msg) + '”' : 'tanpa pesan') + (g.createdAt ? ' · ' + new Date(g.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' : '') + '</span></div><button class="btn gold small" data-claim="' + i + '">🎁 Klaim</button></div>').join('') + '</div>' : '<div class="card center muted">Belum ada hadiah. Bagikan kode pemainmu ke teman!</div>')
    + '<div class="row end"><button class="btn sec" id="back">← Profil</button>' + closeBtn() + '</div>');
  $('#back').onclick = openProfilHub; bindClose();
  const done = (sum, n) => { save(); cloudSave(true); SFX.level(); float(640, 300, '🎁 +' + (sum.d ? sum.d.toLocaleString('id-ID') + ' 💎 ' : '') + (sum.c ? rp(sum.c) : '') + ' (' + n + ' hadiah)', '#7b1fa2'); openGiftInbox(); };
  $$('[data-claim]').forEach(b => b.onclick = async () => { b.disabled = true; b.textContent = '⏳'; try { const r = await claim510(list[+b.dataset.claim]); done({ d: r.type === 'diamond' ? r.amt : 0, c: r.type === 'cash' ? r.amt : 0 }, 1); } catch (e) { b.textContent = '⚠️'; console.warn('klaim', e && (e.code || e.message)); setTimeout(openGiftInbox, 900); } });
  if ($('#gall')) $('#gall').onclick = async () => { $('#gall').disabled = true; $('#gall').textContent = '⏳'; const sum = { d: 0, c: 0 }; let n = 0; for (const g of list) { try { const r = await claim510(g); n++; if (r.type === 'diamond') sum.d += r.amt; else sum.c += r.amt; } catch (e) {} } done(sum, n); };
};
// ---------- 4. HADIAH DEV 1.000.000 💎 (sekali) ----------
const DEV510 = 'dekasaputra1197@gmail.com';
function devGrant510() {
  if (!S || !session || session.kind !== 'user' || !BK || !BK.currentUser) return false; const u = BK.currentUser(); if (!u) return false;
  if (String(u.email || '').trim().toLowerCase() !== DEV510) return false;
  const lk = 'asm_dg510_' + u.uid; let mark = ''; try { mark = localStorage.getItem(lk) || ''; } catch (e) {}
  if (S.devGrant1M || mark) { if (!S.devGrant1M) { S.devGrant1M = true; save(); } return false; }
  diaAdd510(1000000, 'dev-grant'); S.devGrant1M = true; S.devGrant510At = Date.now(); try { localStorage.setItem(lk, String(Date.now())); } catch (e) {} save(); cloudSave(true); SFX.level();
  if ($('#modal').classList.contains('hidden')) { modal('<h2>🛠️ Akun DEV</h2><div class="card center"><div style="font-size:54px">💎</div><b>+1.000.000 permata</b> ditambahkan (sekali saja).</div><div class="row end"><button class="btn gold" id="x">Mantap!</button></div>'); bindClose(); return true; }
  toast56('🛠️ Akun DEV: +1.000.000 💎 ditambahkan (sekali saja).', 6000); float(640, 260, '💎 +1.000.000 (DEV)', '#7b1fa2'); return false;
}
devCheck = function () { return devGrant510(); };
// ---------- jalankan saat mulai & berkala ----------
const beginOld510 = begin;
begin = function (st) { const r = beginOld510(st); REG510.ok = false; REG510.pub = false; setTimeout(() => { if (session && session.kind === 'user') { devGrant510(); registerCode510(true); giftRecover510(); } }, 200); return r; };
setInterval(() => { try { if (!S || !session || session.kind !== 'user') return; const sig = (BK.currentUser() || {}).uid + '|' + (S.apotekName || 'Apotek').slice(0, 24) + '|' + (S.playerName || 'Apoteker').slice(0, 24);
  if ((!REG510.ok || REG510.sig !== sig) && Date.now() - REG510.at > Math.min(60000, 4000 * 2 ** Math.min(REG510.fails, 4))) registerCode510(true);
  if (S.gift && S.gift.pend510) giftRecover510(); } catch (e) {} }, 1500);
window.__v510 = { openGiftSend: p => openGiftSend(p), openGiftInbox: () => openGiftInbox(), openFriends: m => openFriends(m), diaAdd510, diaHook510, diaMaxSend510, giftSendDia510, giftRecover510, registerCode510, search510, emailHash510, REG510, GS510, devGrant510, deco510, WALK510, shelfRect: i => shelfRect(i) };

// ===================== v5.11 💎 SERVER-AUTHORITATIVE (Worker asm-pay + D1) =====================
// Saldo 💎 akun online = saldo di server. Klien: optimistic UI (saldo server + antrean op yg belum terkirim),
// setiap perubahan 💎 → op {id unik, delta, alasan} disimpan di localStorage lalu dikirim ke /dia/sync (idempoten).
// Offline: op diantre & dikirim ulang saat online (server menolak belanja bila saldo server kurang → saldo disesuaikan).
// Kirim/klaim hadiah 💎 lewat Worker (bukan Firestore). Hadiah DEV & top-up DOKU dikredit di server.
const DS511 = { q: [], uid: '', bal: null, ready: false, busy: false, applying: false, err: '', lastOk: 0, t: 0, gifts: 0, imported: null, devHint: false, tries: 0 };
const ds511On = () => !!(window.Payment && window.Payment.configured && window.Payment.api && session && session.kind === 'user' && BK && BK.currentUser && BK.currentUser());
const ds511Key = uid => 'asm_dq511_' + uid;
function ds511Load(uid) { if (DS511.uid === uid) return; DS511.uid = uid; DS511.ready = false; DS511.bal = null; DS511.gifts = 0; try { DS511.q = (JSON.parse(localStorage.getItem(ds511Key(uid)) || '[]') || []).filter(o => o && o.id && o.d); } catch (e) { DS511.q = []; } }
function ds511Save() { try { if (DS511.uid) localStorage.setItem(ds511Key(DS511.uid), JSON.stringify(DS511.q.slice(-300))); } catch (e) {} }
const ds511Pend = () => DS511.q.reduce((a, o) => a + (o.d | 0), 0);
const ds511Id = () => 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
function ds511Kick(ms) { clearTimeout(DS511.t); DS511.t = setTimeout(() => { ds511Flush(); }, ms || 0); }
function ds511Push(delta, reason) { ds511Load(session.uid); DS511.q.push({ id: ds511Id(), d: delta, r: String(reason || 'game').replace(/[^\w:.\- ]/g, '').slice(0, 40) || 'game', t: Date.now() }); ds511Save(); ds511Kick(300); }
function ds511Apply() { if (!S || DS511.bal == null) return; DS511.applying = true; try { S.diamonds = Math.max(0, DS511.bal + ds511Pend()); } finally { DS511.applying = false; } try { hudCache = ''; } catch (e) {} }
function ds511Server(b) { if (b === undefined || b === null || !Number.isFinite(+b)) return; DS511.bal = Math.max(0, Math.floor(+b)); DS511.lastOk = Date.now(); ds511Apply(); }
// setter S.diamonds: semua perubahan dari kode game → antrean server
diaHook510 = function (st) {
  if (!st || typeof st !== 'object') return st; const d0 = Object.getOwnPropertyDescriptor(st, 'diamonds'); if (d0 && d0.get && st._dh511) return st;
  let v = Math.max(0, Math.floor(+st.diamonds || 0)); if (d0 && d0.get) delete st.diamonds;
  Object.defineProperty(st, '_dh511', { value: true, enumerable: false, configurable: true });
  Object.defineProperty(st, 'diamonds', { enumerable: true, configurable: true, get: () => v, set: n => { n = Math.floor(+n || 0); if (n === v) return; const old = v; v = n; const why = DIA510.reason || 'game';
    try { diaCommit510(st, n - old, DS511.applying ? 'server' : why); } catch (e) {}
    if (!DS511.applying && st === S && ds511On()) ds511Push(n - old, why); } });
  return st;
};
async function ds511Flush() {
  if (DS511.busy || !ds511On()) return false; const uid = session.uid; ds511Load(uid);
  DS511.busy = true; const S0 = S;
  try {
    const ops = DS511.q.slice(0, 40), local = Math.max(0, (S ? S.diamonds : 0) - ds511Pend());
    const j = await window.Payment.api('/dia/sync', { method: 'POST', body: { local, ops: ops.map(o => ({ id: o.id, d: o.d, r: o.r })) } }, BK);
    if (!session || session.uid !== uid) return false;
    const res = Array.isArray(j.results) ? j.results : [], fin = new Set(res.filter(x => x && x.final).map(x => x.id));
    DS511.q = DS511.q.filter(o => !fin.has(o.id)); ds511Save();
    DS511.bal = Math.max(0, Math.floor(+j.balance || 0)); DS511.ready = true; DS511.lastOk = Date.now(); DS511.err = ''; DS511.tries = 0;
    DS511.gifts = j.gifts | 0; try { if (giftInboxN < DS511.gifts) giftInboxN = DS511.gifts; } catch (e) {}
    if (S && S === S0) ds511Apply();
    const rej = res.filter(x => x && !x.ok && x.code !== 'already');
    if (rej.some(x => x.code === 'insufficient')) toast56('⚠️ Sebagian belanja 💎 ditolak server (saldo server kurang). Saldo disesuaikan.', 5500);
    else if (rej.some(x => x.code === 'earn-cap') || res.some(x => x && x.partial)) toast56('ℹ️ 💎 hasil main hari ini sudah mencapai batas server.', 4000);
    if (j.imported) { DS511.imported = j.imported; if (j.imported.capped) toast56('☁️ Saldo 💎 dipindah ke server: ' + j.imported.amount.toLocaleString('id-ID') + ' 💎 (batas migrasi ' + j.imported.cap.toLocaleString('id-ID') + ').', 7000); }
    if (j.devGrant) { SFX.level(); if ($('#modal').classList.contains('hidden')) { modal('<h2>🛠️ Akun DEV</h2><div class="card center"><div style="font-size:54px">💎</div><b>+' + (+j.devGrant).toLocaleString('id-ID') + ' permata</b> dari server (sekali saja, email terverifikasi).</div><div class="row end"><button class="btn gold" id="x">Mantap!</button></div>'); bindClose(); } else toast56('🛠️ Akun DEV: +' + (+j.devGrant).toLocaleString('id-ID') + ' 💎 dari server.', 6000); }
    if (DS511.q.length) ds511Kick(400);
    return true;
  } catch (e) {
    DS511.err = (e && e.message) || 'gagal'; DS511.tries++;
    if (DS511.q.length || !DS511.ready) ds511Kick(Math.min(60000, 4000 * DS511.tries));
    return false;
  } finally { DS511.busy = false; }
}
// tampilan status kecil (di modal toko 💎 / profil)
function ds511Status() { if (!ds511On()) return ''; const p = DS511.q.length;
  return '<div class="ds511 small">' + (DS511.ready ? '☁️ Saldo server <b>' + (DS511.bal || 0).toLocaleString('id-ID') + ' 💎</b>' : '⏳ Menyambung ke server 💎…') + (p ? ' · ' + p + ' perubahan menunggu sinkron' + (navigator.onLine ? '' : ' (offline)') : DS511.ready ? ' · tersinkron' : '') + (DS511.err && !DS511.ready ? ' · <span class="muted">' + esc(DS511.err) + '</span>' : '') + '</div>'; }
// ---- hadiah 💎 lewat Worker ----
giftSendDia510 = async function (target, a, msg) {
  if (GS510.busy) throw new Error('Pengiriman sebelumnya masih berjalan.'); if (!(a >= 1)) throw new Error('Jumlah minimal 1 💎.');
  if (!ds511On()) throw new Error('Kirim 💎 butuh akun online & server.'); if (navigator.onLine === false) throw new Error('Sedang offline — kirim 💎 butuh internet.');
  if (!target || !target.uid) throw new Error('Pilih penerima.');
  GS510.busy = true;
  try {
    if (!DS511.ready || DS511.q.length) await ds511Flush(); if (!DS511.ready) throw new Error('Server 💎 belum tersambung, coba lagi.');
    const fee = diaFee510(a); if (S.diamonds < a + fee) throw new Error('💎 tidak cukup (butuh ' + (a + fee) + ').');
    const p = S.gift.pend511, op = p && p.to === target.uid && p.a === a && Date.now() - p.at < 864e5 ? p.op : ds511Id(); // ulang kirim yg terputus = op sama (idempoten)
    S.gift.pend511 = { op, a, to: target.uid, at: Date.now() }; save();
    let j;
    try { j = await window.Payment.api('/gift/send', { method: 'POST', body: { op, toCode: target.code || '', toUid: target.uid, amount: a, msg, level: S.level, fromName: (S.playerName || 'Apoteker').slice(0, 24), fromApotek: (S.apotekName || 'Apotek').slice(0, 24), fromCode: S.gift.code || '' } }, BK); }
    catch (e) { if (e && e.status) { S.gift.pend511 = null; save(); if (e.body && e.body.balance !== undefined) ds511Server(e.body.balance); } throw e; }
    S.gift.pend511 = null; ds511Server(j.balance);
    S.gift.log.unshift({ id: j.id, to: target.apotekName, t: 'diamond', a, d: wibDate() }); S.gift.log = S.gift.log.slice(0, 10); save(); cloudSave(true);
    return { id: j.id, fee: j.fee, parts: 1 };
  } finally { GS510.busy = false; }
};
giftRecover510 = async function () { try { if (S && S.gift && S.gift.pend510) { S.gift.pend510 = null; save(); } } catch (e) {} }; // pengiriman Firestore lama tidak dipakai lagi
const riOld511 = refreshInbox;
refreshInbox = async function () {
  let fs = []; try { fs = (await riOld511()) || []; } catch (e) {}
  fs = fs.filter(g => g.type !== 'diamond'); // hadiah 💎 Firestore lama (sebelum v5.11) tidak bisa diklaim lagi
  let sv = []; if (ds511On()) { try { sv = (await window.Payment.api('/gift/inbox', {}, BK)).gifts || []; } catch (e) { console.warn('inbox 💎', e && e.message); } }
  giftCache = [...sv, ...fs].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); giftInboxN = giftCache.length; DS511.gifts = sv.length; return giftCache;
};
const claimOld511 = claim510;
claim510 = async function (g) {
  if (!g.server) { if (g.type === 'diamond') throw new Error('hadiah lama'); return claimOld511(g); }
  const j = await window.Payment.api('/gift/claim', { method: 'POST', body: { id: g.id } }, BK); ds511Server(j.balance);
  return { type: 'diamond', amt: j.total | 0, from: g.fromApotek };
};
// ---- hadiah DEV: sekarang di server (email_verified wajib) ----
devGrant510 = function () {
  try { const u = BK && BK.currentUser && BK.currentUser(); if (!DS511.devHint && u && String(u.email || '').toLowerCase() === DEV510 && !u.emailVerified) { DS511.devHint = true; toast56('🛠️ Akun DEV: verifikasi email dulu agar hadiah 1.000.000 💎 dikirim server.', 6000); } } catch (e) {}
  return false;
};
devCheck = function () { return devGrant510(); };
const beginOld511 = begin;
begin = function (st) {
  const r = beginOld511(st);
  try { if (S && !S._dh511) diaHook510(S); } catch (e) {}
  setTimeout(() => { if (ds511On()) { ds511Load(session.uid); ds511Flush(); } }, 300);
  return r;
};
setInterval(() => { if (ds511On() && document.visibilityState === 'visible' && (DS511.q.length || Date.now() - DS511.lastOk > 45000)) ds511Flush(); }, 15000);
window.addEventListener('online', () => ds511Kick(500));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ds511On()) ds511Kick(300); });
const tpOld511 = tuPaketHtml58, trOld511 = tuRiwayatHtml58;
tuPaketHtml58 = function (...a) { return ds511Status() + tpOld511.apply(this, a); };
tuRiwayatHtml58 = function (...a) { return ds511Status() + trOld511.apply(this, a); };
window.__ds511 = { DS511, flush: () => ds511Flush(), status: ds511Status, giftSend: (t, a, m) => giftSendDia510(t, a, m), claim: g => claim510(g), inbox: () => refreshInbox(), search: q => search510(q), diaAdd: (n, r) => diaAdd510(n, r), tuLoad: () => tuLoad58(), pend: () => ds511Pend() };

// ===================== v5.12: PROMO — bonus top-up pertama, Paket Pemula, paket event, streak login harian =====================
// Semua bonus/hadiah dihitung & diberikan SERVER (Worker asm-pay + D1). Klien hanya menampilkan & menerapkan item yang dicatat server.
const PR512 = { st: null, at: 0, off: 0, loading: false, err: '', claiming: false, tick: 0, shownDay: '', applied: {} };
const pr512On = () => ds511On();
const rp512 = n => 'Rp' + Math.round(+n || 0).toLocaleString('id-ID');
const pr512Now = () => Date.now() + PR512.off;
const ITEM512 = { x2h: 'Booster ×2 XP & Kas (1 jam)', shield: 'Asuransi Reputasi', supplier: 'Diskon Supplier 20% (1 hari)', autokasir: 'Auto-Kasir 1 hari' };
function itemsTxt512(it) { return Object.entries(it || {}).filter(([, n]) => n > 0).map(([k, n]) => (n > 1 ? n + '× ' : '') + (ITEM512[k] || k)).join(' + '); }
function cdTxt512(ms) { ms = Math.max(0, ms); const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 3600e3), m = Math.floor(ms % 3600e3 / 60e3), s = Math.floor(ms % 60e3 / 1000); const p = n => String(n).padStart(2, '0'); return (d ? d + ' hari ' : '') + p(h) + ':' + p(m) + ':' + p(s); }
const fmtT512 = ms => new Date(ms).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) + ' WIB';
function pr512ApplyItems(list) {
  if (!S || !Array.isArray(list)) return [];
  S.promo512 = S.promo512 && typeof S.promo512 === 'object' ? S.promo512 : { applied: [] };
  const done = [];
  for (const g of list) {
    if (!g || !g.id) continue; done.push(g.id);
    if (S.promo512.applied.includes(g.id)) continue; // sudah diterapkan di progres ini
    const it = g.items || {};
    if (it.x2h) S.boost.x2Until = Math.max(Date.now(), S.boost.x2Until || 0) + it.x2h * 3600e3;
    if (it.shield) S.boost.shield = Math.min(3, (S.boost.shield || 0) + it.shield);
    if (it.supplier) S.boost.supDay = S.day;
    if (it.autokasir) S.boost.autoDay = S.day;
    S.promo512.applied = [...S.promo512.applied, g.id].slice(-100);
    try { toast56('🎁 Item paket masuk: ' + esc(itemsTxt512(it)), 6000); } catch (e) {}
  }
  if (done.length) { save(); hudCache = ''; }
  return done;
}
async function pr512Load(force) {
  if (!pr512On() || PR512.loading) return PR512.st;
  if (!force && PR512.st && Date.now() - PR512.at < 20000) return PR512.st;
  PR512.loading = true;
  try {
    const j = await window.Payment.api('/promo/status', {}, BK);
    if (j && j.now) { PR512.off = j.now - Date.now(); PR512.st = j; PR512.at = Date.now(); PR512.err = '';
      if (j.balance !== undefined && DS511.ready) ds511Server(j.balance);
      const ids = pr512ApplyItems(j.items);
      if (ids.length) { try { await window.Payment.api('/promo/items/ack', { method: 'POST', body: { ids } }, BK); if (PR512.st) PR512.st.items = []; } catch (e) {} }
    }
  } catch (e) { PR512.err = (e && e.message) || 'gagal memuat promo'; }
  PR512.loading = false; pr512Badge(); return PR512.st;
}
function pr512Badge() { try { const b = document.querySelector('[data-d59="topup"] .bd59'); if (!b) return; const s = PR512.st; const hot = !!(s && ((s.firstBonus && s.firstBonus.eligible) || (s.starter && !s.starter.owned) || (s.events && s.events.length))); b.textContent = hot ? 'PROMO' : ''; b.classList.toggle('pr512bd', hot); } catch (e) {} }
async function pr512Daily() {
  if (!pr512On() || PR512.claiming) return;
  PR512.claiming = true;
  try { if (DS511.q.length || !DS511.ready) await ds511Flush();
    const j = await window.Payment.api('/promo/daily', { method: 'POST', body: {} }, BK);
    if (j && j.balance !== undefined) ds511Server(j.balance);
    if (j && j.granted > 0) { try { SFX.level(); float(640, 280, '📅 Streak hari ke-' + j.streak + ': +' + j.granted + ' 💎', '#7b1fa2'); } catch (e) {} }
    await pr512Load(true);
  } catch (e) { try { toast56('⚠️ ' + esc(e.message || 'Gagal klaim'), 4000); } catch (x) {} }
  PR512.claiming = false;
  if (!$('#modal').classList.contains('hidden') && $('#mbox [data-dt]')) openDiamond(TU58.tab === 'promo' ? 'promo' : TU58.tab || 'paket');
}
function pr512Buy(id, btn) { return tuBuy58(id, btn); }
function dailyHtml512(d) {
  if (!d) return '';
  const cells = d.rewards.map((r, i) => { const n = i + 1, cur = d.claimedToday ? d.streak : d.streak; const pos = ((Math.max(1, d.claimedToday ? d.streak : d.streak + 1) - 1) % 7) + 1;
    const past = d.claimedToday ? n <= pos : n < pos; const isNext = !d.claimedToday && n === pos;
    return '<div class="pr512-day' + (past ? ' past' : '') + (isNext ? ' next' : '') + '"><small>Hari ' + n + '</small><b>+' + r + ' 💎</b>' + (past ? '<i>✓</i>' : '') + '</div>'; }).join('');
  return '<div class="card pr512-daily"><div class="row between"><b>📅 Streak Login Harian</b><span class="muted" style="font-size:12px">Dicatat server · streak saat ini: <b>' + d.streak + '</b> hari</span></div>'
    + '<div class="pr512-days">' + cells + '</div>'
    + (d.claimedToday ? '<div class="muted" style="font-size:13px">✅ Hadiah hari ini sudah diambil. Besok lanjut untuk +' + d.nextReward + ' 💎. Lewat sehari = streak mulai lagi dari hari 1.</div>'
      : '<div class="row"><button class="btn gold" id="pr512daily">🎁 Ambil +' + d.nextReward + ' 💎 (hari ke-' + d.nextDay + ')</button><span class="muted" style="font-size:12px">Hadiah kecil gratis, sekali per hari (WIB).</span></div>') + '</div>';
}
function packCard512(p, opt) {
  const live = tuOn58(), user = tuUser58(), dis = opt.disabled;
  const items = itemsTxt512(p.items);
  const btn = dis ? '<button class="btn sec" disabled>' + esc(opt.disabledText || 'Tidak tersedia') + '</button>'
    : (live && user ? '<button class="btn gold" data-pr512buy="' + p.id + '">' + rp512(p.idr) + '</button>' : '<button class="btn sec" disabled>' + (live ? rp512(p.idr) : 'Segera hadir') + '</button>');
  return '<div class="card row pr512-pk"><span class="pr512-tag">' + esc(opt.tag) + '</span><span style="font-size:38px">' + (opt.icon || '💎') + '</span><div style="flex:1"><b>' + esc(p.name) + '</b><br><b style="font-size:20px">' + p.diamonds + ' 💎</b>'
    + (items ? ' <span class="ptag ok">+ ' + esc(items) + '</span>' : '') + '<br><span class="muted" style="font-size:12px">' + esc(opt.note || '') + '</span></div>' + btn + '</div>';
}
function promoHtml512() {
  if (!tuOn58()) return '<div class="demo">🔒 Promo belum aktif.</div>';
  if (!tuUser58()) return '<div class="demo">🔐 Masuk dengan akun email untuk melihat promo, bonus top-up pertama, dan hadiah login harian.</div>' + '';
  const s = PR512.st;
  if (!s) { if (!PR512.loading) setTimeout(async () => { await pr512Load(true); if (TU58.tab === 'promo' && $('#mbox [data-pr512]')) openDiamond('promo'); }, 0); return ds511Status() + (PR512.err ? '<div class="demo">⚠️ ' + esc(PR512.err) + '</div>' : '<div class="muted center">⏳ Memuat promo…</div>'); }
  let h = ds511Status() + '<div data-pr512x="1"></div>';
  // bonus top-up pertama
  if (s.firstBonus && s.firstBonus.eligible) h += '<div class="card pr512-first"><div class="row"><span style="font-size:40px">🎉</span><div style="flex:1"><b>Bonus Top Up Pertama: 💎 DOBEL!</b><br><span class="muted" style="font-size:13px">Top up pertamamu di paket 💎 biasa (Rp10.000–Rp100.000) dapat bonus 💎 sama besar, sekali per akun. Contoh: Rp25.000 = 110 💎 + bonus 110 💎 = <b>220 💎</b>. Bonus dikirim otomatis oleh server setelah pembayaran terverifikasi.</span></div><button class="btn gold small" data-dt="paket">Lihat paket</button></div></div>';
  else if (s.firstBonus && s.firstBonus.used) h += '<div class="muted" style="font-size:12px">✅ Bonus top-up pertama sudah dipakai.</div>';
  // paket pemula
  if (s.starter) h += '<h3 class="pr512-h">🌱 Paket Pemula <span class="muted" style="font-size:12px">(sekali per akun)</span></h3>' + packCard512(s.starter, { tag: 'SEKALI BELI', icon: '🌱', disabled: s.starter.owned, disabledText: 'Sudah dibeli', note: rp512(s.starter.idr) + ' · lebih hemat dari membeli 💎 dan item secara terpisah' });
  // event
  for (const e of s.events || []) {
    h += '<div class="card pr512-ev"><div class="row between"><b>⏳ ' + esc(e.name) + '</b><span class="pr512-cd" data-cd512="' + e.end + '">berakhir dalam ' + cdTxt512(e.end - pr512Now()) + '</span></div><div class="muted" style="font-size:12px">Berlaku ' + fmtT512(e.start) + ' – ' + fmtT512(e.end) + '</div></div>';
    h += '<div class="grid">' + e.packs.map(p => { const base = { 25000: 110, 50000: 230, 10000: 40, 100000: 500 }[p.idr];
      return packCard512(p, { tag: 'EVENT', icon: '🎁', disabled: p.soldOut, disabledText: 'Batas tercapai', note: rp512(p.idr) + (base ? ' · paket biasa ' + base + ' 💎' : '') + (p.limit ? ' · maks ' + p.limit + '× per akun' + (p.bought ? ' (sudah ' + p.bought + '×)' : '') : '') }); }).join('') + '</div>';
  }
  if (!(s.events || []).length && s.upcoming) h += '<div class="card small">📅 Event berikutnya: <b>' + esc(s.upcoming.name) + '</b> mulai ' + fmtT512(s.upcoming.start) + ' (<span data-cd512="' + s.upcoming.start + '">' + cdTxt512(s.upcoming.start - pr512Now()) + '</span> lagi).</div>';
  if (!(s.events || []).length && !s.upcoming) h += '<div class="muted" style="font-size:13px">Belum ada event berbatas waktu saat ini.</div>';
  h += dailyHtml512(s.daily);
  h += '<div class="muted" style="font-size:12px;margin-top:6px">Harga sudah termasuk biaya. Semua bonus dihitung & dikirim oleh server. Permata adalah item dalam game dan tidak bisa diuangkan.</div>';
  return h;
}
function pr512Bind() {
  $$('[data-pr512buy]').forEach(b => b.onclick = () => pr512Buy(b.dataset.pr512buy, b));
  if ($('#pr512daily')) $('#pr512daily').onclick = () => pr512Daily();
}
// tab Promo di Toko Permata
const odOld512 = openDiamond;
openDiamond = function (tab = 'paket') {
  if (tab !== 'promo') { const r = odOld512(tab); pr512DecorTabs(tab); if (tab === 'paket' && pr512On()) pr512Load().then(() => { if (TU58.tab === 'paket') pr512PutBanner(); }); return r; }
  TU58.tab = 'promo';
  const tabs = '<div class="tabs">' + [['promo', '🔥 Promo'], ['paket', '💎 Top Up'], ['riwayat', '🧾 Riwayat'], ['prime', '👑 Prime'], ['premium', '⚡ Fitur Khusus'], ['interior', '🛋️ Interior'], ['lux', '🏎️ Aset Mewah'], ['gaya', '🖼️ Bingkai & Logo']].map(([k, l]) => '<button class="btn small ' + (tab === k ? '' : 'sec') + (k === 'promo' ? ' pr512-tab' : '') + '" data-dt="' + k + '">' + l + '</button>').join('') + '<span class="pill dark">💎 ' + S.diamonds.toLocaleString('id-ID') + '</span></div>';
  modal('<h2>💎 Toko Permata</h2>' + tabs + '<div data-pr512="1">' + promoHtml512() + '</div><div class="row end">' + closeBtn() + '</div>', true);
  $$('[data-dt]').forEach(b => b.onclick = () => openDiamond(b.dataset.dt));
  pr512Bind(); bindClose();
  if (pr512On()) pr512Load(true).then(() => { if (TU58.tab === 'promo' && $('#mbox [data-pr512]') && !$('#modal').classList.contains('hidden')) { $('#mbox [data-pr512]').innerHTML = promoHtml512(); pr512Bind(); } });
};
function pr512DecorTabs(tab) {
  try { const tabs = $('#mbox .tabs'); if (!tabs || tabs.querySelector('[data-dt="promo"]')) return; const first = tabs.querySelector('[data-dt]'); if (!first) return;
    const b = document.createElement('button'); b.className = 'btn small sec pr512-tab'; b.dataset.dt = 'promo'; b.textContent = '🔥 Promo'; first.parentNode.insertBefore(b, first); b.onclick = () => openDiamond('promo'); } catch (e) {}
}
function pr512PutBanner() { try { const box = $('#mbox [data-tu58]'); if (!box || TU58.tab !== 'paket') return; const old = box.querySelector('[data-pr512ban]'); const tmp = document.createElement('div'); tmp.innerHTML = pr512Banner(); const el = tmp.firstElementChild; if (old) old.replaceWith(el); else box.insertBefore(el, box.firstChild);
    const b = el.querySelector('[data-dt="promo"]'); if (b) b.onclick = () => openDiamond('promo'); } catch (e) {} }
function pr512Banner() {
  const s = PR512.st; if (!s || !tuUser58()) return '<span data-pr512ban="1" hidden></span>';
  const bits = [];
  if (s.firstBonus && s.firstBonus.eligible) bits.push('🎉 <b>Top up pertama 💎 DOBEL</b>');
  if (s.starter && !s.starter.owned) bits.push('🌱 Paket Pemula ' + rp512(s.starter.idr));
  if ((s.events || []).length) bits.push('⏳ ' + esc(s.events[0].name) + ' · sisa <span data-cd512="' + s.events[0].end + '">' + cdTxt512(s.events[0].end - pr512Now()) + '</span>');
  if (s.daily && !s.daily.claimedToday) bits.push('📅 Hadiah harian +' + s.daily.nextReward + ' 💎');
  if (!bits.length) return '<span data-pr512ban="1" hidden></span>';
  return '<div class="card small pr512-ban" data-pr512ban="1"><span>' + bits.join(' · ') + '</span> <button class="btn small" data-dt="promo">🔥 Lihat Promo</button></div>';
}
// paket promo juga bisa dibeli lewat alur beli yang sama (tuBuy58 mencari paket di D.diamondPackages)
const tbOld512 = tuBuy58;
tuBuy58 = async function (id, btn) {
  if (D.diamondPackages.some(p => p.id === id)) return tbOld512(id, btn);
  const s = PR512.st, all = s ? [s.starter, ...(s.events || []).flatMap(e => e.packs)].filter(Boolean) : [];
  const p = all.find(x => x.id === id); if (!p) return;
  D.diamondPackages.push({ id: p.id, diamonds: p.diamonds, idr: p.idr, price: rp512(p.idr), label: p.name, promo512: true });
  try { return await tbOld512(id, btn); } finally { D.diamondPackages = D.diamondPackages.filter(x => !x.promo512); setTimeout(() => pr512Load(true), 1500); }
};
// label riwayat untuk paket promo
const trOld512 = tuRiwayatHtml58;
tuRiwayatHtml58 = function (...a) { let h = trOld512.apply(this, a); try { for (const o of TU58.orders || []) if (!D.diamondPackages.some(p => p.id === o.packageId)) { const nm = o.packageId === 'starter' ? 'Paket Pemula' : 'Paket Event'; h = h.split('<b>' + o.packageId + ' · ').join('<b>' + nm + ' · '); } } catch (e) {} return h; };
// hitung mundur (waktu server)
setInterval(() => { const els = document.querySelectorAll('[data-cd512]'); if (!els.length) return; const n = pr512Now(); let ended = false;
  els.forEach(el => { const end = +el.dataset.cd512, left = end - n; el.textContent = (el.classList.contains('pr512-cd') ? 'berakhir dalam ' : '') + cdTxt512(left); if (left <= 0) ended = true; });
  if (ended && pr512On() && Date.now() - PR512.at > 5000) pr512Load(true).then(() => { if (TU58.tab === 'promo' && $('#mbox [data-pr512]')) { $('#mbox [data-pr512]').innerHTML = promoHtml512(); pr512Bind(); } }); }, 1000);
// setelah masuk game: muat status promo (item paket yang belum diterapkan ikut masuk)
const beginOld512 = begin;
begin = function (st) { const r = beginOld512(st); setTimeout(() => { if (pr512On()) pr512Load(true); }, 2500); return r; };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && pr512On()) pr512Load(); });
window.__pr512 = { PR512, load: pr512Load, daily: pr512Daily, promoHtml: promoHtml512, apply: pr512ApplyItems };

// ===================== v5.13: tombol Instal di pojok, Event Toko Seru, pelacak misi, 7 rak baru + 56 produk, onboarding lebih ringan =====================
// ---------- 1. TOMBOL INSTAL DI POJOK (selalu tampil selama belum diinstal; hilang saat dibuka sebagai aplikasi) ----------
const inApp513 = () => /TikTok|musical_ly|Bytedance|Instagram|FBAN|FBAV|FB_IAB|Line\/|Twitter|Snapchat/i.test(navigator.userAgent || '');
const gameUrl513 = () => location.origin + location.pathname.replace(/index\.html$/, '');
function instBtn513() {
  const ui = $('#ui59'); if (!ui) return;
  let b = $('#inst513');
  if (!b) {
    b = document.createElement('button'); b.id = 'inst513'; b.className = 'p59'; b.setAttribute('aria-label', 'Instal aplikasi ke HP');
    b.innerHTML = '<span class="i513">📲</span><span class="t513">Instal</span>';
    b.onclick = () => { SFX.click(); audio(); if (deferredInstall && !inApp513()) doInstall(); else installPrompt(true); };
  }
  const show = canInstallUi(); b.classList.toggle('hidden', !show);
  const sy = ui.querySelector('.hsy59');
  if (V59.mode === 'wide' || !sy) { if (b.parentNode !== ui) ui.appendChild(b); } else if (b.parentNode !== sy || sy.firstChild !== b) sy.insertBefore(b, sy.firstChild);
}
installUi = function () { const f = $('#instfab57'); if (f) f.remove(); instBtn513(); };
window.addEventListener('beforeinstallprompt', () => setTimeout(instBtn513, 0));
window.addEventListener('appinstalled', () => setTimeout(instBtn513, 0));
installPrompt = function (force, next) {
  if (!canInstallUi()) { if (force) { modal('<h2>📲 Aplikasi sudah terpasang</h2><p>Kamu sedang memainkan Apotek Sehat Mart sebagai aplikasi. 👍</p><div class="row end"><button class="btn" id="x">OK</button></div>'); bindClose(); return true; } return false; }
  const ios = isIOS(), native = !!deferredInstall, app = inApp513();
  let how;
  if (app) how = '<div class="card warn513"><b>🔗 Kamu membuka game dari dalam aplikasi lain</b> (mis. TikTok / Instagram). Dari situ game <b>tidak bisa diinstal</b>.<ol><li>Ketuk <b>⋯</b> atau <b>⋮</b> di pojok kanan atas.</li><li>Pilih <b>Buka di browser</b> / <b>Open in Chrome</b>' + (ios ? ' / <b>Safari</b>' : '') + '.</li><li>Di browser, ketuk tombol <b>📲 Instal</b> di pojok kanan atas game.</li></ol><div class="row"><button class="btn sec small" id="cp513">📋 Salin link game</button></div></div>';
  else if (native) how = '<div class="row center"><button class="btn gold" id="instgo">📲 Instal sekarang</button></div>';
  else if (ios) how = '<div class="card"><b>iPhone / iPad (Safari):</b><ol><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas ⬆️) di bilah Safari.</li><li>Pilih <b>Tambahkan ke Layar Utama</b>.</li><li>Ketuk <b>Tambah</b>, lalu buka game dari ikon <b>Apotek Mart</b>.</li></ol></div>';
  else how = '<div class="card"><b>Android (Chrome):</b> ketuk menu <b>⋮</b> → <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b> → <b>Instal</b>.<br><b>Laptop (Chrome/Edge):</b> klik ikon instal ⊕ di ujung kanan bilah alamat.<br><span class="muted">Kalau sudah terpasang, buka saja dari ikon <b>Apotek Mart</b> di layar utama.</span></div>';
  const fix = ios ? '' : '<details class="card fix513"><summary><b>🔧 Sudah instal tapi aplikasinya tidak mau terbuka / ikonnya tidak muncul?</b></summary><ol>'
    + '<li>HP <b>Xiaomi / Redmi / POCO</b>: buka <b>Setelan → Aplikasi → Kelola aplikasi → Chrome → Izin lainnya</b>, lalu nyalakan <b>Pintasan layar utama</b>.</li>'
    + '<li>Hapus ikon lama <b>Apotek Mart</b> dari layar utama.</li>'
    + '<li>Buka link game di <b>Chrome</b> (bukan dari dalam TikTok/IG), lalu ketuk <b>📲 Instal</b> lagi.</li>'
    + '<li>Masih macet? Di layar "Game belum termuat" ketuk <b>🧹 Perbaiki &amp; muat ulang</b>. Progres kamu tetap aman.</li></ol></details>';
  modal('<div class="instw"><h2>📲 Instal Aplikasi Apotek Sehat Mart</h2><div class="card center"><img src="icons/icon-192.png" width="72" height="72" alt="" style="border-radius:18px"><br>Main <b>layar penuh</b>, buka langsung dari ikon di layar utama, &amp; tetap bisa main <b>offline</b>. Gratis, tanpa Play Store.</div>' + how + fix + '<div class="row end"><button class="btn sec" id="instlater">Nanti</button></div></div>');
  const fin = () => { closeModal(); if (next) next(); };
  if ($('#instgo')) $('#instgo').onclick = async () => { await doInstall(); if (!$('#modal').classList.contains('hidden')) fin(); else if (next) next(); };
  if ($('#cp513')) $('#cp513').onclick = async () => { const u = gameUrl513(); let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch (e) {} $('#cp513').textContent = ok ? '✅ Link tersalin — tempel di Chrome' : u; };
  $('#instlater').onclick = fin; return true;
};
// ---------- 2. EVENT TOKO SERU: tantangan singkat di toko (bonus kas + XP, tanpa 💎) ----------
const EV513 = [
  { id: 'rush', icon: '⚡', title: 'Jam Sibuk!', desc: 'Pengunjung membludak, layani 5 pelanggan!', goal: 'serve', n: 5, sec: 60, traffic: 1.7, rw: 1 },
  { id: 'viral', icon: '📱', title: 'Apotekmu Viral di TikTok!', desc: 'Pengunjung 2×, bikin 4 pelanggan senang ⭐4+', goal: 'happy', n: 4, sec: 60, traffic: 2, rw: 1.2 },
  { id: 'combo', icon: '🔥', title: 'Tantangan Combo', desc: 'Capai combo x4 tanpa salah!', goal: 'combo', n: 4, sec: 75, traffic: 1.3, rw: 1.1 },
  { id: 'arisan', icon: '👑', title: 'Rombongan Arisan Datang!', desc: 'Ibu-ibu arisan mau borong, layani 4 pelanggan!', goal: 'serve', n: 4, sec: 55, traffic: 1.6, rw: 1.2 },
  { id: 'pilek', icon: '🤧', title: 'Musim Pilek', desc: 'Banyak yang bersin-bersin, bikin 4 pelanggan senang ⭐4+', goal: 'happy', n: 4, sec: 75, traffic: 1.4, rw: 1 },
  { id: 'libur', icon: '🎄', title: 'Belanja Akhir Tahun', desc: 'Warga borong kado sehat, layani 6 pelanggan!', goal: 'serve', n: 6, sec: 75, traffic: 1.6, rw: 1.5, until: '2027-01-02' }
];
const E513 = { cur: null, t: 0, prog: 0, next: 75, res: null, resT: 0, last: '' };
const ev513Reward = e => Math.round((60000 + (S.level | 0) * 15000) * e.rw / 1000) * 1000;
const ev513Ok = () => !!(S && day && !paused && !switching && !day.ended && day.t < day.len * 0.85 && $('#modal').classList.contains('hidden') && document.visibilityState === 'visible' && (S.tut59done || (S.totalServed | 0) >= 15));
function ev513Start(id) {
  const today = wibDate(), pool = EV513.filter(e => (!e.until || today <= e.until) && e.id !== E513.last);
  const e = (id && EV513.find(x => x.id === id)) || pick(pool); if (!e) return;
  E513.cur = e; E513.t = e.sec; E513.prog = 0; E513.res = null; E513.last = e.id;
  try { spawnT = Math.min(spawnT, 0.4); } catch (err) {}
  SFX.chime(); ev513Draw();
}
function ev513End(win) {
  const e = E513.cur; if (!e) return; S.ev513 = S.ev513 || { won: 0, played: 0 }; S.ev513.played++;
  if (win) { const r = ev513Reward(e); S.cash += r; S.ev513.won++; addXP(8 + (S.level | 0)); SFX.level(); try { confetti56(); } catch (err) {} E513.res = { win: true, txt: '🎉 Berhasil! +' + rp(r) + ' & XP' }; try { albumGet57('misi'); } catch (err) {} }
  else { SFX.err(); E513.res = { win: false, txt: '⏰ Waktu habis (' + Math.min(E513.prog, e.n) + '/' + e.n + '). Coba lagi nanti!' }; }
  E513.resT = 3.2; E513.cur = null; E513.next = 150 + Math.random() * 90; save(); ev513Draw();
}
function ev513Tick(dt) {
  if (!S || !day) return;
  if (E513.res) { E513.resT -= dt; if (E513.resT <= 0) { E513.res = null; ev513Draw(); } }
  if (!ev513Ok()) return;
  if (E513.cur) { E513.t -= dt; if (E513.prog >= E513.cur.n) ev513End(true); else if (E513.t <= 0) ev513End(false); else ev513Draw(); return; }
  if (!E513.res) { E513.next -= dt; if (E513.next <= 0) ev513Start(); }
}
function ev513Draw() {
  const ui = $('#ui59'); if (!ui) return; let el = $('#ev513');
  if (!el) { el = document.createElement('div'); el.id = 'ev513'; ui.appendChild(el); }
  const e = E513.cur, r = E513.res;
  if (!e && !r) { el.className = 'hidden'; return; }
  if (r) { el.className = r.win ? 'win' : 'lose'; el.innerHTML = '<span class="ei">' + (r.win ? '🏆' : '⏰') + '</span><div class="eb"><b>' + esc(r.txt) + '</b></div>'; return; }
  const p = Math.min(E513.prog, e.n);
  el.className = E513.t < 10 ? 'on hurry' : 'on'; ev513Place(el);
  el.innerHTML = '<span class="ei">' + e.icon + '</span><div class="eb"><b>' + esc(e.title) + '</b><small>' + esc(e.desc) + ' · hadiah ' + rpShort(ev513Reward(e)) + '</small><div class="ebar"><i style="width:' + Math.round(p / e.n * 100) + '%"></i></div></div><span class="ep">' + p + '/' + e.n + '</span><span class="et">' + Math.max(0, Math.ceil(E513.t)) + 's</span>';
}
// letak banner: mode std → di celah antara grup HUD kiri & kanan; kalau celahnya sempit → di bawah baris HUD
function ev513Place(el) {
  const st = $('#hud59 .hst59'), sy = $('#hud59 .hsy59');
  if (V59.mode !== 'std' || !st || !sy) { el.style.left = ''; el.style.top = ''; el.style.maxWidth = ''; return; }
  const a = st.getBoundingClientRect(), z = sy.getBoundingClientRect(), L = a.right + 10, R = z.left - 10;
  if (R - L >= 280) { el.style.left = ((L + R) / 2) + 'px'; el.style.top = ''; el.style.maxWidth = (R - L) + 'px'; }
  else { el.style.left = ''; el.style.top = (Math.max(a.bottom, z.bottom) + 8) + 'px'; el.style.maxWidth = 'min(70vw, 520px)'; }
}
const msOld513 = msAdd57;
msAdd57 = function (k, n = 1) { try { const e = E513.cur; if (e && e.goal === k) { E513.prog = k === 'combo' ? Math.max(E513.prog, n) : E513.prog + n; ev513Draw(); } } catch (err) {} return msOld513(k, n); };
const tmOld513 = trafficMult;
trafficMult = function () { const m = tmOld513(); return E513.cur ? m * E513.cur.traffic : m; };
// ---------- 3. PELACAK MISI di HUD (misi harian tidak lagi tersembunyi di Menu) ----------
function msChip513() {
  const ui = $('#ui59'); if (!ui || !S) return; let c = $('#ms513');
  if (!c) { c = document.createElement('button'); c.id = 'ms513'; c.className = 'p59'; c.setAttribute('aria-label', 'Misi harian'); c.onclick = () => { SFX.click(); openMissions57(); }; }
  const show = !!(S.tut59done || (S.totalServed | 0) >= 10); c.classList.toggle('hidden', !show);
  const st = ui.querySelector('.hst59');
  if (V59.mode === 'wide' && st) { if (c.parentNode !== st) st.appendChild(c); } else if (c.parentNode !== ui) ui.appendChild(c);
  if (!show) return;
  const m = MS57(), ready = missionsReady57(), todo = DM57.find(([k, , n]) => (m.p[k] || 0) < n);
  let h, cls = '';
  if (ready) { h = '🎁 <b>Ambil hadiah misi!</b>'; cls = 'ready'; }
  else if (todo) { const [k, t, n] = todo; h = '🎯 <span>' + esc(t.replace(/^\S+\s/, '')) + '</span> <b>' + Math.min(n, m.p[k] || 0) + '/' + n + '</b>'; }
  else { h = '✅ <span>Misi hari ini beres!</span>'; cls = 'done'; }
  if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; }
  c.classList.toggle('ready', cls === 'ready'); c.classList.toggle('done', cls === 'done');
}
// ---------- 4. ONBOARDING LEBIH RINGAN: pemain baru tidak disodori pengumuman versi lama ----------
const isNew513 = () => (S.totalServed | 0) === 0 && (S.day | 0) <= 1;
// sanitize lama menyetel seen56=false di SETIAP muat (sv selalu '5.7' ≠ '5.6') → pengumuman v5.6 muncul tiap buka game. Kini hanya tampil bila ada pesan migrasi (notice55).
const wn56Old513 = whatsNew56; whatsNew56 = function (n) { if (isNew513() || !S.notice55) { S.seen56 = true; S.notice55 = null; return n(); } return wn56Old513(n); };
const wn59Old513 = whatsNew59; whatsNew59 = function (n) { if (isNew513()) { S.seen59 = true; return n(); } return wn59Old513(n); };
function whatsNew513(n) {
  if (S.seen513) return n(); S.seen513 = true; save(); if (isNew513()) return n();
  modal('<h2>🆕 v5.14 — Biar nggak bosan!</h2><ul class="wn"><li>🧍 Semua <b>karakter kini 3D</b>: pelanggan dan karyawan tampil lebih kece, warnanya tetap bermacam-macam.</li>'
    + '<li>⚡ <b>Event Toko Seru</b>: Jam Sibuk, Viral TikTok, Rombongan Arisan, Tantangan Combo… selesaikan sebelum waktu habis → bonus kas &amp; XP.</li>'
    + '<li>🛒 <b>' + (D.new513 ? D.new513.cats : 7) + ' rak baru</b> (P3K, Camilan Sehat, Kado &amp; Liburan, Masker, Rambut, Travel, Tidur Nyenyak) + <b>' + (D.new513 ? D.new513.prods : 56) + ' produk &amp; varian</b> lucu. Atur di ☰ Menu → Toko &amp; Upgrade.</li>'
    + '<li>🎯 Misi harian kini tampil di layar, tinggal ketuk untuk ambil hadiah.</li>'
    + '<li>📲 Tombol <b>Instal</b> ada di pojok kanan atas selama game belum diinstal.</li></ul>'
    + '<div class="row end"><button class="btn" id="wnok">Gas! 🚀</button></div>');
  $('#wnok').onclick = () => { closeModal(); n(); };
}
const wn57Old513 = whatsNew57; whatsNew57 = function (n) { return wn57Old513(() => whatsNew513(n)); };
// ---------- 5. migrasi simpanan: rak TERKUNCI yang dobel kategori → kategori baru (rak yang sudah dibeli tidak diubah) ----------
function dedupeLocked513(o) {
  if (!o || !Array.isArray(o.shelfCats) || typeof o.shelves !== 'number') return;
  for (let i = Math.max(0, o.shelves); i < o.shelfCats.length; i++) {
    const c = o.shelfCats[i], want = D.shelfOrder[i];
    if (o.shelfCats.indexOf(c) < i && want && catById[want] && !o.shelfCats.includes(want)) o.shelfCats[i] = want;
  }
}
const sanitizeOld513 = sanitize;
sanitize = function (m, ...rest) {
  m = sanitizeOld513(m, ...rest);
  m.ev513 = m.ev513 && typeof m.ev513 === 'object' ? { won: Math.max(0, m.ev513.won | 0), played: Math.max(0, m.ev513.played | 0) } : { won: 0, played: 0 };
  try { dedupeLocked513(m); Object.values((m.hq && m.hq.stores) || {}).forEach(dedupeLocked513); } catch (e) {}
  return m;
};
// ---------- loop UI v5.13 ----------
let t513 = performance.now();
setInterval(() => { const now = performance.now(), dt = Math.min(1, (now - t513) / 1000); t513 = now; if (!S || !day) return; try { instBtn513(); msChip513(); ev513Tick(dt); } catch (e) { loopErr(e); } }, 250);
window.__v513 = { msAdd: (...a) => msAdd57(...a), addStock: (...a) => addStock(...a), redraw: () => { staticKey = ''; }, sanitize: (...a) => sanitize(...a), E513, EV513, ev513Start, ev513End, ev513Tick, instBtn513, msChip513, inApp513, dedupeLocked513, whatsNew513, get deferred() { return deferredInstall; } };

// ===================== v5.13b: 🌴 GAYA HIDUP — belanjakan omset: Liburan, Memancing, Berkebun, Shopping (kas saja, tanpa 💎) =====================
const LF = {
  trips: [ // buff memakai sistem efek hari-game yang sudah ada (fxAdd)
    { id: 'puncak', name: 'Puncak, Bogor', icon: '🌄', cost: 1500000, lv: 1, fx: [['patience', 0.08]], days: 2, souv: '🍓', sname: 'Stroberi Puncak', post: 'Udara sejuk, teh hangat, kabut tipis. Tim pulang segar!' },
    { id: 'bali', name: 'Bali', icon: '🏝️', cost: 6000000, lv: 3, fx: [['traffic', 0.10]], days: 3, souv: '🗿', sname: 'Patung Kayu Mini', post: 'Sunset di pantai bikin semangat baru. Pelanggan ikut ketularan ceria!' },
    { id: 'lombok', name: 'Lombok', icon: '🏖️', cost: 8000000, lv: 4, fx: [['patience', 0.12]], days: 3, souv: '🧺', sname: 'Kain Tenun Mini', post: 'Pantai pasir putih, sambal pedas, hati tenang.' },
    { id: 'bajo', name: 'Labuan Bajo', icon: '🦎', cost: 15000000, lv: 6, fx: [['traffic', 0.12]], days: 4, souv: '🦎', sname: 'Boneka Komodo', post: 'Ketemu komodo (dari jauh ya!). Cerita liburanmu viral di grup WA pelanggan.' },
    { id: 'raja', name: 'Raja Ampat', icon: '🐠', cost: 25000000, lv: 8, fx: [['patience', 0.15], ['traffic', 0.08]], days: 4, souv: '🐚', sname: 'Kerang Raja Ampat', post: 'Snorkeling di surga bawah laut. Pulang-pulang auto sabar maksimal.' },
    { id: 'jepang', name: 'Jepang', icon: '🗻', cost: 40000000, lv: 10, fx: [['traffic', 0.15]], days: 5, souv: '🎎', sname: 'Boneka Kayu Jepang', post: 'Belajar pelayanan super rapi ala toko Jepang. Antrean makin lancar!' }
  ],
  bait: 50000,
  rods: [ { id: 'bambu', name: 'Joran Bambu', icon: '🎋', cost: 0, zone: 0.16, luck: 0 }, { id: 'karbon', name: 'Joran Karbon', icon: '🎣', cost: 3000000, zone: 0.22, luck: 0.5 }, { id: 'pro', name: 'Joran Pro Laut Dalam', icon: '🔱', cost: 12000000, zone: 0.28, luck: 1 } ],
  fish: [ // w = bobot peluang; val = harga jual ke pasar ikan
    { id: 'sepatu', name: 'Sepatu Bot Bekas', icon: '👢', w: 10, val: 0, junk: true },
    { id: 'kaleng', name: 'Kaleng Kosong', icon: '🥫', w: 8, val: 0, junk: true },
    { id: 'nila', name: 'Ikan Nila', icon: '🐟', w: 22, val: 25000 },
    { id: 'lele', name: 'Ikan Lele', icon: '🐟', w: 20, val: 22000 },
    { id: 'mas', name: 'Ikan Mas', icon: '🐠', w: 16, val: 35000 },
    { id: 'bandeng', name: 'Bandeng', icon: '🐟', w: 12, val: 45000 },
    { id: 'gurame', name: 'Gurame', icon: '🐠', w: 9, val: 70000 },
    { id: 'kakap', name: 'Kakap Merah', icon: '🐠', w: 6, val: 120000, r: 1 },
    { id: 'buntal', name: 'Ikan Buntal Gemas', icon: '🐡', w: 4, val: 90000, r: 1 },
    { id: 'kerapu', name: 'Kerapu', icon: '🐟', w: 3, val: 250000, r: 2 },
    { id: 'pari', name: 'Ikan Pari', icon: '🦈', w: 1.6, val: 400000, r: 2 },
    { id: 'arwana', name: 'Arwana Emas', icon: '✨', w: 0.6, val: 1500000, r: 3 }
  ],
  plots: 6, plotFree: 3, plotCost: 1500000,
  plants: [ // min = menit dunia nyata
    { id: 'kangkung', name: 'Kangkung', icon: '🥬', seed: 50000, min: 2, sell: 70000, lv: 1 },
    { id: 'cabai', name: 'Cabai Rawit', icon: '🌶️', seed: 120000, min: 5, sell: 175000, lv: 1 },
    { id: 'tomat', name: 'Tomat Ceri', icon: '🍅', seed: 150000, min: 8, sell: 230000, lv: 2 },
    { id: 'lidah', name: 'Lidah Buaya', icon: '🌵', seed: 250000, min: 15, sell: 400000, lv: 3 },
    { id: 'stroberi', name: 'Stroberi', icon: '🍓', seed: 300000, min: 20, sell: 480000, lv: 4 },
    { id: 'jahe', name: 'Jahe Merah', icon: '🫚', seed: 400000, min: 30, sell: 650000, lv: 5 },
    { id: 'anggrek', name: 'Anggrek Bulan', icon: '🌸', seed: 1000000, min: 60, sell: 1600000, lv: 6 }
  ],
  items: [ // Shopping: foto katalog = ikon produk di latar studio (tanpa orang, tanpa merek)
    { id: 'kacamata', name: 'Kacamata Hitam Klasik', icon: '🕶️', cost: 900000, bg: '#fff8e1' },
    { id: 'sepatu', name: 'Sepatu Lari Ringan', icon: '👟', cost: 1200000, bg: '#e3f2fd' },
    { id: 'parfum', name: 'Parfum Aroma Kayu', icon: '🧴', cost: 1800000, bg: '#efebe9' },
    { id: 'headphone', name: 'Headphone Peredam Bising', icon: '🎧', cost: 2800000, bg: '#ede7f6' },
    { id: 'tas', name: 'Tas Kerja Kulit', icon: '💼', cost: 3500000, bg: '#fbe9e7' },
    { id: 'jampintar', name: 'Jam Pintar Sport', icon: '⌚', cost: 4000000, bg: '#e0f2f1' },
    { id: 'kopi', name: 'Mesin Kopi Espresso', icon: '☕', cost: 6000000, bg: '#fff3e0' },
    { id: 'konsol', name: 'Konsol Game Rumah', icon: '🎮', cost: 7000000, bg: '#e8eaf6' },
    { id: 'sepeda', name: 'Sepeda Lipat', icon: '🚲', cost: 8000000, bg: '#f1f8e9' },
    { id: 'drone', name: 'Drone Kamera Mini', icon: '🛸', cost: 9000000, bg: '#e1f5fe' },
    { id: 'kamera', name: 'Kamera Mirrorless', icon: '📷', cost: 15000000, bg: '#fafafa' },
    { id: 'laptop', name: 'Laptop Tipis', icon: '💻', cost: 20000000, bg: '#eceff1' }
  ],
  ach: [ // hadiah XP saja (tanpa 💎)
    { id: 'trip1', icon: '🧳', name: 'Liburan Pertama', d: 'Liburan 1×', ok: L => lfTripN(L) >= 1, xp: 30 },
    { id: 'trip3', icon: '🗺️', name: 'Penjelajah Nusantara', d: '3 destinasi berbeda', ok: L => Object.keys(L.trips).length >= 3, xp: 80 },
    { id: 'tripall', icon: '🌏', name: 'Keliling Dunia', d: 'Semua destinasi', ok: L => LF.trips.every(t => L.trips[t.id]), xp: 250 },
    { id: 'fish1', icon: '🎣', name: 'Strike Pertama', d: 'Dapat ikan pertama', ok: L => lfFishSp(L) >= 1, xp: 20 },
    { id: 'fish6', icon: '🐠', name: 'Pemancing Andal', d: '6 jenis ikan', ok: L => lfFishSp(L) >= 6, xp: 80 },
    { id: 'arwana', icon: '✨', name: 'Legenda Arwana Emas', d: 'Tangkap Arwana Emas', ok: L => (L.fish.arwana || 0) > 0, xp: 200 },
    { id: 'harv1', icon: '🌱', name: 'Petani Pemula', d: 'Panen pertama', ok: L => L.harvN >= 1, xp: 20 },
    { id: 'harv20', icon: '🧑‍🌾', name: 'Juragan Kebun', d: 'Panen 20×', ok: L => L.harvN >= 20, xp: 120 },
    { id: 'anggrek', icon: '🌸', name: 'Kolektor Anggrek', d: 'Panen Anggrek Bulan', ok: L => (L.harv.anggrek || 0) > 0, xp: 120 },
    { id: 'shop3', icon: '🛍️', name: 'Gaya Kekinian', d: 'Punya 3 barang', ok: L => L.items.length >= 3, xp: 50 },
    { id: 'shopall', icon: '👑', name: 'Sultan Gaya Hidup', d: 'Semua barang Shopping', ok: L => LF.items.every(i => L.items.includes(i.id)), xp: 300 }
  ]
};
const lfTripN = L => Object.values(L.trips).reduce((a, n) => a + n, 0);
const lfFishSp = L => Object.keys(L.fish).filter(id => !(LF.fish.find(f => f.id === id) || {}).junk).length;
function lfSan(m) {
  const L = m.life513 && typeof m.life513 === 'object' ? m.life513 : {};
  const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  L.trips = obj(L.trips); L.fish = obj(L.fish); L.harv = obj(L.harv); L.aq = obj(L.aq); L.pajang = obj(L.pajang);
  L.items = Array.isArray(L.items) ? L.items.filter(id => LF.items.some(i => i.id === id)) : [];
  L.rod = LF.rods.some(r => r.id === L.rod) ? L.rod : 'bambu'; L.rods = Array.isArray(L.rods) ? L.rods.filter(id => LF.rods.some(r => r.id === id)) : ['bambu']; if (!L.rods.includes('bambu')) L.rods.unshift('bambu');
  L.plotsOpen = Math.max(LF.plotFree, Math.min(LF.plots, L.plotsOpen | 0));
  L.plots = Array.isArray(L.plots) ? L.plots.slice(0, LF.plots) : []; while (L.plots.length < LF.plots) L.plots.push(null);
  L.plots = L.plots.map(p => p && LF.plants.some(x => x.id === p.id) && +p.at > 0 ? { id: p.id, at: +p.at } : null);
  L.ach = Array.isArray(L.ach) ? L.ach.filter(id => LF.ach.some(a => a.id === id)) : [];
  L.harvN = Math.max(0, L.harvN | 0); L.casts = Math.max(0, L.casts | 0); L.spent = Math.max(0, +L.spent || 0); L.tab = L.tab || 'liburan';
  m.life513 = L; return m;
}
const LS = () => (S.life513 || lfSan(S).life513);
function lfPay(c, what) { if (S.cash < c) { SFX.err(); toast56('💸 Kas kurang ' + rpShort(c - S.cash) + ' untuk ' + what, 3000); return false; } S.cash -= c; LS().spent += c; try { plAdd('exp', 'Gaya hidup', c); } catch (e) {} return true; }
function lfAch() { const L = LS(), got = []; LF.ach.forEach(a => { if (!L.ach.includes(a.id) && a.ok(L)) { L.ach.push(a.id); addXP(a.xp); got.push(a); } }); if (got.length) { SFX.level(); try { confetti56(); } catch (e) {} got.forEach(a => toast56('🏅 Prestasi Gaya Hidup: <b>' + esc(a.name) + '</b> (+' + a.xp + ' XP)', 4500)); } save(); }
const LFTABS = [['liburan', '🏖️', 'Liburan'], ['mancing', '🎣', 'Memancing'], ['kebun', '🌱', 'Berkebun'], ['shop', '🛍️', 'Shopping'], ['koleksi', '🏅', 'Koleksi']];
function openLife513(tab) {
  const L = LS(); tab = tab || L.tab || 'liburan'; L.tab = tab; cancelAnimationFrame(FI513.raf);
  const body = ({ liburan: lfTrip, mancing: lfFishHtml, kebun: lfGarden, shop: lfShop, koleksi: lfColl })[tab]();
  modal('<div class="lf513"><h2>🌴 Gaya Hidup <span class="muted" style="font-size:14px">· 💰 ' + rp(S.cash) + '</span></h2><div class="lftabs">' + LFTABS.map(([k, i, n]) => '<button class="btn small ' + (k === tab ? '' : 'sec') + '" data-lft="' + k + '">' + i + ' ' + n + '</button>').join('') + '</div><div class="lfbody">' + body + '</div><div class="row end">' + closeBtn() + '</div></div>', true);
  $$('[data-lft]').forEach(b => b.onclick = () => { SFX.click(); openLife513(b.dataset.lft); });
  ({ liburan: lfTripBind, mancing: lfFishBind, kebun: lfGardenBind, shop: lfShopBind, koleksi: () => {} })[tab]();
  bindClose(); const x = $('#x'); if (x) x.onclick = () => { cancelAnimationFrame(FI513.raf); closeModal(); };
}
// ---------- Liburan ----------
const fxTxt513 = (fx, days) => fx.map(([k, v]) => (k === 'traffic' ? '🚶 Pengunjung +' : '😌 Pelanggan lebih sabar +') + Math.round(v * 100) + '%').join(' · ') + ' selama ' + days + ' hari';
const tripActive513 = () => { try { const f = HQ().fx; return ['traffic', 'patience'].some(k => (f[k] || []).some(x => x.tag === 'lib513' && x.left > 0)); } catch (e) { return false; } };
function lfTrip() {
  const L = LS(), act = tripActive513();
  return '<div class="card small">Ajak tim liburan → <b>bonus sementara</b> di toko + <b>oleh-oleh</b> dipajang di Kantor Pusat. Satu liburan aktif dalam satu waktu.' + (act ? ' <b>🧳 Efek liburan sedang aktif!</b>' : '') + '</div><div class="lfgrid">'
    + LF.trips.map(t => { const lk = S.level < t.lv, n = L.trips[t.id] || 0, ok = !lk && !act && S.cash >= t.cost;
      return '<div class="lfc trip ' + (lk ? 'lk' : '') + '"><div class="lfimg" style="background:linear-gradient(160deg,#b3e5fc,#fff8e1)"><span>' + t.icon + '</span></div><b>' + t.name + '</b><small>' + fxTxt513(t.fx, t.days) + '</small><small>Oleh-oleh: ' + t.souv + ' ' + t.sname + (n ? ' · dikunjungi ' + n + '×' : '') + '</small>'
        + (lk ? '<span class="muted">🔒 Lv ' + t.lv + '</span>' : '<button class="btn gold small" data-trip="' + t.id + '" ' + (ok ? '' : 'disabled') + '>✈️ Berangkat ' + rpShort(t.cost) + '</button>') + '</div>'; }).join('') + '</div>';
}
function lfTripBind() { $$('[data-trip]').forEach(b => b.onclick = () => { const t = LF.trips.find(x => x.id === b.dataset.trip); if (!t || tripActive513() || S.level < t.lv || !lfPay(t.cost, 'liburan')) return;
  const L = LS(); L.trips[t.id] = (L.trips[t.id] || 0) + 1; L.pajang[t.id] = 1; t.fx.forEach(([k, v]) => fxAdd(k, v, t.days, 'lib513')); SFX.level(); save();
  modal('<div class="lf513 post"><h2>📮 Kartu pos dari ' + t.name + '</h2><div class="postcard"><span class="pbig">' + t.icon + '</span><div><p>' + t.post + '</p><p><b>' + fxTxt513(t.fx, t.days) + '</b></p><p>Oleh-oleh baru: <b>' + t.souv + ' ' + t.sname + '</b> (dipajang di Kantor Pusat)</p></div><span class="stamp">' + t.souv + '</span></div><div class="row end"><button class="btn" id="lfback">Mantap! 🌴</button></div></div>', true);
  try { confetti56(); } catch (e) {} $('#lfback').onclick = () => { lfAch(); openLife513('liburan'); }; }); }
// ---------- Memancing (mini-game) ----------
const FI513 = { raf: 0, ph: 'idle', pos: 0, dir: 1, z0: 0.4, t: 0, res: null };
function lfFishHtml() {
  const L = LS(), rod = LF.rods.find(r => r.id === L.rod);
  return '<div class="card small">Bayar umpan ' + rp(LF.bait) + ' → lempar kail → saat ikan menggigit, ketuk <b>Tarik!</b> ketika penanda ada di <b style="color:#2e7d32">zona hijau</b>. Ikan langka makin susah!</div>'
    + '<div class="fishwrap"><canvas id="fi513" width="720" height="260"></canvas><div class="fishctl"><span id="fimsg">Siap mancing? 🎣</span><button class="btn gold" id="ficast">🎣 Lempar (' + rpShort(LF.bait) + ')</button></div></div>'
    + '<div class="row wrap" style="gap:6px">' + LF.rods.map(r => { const has = L.rods.includes(r.id); return '<button class="btn small ' + (L.rod === r.id ? '' : 'sec') + '" data-rod="' + r.id + '">' + r.icon + ' ' + r.name + (has ? (L.rod === r.id ? ' ✓' : '') : ' · ' + rpShort(r.cost)) + '</button>'; }).join('') + '<span class="muted" style="font-size:12px">Joran bagus = zona hijau lebih lebar & ikan langka lebih sering. Lemparan: ' + L.casts + '</span></div>';
}
function fiRoll() { const rod = LF.rods.find(r => r.id === LS().rod); const pool = LF.fish.map(f => ({ f, w: f.w * (f.r ? 1 + rod.luck * f.r * 0.6 : f.junk ? 1 - rod.luck * 0.5 : 1) })); let x = Math.random() * pool.reduce((a, p) => a + p.w, 0); for (const p of pool) { x -= p.w; if (x <= 0) return p.f; } return pool[2].f; }
function fiDraw() {
  const c = $('#fi513'); if (!c) return; const g = c.getContext('2d'), W2 = 720, H2 = 260, t = performance.now() / 1000;
  const sk = g.createLinearGradient(0, 0, 0, 90); sk.addColorStop(0, '#81d4fa'); sk.addColorStop(1, '#e1f5fe'); g.fillStyle = sk; g.fillRect(0, 0, W2, 90);
  g.fillStyle = '#fff176'; g.beginPath(); g.arc(640, 38, 22, 0, 7); g.fill();
  const wg = g.createLinearGradient(0, 90, 0, H2); wg.addColorStop(0, '#29b6f6'); wg.addColorStop(1, '#01579b'); g.fillStyle = wg; g.fillRect(0, 90, W2, H2 - 90);
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; for (let r = 0; r < 4; r++) { g.beginPath(); for (let x = 0; x <= W2; x += 12) g.lineTo(x, 100 + r * 38 + Math.sin(x / 40 + t * 2 + r) * 3); g.stroke(); }
  g.fillStyle = '#8d6e63'; g.fillRect(0, 70, 150, 24); g.fillStyle = '#6d4c41'; for (let i = 0; i < 5; i++) g.fillRect(10 + i * 30, 94, 8, 60);
  g.font = '28px serif'; g.textAlign = 'center'; for (let i = 0; i < 3; i++) { const fx = (t * (30 + i * 12) + i * 260) % (W2 + 80) - 40; g.globalAlpha = 0.35; g.fillText('🐟', fx, 180 + i * 22); } g.globalAlpha = 1;
  const bx = 430, by = 112 + (FI513.ph === 'bite' ? Math.sin(t * 30) * 6 : Math.sin(t * 3) * 2);
  g.strokeStyle = '#3e2723'; g.lineWidth = 3; g.beginPath(); g.moveTo(120, 72); g.quadraticCurveTo(300, 0, 400, 30); g.stroke();
  if (FI513.ph !== 'idle') { g.strokeStyle = '#eee'; g.lineWidth = 1; g.beginPath(); g.moveTo(400, 30); g.lineTo(bx, by); g.stroke(); g.fillStyle = '#e53935'; g.beginPath(); g.arc(bx, by, 8, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 8, 0, Math.PI); g.fill(); }
  if (FI513.ph === 'bite' || FI513.ph === 'reel') { g.font = 'bold 26px Nunito,sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = '#d84315'; g.lineWidth = 5; g.strokeText('❗ STRIKE!', bx, 70); g.fillText('❗ STRIKE!', bx, 70); }
  if (FI513.ph === 'reel') { const x0 = 60, w = 600, y = 210, rod = LF.rods.find(r => r.id === LS().rod); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x0 - 6, y - 6, w + 12, 34); g.fillStyle = '#ef5350'; g.fillRect(x0, y, w, 22); g.fillStyle = '#66bb6a'; g.fillRect(x0 + FI513.z0 * w, y, rod.zone * w, 22); g.fillStyle = '#fff'; g.fillRect(x0 + FI513.pos * w - 4, y - 6, 8, 34); }
  if (FI513.res) { const f = FI513.res; g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(200, 60, 320, 140); g.strokeStyle = '#ffb300'; g.lineWidth = 4; g.strokeRect(200, 60, 320, 140); g.font = '64px serif'; g.textAlign = 'center'; g.fillText(f.icon, 360, 135); g.font = 'bold 20px Nunito,sans-serif'; g.fillStyle = '#3e2723'; g.fillText(f.name, 360, 180); }
}
function fiLoop(ts) {
  if (!$('#fi513')) return; const dt = Math.min(0.05, (ts - (FI513.lt || ts)) / 1000); FI513.lt = ts;
  if (FI513.ph === 'wait') { FI513.t -= dt; if (FI513.t <= 0) { FI513.ph = 'bite'; FI513.t = 0.7; SFX.ding(); $('#fimsg').textContent = '❗ Ada yang gigit!'; $('#ficast').textContent = '💪 Tarik!'; } }
  else if (FI513.ph === 'bite') { FI513.t -= dt; if (FI513.t <= 0) { FI513.ph = 'reel'; FI513.pos = 0; FI513.dir = 1; } }
  else if (FI513.ph === 'reel') { const sp = 0.9 + (FI513.fish.r || 0) * 0.35; FI513.pos += FI513.dir * sp * dt; if (FI513.pos >= 1) { FI513.pos = 1; FI513.dir = -1; } if (FI513.pos <= 0) { FI513.pos = 0; FI513.dir = 1; } }
  fiDraw(); FI513.raf = requestAnimationFrame(fiLoop);
}
function fiAction() {
  const L = LS(), rod = LF.rods.find(r => r.id === L.rod), btn = $('#ficast'), msg = $('#fimsg');
  if (FI513.ph === 'idle' || FI513.ph === 'done') { if (!lfPay(LF.bait, 'umpan')) return; L.casts++; FI513.res = null; FI513.ph = 'wait'; FI513.t = 1 + Math.random() * 1.8; FI513.fish = fiRoll(); FI513.z0 = 0.1 + Math.random() * (0.8 - rod.zone); SFX.pop(); msg.textContent = '…menunggu ikan menggigit'; btn.textContent = '💪 Tarik!'; save(); return; }
  if (FI513.ph === 'wait') { FI513.ph = 'done'; msg.textContent = '😅 Terlalu cepat, ikannya kabur!'; btn.textContent = '🎣 Lempar lagi (' + rpShort(LF.bait) + ')'; SFX.err(); return; }
  if (FI513.ph === 'bite') { FI513.ph = 'reel'; FI513.pos = 0; return; }
  if (FI513.ph === 'reel') { const hit = FI513.pos >= FI513.z0 && FI513.pos <= FI513.z0 + rod.zone; FI513.ph = 'done'; btn.textContent = '🎣 Lempar lagi (' + rpShort(LF.bait) + ')';
    if (!hit) { SFX.err(); msg.textContent = '💨 Lepas! Coba lagi ya.'; return; }
    const f = FI513.fish, first = !L.fish[f.id]; L.fish[f.id] = (L.fish[f.id] || 0) + 1; FI513.res = f; SFX.level(); if (f.r >= 2) { try { confetti56(); } catch (e) {} }
    msg.innerHTML = (f.junk ? '😂 Dapat ' + f.name + '… dibuang ke tempat sampah ya!' : (first ? '🆕 ' : '') + 'Dapat <b>' + f.name + '</b>!') + (f.junk ? '' : ' <button class="btn small" id="fisell">💰 Jual ' + rpShort(f.val) + '</button> <button class="btn small sec" id="fikeep">🐠 Akuarium</button>');
    if (!f.junk) { $('#fisell').onclick = () => { S.cash += f.val; SFX.ok(); msg.textContent = '💰 Terjual ' + rp(f.val); save(); }; $('#fikeep').onclick = () => { L.aq[f.id] = (L.aq[f.id] || 0) + 1; SFX.ok(); msg.textContent = '🐠 ' + f.name + ' masuk akuarium Kantor Pusat'; save(); }; }
    lfAch(); }
}
function lfFishBind() { FI513.ph = 'idle'; FI513.res = null; FI513.lt = 0; $('#ficast').onclick = () => fiAction(); const c = $('#fi513'); if (c) c.onpointerdown = () => { if (FI513.ph !== 'idle' && FI513.ph !== 'done') fiAction(); };
  $$('[data-rod]').forEach(b => b.onclick = () => { const L = LS(), r = LF.rods.find(x => x.id === b.dataset.rod); if (!L.rods.includes(r.id)) { if (!confirm('Beli ' + r.name + ' seharga ' + rp(r.cost) + '?') || !lfPay(r.cost, r.name)) return; L.rods.push(r.id); SFX.level(); } L.rod = r.id; save(); openLife513('mancing'); });
  FI513.raf = requestAnimationFrame(fiLoop); }
// ---------- Berkebun ----------
function lfGarden() {
  const L = LS(), now = Date.now();
  return '<div class="card small">Tanam bibit → tunggu (waktu nyata, tetap tumbuh saat game ditutup) → panen: <b>jual</b> ke pasar atau <b>pajang</b> di Kantor Pusat.</div><div class="garden">'
    + L.plots.map((p, i) => { if (i >= L.plotsOpen) return '<div class="plot lk"><span class="pi">🔒</span><button class="btn small sec" data-plot="' + i + '">Buka lahan ' + rpShort(LF.plotCost) + '</button></div>';
      if (!p) return '<div class="plot empty"><span class="pi">🟫</span><small>Lahan kosong</small><button class="btn small" data-sow="' + i + '">🌱 Tanam</button></div>';
      const pl = LF.plants.find(x => x.id === p.id), dur = pl.min * 60000, f = Math.min(1, (now - p.at) / dur), ready = f >= 1, left = Math.ceil((dur - (now - p.at)) / 60000);
      return '<div class="plot ' + (ready ? 'ready' : '') + '"><span class="pi">' + (ready ? pl.icon : f < 0.5 ? '🌱' : '🌿') + '</span><b>' + pl.name + '</b>' + (ready ? '<div class="row" style="gap:4px"><button class="btn small gold" data-harv="' + i + '">💰 Jual ' + rpShort(pl.sell) + '</button><button class="btn small sec" data-keep="' + i + '">🏺 Pajang</button></div>' : '<div class="hbar wide"><div style="width:' + Math.round(f * 100) + '%"></div></div><small>siap ± ' + left + ' menit</small>') + '</div>'; }).join('') + '</div>'
    + '<div id="seedpick" class="hidden"></div>';
}
function lfGardenBind() {
  const L = LS();
  $$('[data-plot]').forEach(b => b.onclick = () => { if (!lfPay(LF.plotCost, 'lahan baru')) return; L.plotsOpen = Math.min(LF.plots, L.plotsOpen + 1); SFX.level(); save(); openLife513('kebun'); });
  $$('[data-sow]').forEach(b => b.onclick = () => { const i = +b.dataset.sow, sp = $('#seedpick'); sp.classList.remove('hidden');
    sp.innerHTML = '<h3>Pilih bibit untuk lahan ' + (i + 1) + '</h3><div class="lfgrid">' + LF.plants.map(p => { const lk = S.level < p.lv; return '<button class="lfc seed ' + (lk ? 'lk' : '') + '" data-seed="' + p.id + '" ' + (lk || S.cash < p.seed ? 'disabled' : '') + '><span class="pi">' + p.icon + '</span><b>' + p.name + '</b><small>' + (lk ? '🔒 Lv ' + p.lv : 'Bibit ' + rpShort(p.seed) + ' · ' + p.min + ' mnt · jual ' + rpShort(p.sell)) + '</small></button>'; }).join('') + '</div>';
    $$('[data-seed]').forEach(s => s.onclick = () => { const p = LF.plants.find(x => x.id === s.dataset.seed); if (!lfPay(p.seed, 'bibit')) return; L.plots[i] = { id: p.id, at: Date.now() }; SFX.pop(); save(); openLife513('kebun'); }); sp.scrollIntoView({ block: 'nearest' }); });
  const harvest = (i, sell) => { const p = L.plots[i]; if (!p) return; const pl = LF.plants.find(x => x.id === p.id); if (Date.now() - p.at < pl.min * 60000) return; L.plots[i] = null; L.harvN++; L.harv[pl.id] = (L.harv[pl.id] || 0) + 1; if (sell) S.cash += pl.sell; else L.pajang['k_' + pl.id] = (L.pajang['k_' + pl.id] || 0) + 1; SFX.ok(); float(640, 300, sell ? '💰 +' + rp(pl.sell) : '🏺 ' + pl.name + ' dipajang', '#2e7d32'); lfAch(); openLife513('kebun'); };
  $$('[data-harv]').forEach(b => b.onclick = () => harvest(+b.dataset.harv, true)); $$('[data-keep]').forEach(b => b.onclick = () => harvest(+b.dataset.keep, false));
}
function gardenReady513() { try { const L = LS(), now = Date.now(); return L.plots.filter(p => p && now - p.at >= LF.plants.find(x => x.id === p.id).min * 60000).length; } catch (e) { return 0; } }
// ---------- Shopping (kas saja) + jalan pintas ke Toko Aset Mewah (kas + 💎) ----------
function lfShop() {
  const L = LS();
  return '<div class="card small">Barang gaya hidup dibayar <b>kas saja</b>, dipajang di Kantor Pusat & masuk koleksi. Foto katalog: produk saja, tanpa merek. Mau yang lebih mewah? <button class="btn small gold" id="lflux">🏎️ Toko Aset Mewah</button></div><div class="lfgrid">'
    + LF.items.map(it => { const has = L.items.includes(it.id); return '<div class="lfc item ' + (has ? 'got' : '') + '"><div class="lfimg cat" style="background:radial-gradient(circle at 50% 40%,#fff,' + it.bg + ')"><span>' + it.icon + '</span></div><b>' + it.name + '</b>' + (has ? '<span class="price">✅ Dimiliki</span>' : '<button class="btn small gold" data-buy="' + it.id + '" ' + (S.cash >= it.cost ? '' : 'disabled') + '>Beli ' + rpShort(it.cost) + '</button>') + '</div>'; }).join('') + '</div>';
}
function lfShopBind() { $('#lflux').onclick = () => { SFX.click(); openLux(); };
  $$('[data-buy]').forEach(b => b.onclick = () => { const L = LS(), it = LF.items.find(x => x.id === b.dataset.buy); if (!it || L.items.includes(it.id) || !lfPay(it.cost, it.name)) return; L.items.push(it.id); SFX.level(); float(640, 300, '🛍️ ' + it.name + ' milikmu!', '#7b1fa2'); lfAch(); openLife513('shop'); }); }
// ---------- Koleksi & prestasi ----------
function lfColl() {
  const L = LS(), cell = (got, icon, name, sub) => '<div class="col513 ' + (got ? '' : 'no') + '"><span>' + (got ? icon : '❔') + '</span><small>' + (got ? esc(name) : '???') + (sub ? '<br>' + sub : '') + '</small></div>';
  return '<div class="row wrap" style="gap:6px"><span class="ptag">💸 Total dibelanjakan ' + rpShort(L.spent) + '</span><span class="ptag">🏅 ' + L.ach.length + '/' + LF.ach.length + ' prestasi</span></div>'
    + '<h3>🏅 Prestasi</h3><div class="colg">' + LF.ach.map(a => cell(L.ach.includes(a.id), a.icon, a.name, a.d)).join('') + '</div>'
    + '<h3>📮 Oleh-oleh liburan</h3><div class="colg">' + LF.trips.map(t => cell(L.trips[t.id], t.souv, t.sname, t.name)).join('') + '</div>'
    + '<h3>🐟 Ensiklopedia ikan (' + lfFishSp(L) + '/' + LF.fish.filter(f => !f.junk).length + ')</h3><div class="colg">' + LF.fish.filter(f => !f.junk).map(f => cell(L.fish[f.id], f.icon, f.name, L.fish[f.id] ? '×' + L.fish[f.id] : '')).join('') + '</div>'
    + '<h3>🌱 Hasil kebun</h3><div class="colg">' + LF.plants.map(p => cell(L.harv[p.id], p.icon, p.name, L.harv[p.id] ? '×' + L.harv[p.id] : '')).join('') + '</div>';
}
// ---------- Pajangan di Kantor Pusat + tile Gaya Hidup ----------
function pajangan513() { const L = LS(), a = []; LF.trips.forEach(t => { if (L.pajang[t.id]) a.push([t.souv, t.sname]); }); LF.items.forEach(i => { if (L.items.includes(i.id)) a.push([i.icon, i.name]); });
  Object.keys(L.aq).forEach(id => { const f = LF.fish.find(x => x.id === id); if (f) a.push([f.icon, f.name + ' (akuarium ×' + L.aq[id] + ')']); }); LF.plants.forEach(p => { if (L.pajang['k_' + p.id]) a.push([p.icon, p.name + ' (pot)']); }); return a; }
const okOld513 = openKantor59;
openKantor59 = function (...a) { const r = okOld513.apply(this, a); try {
  const tiles = $('#mbox .hq59tiles'); if (tiles && !$('#mbox [data-lf513]')) { const gr = gardenReady513(), b = document.createElement('button'); b.className = 'hqt59'; b.dataset.lf513 = '1'; b.style.cssText = '--c1:#26c6da;--c2:#ff7043;--d:0s';
    b.innerHTML = '<span class="ic">🌴</span><b>Gaya Hidup</b><small>Liburan, mancing, kebun, shopping</small><em>' + (gr ? '🌾 ' + gr : 'BARU') + '</em>'; b.onclick = () => { SFX.click(); openLife513(); }; tiles.insertBefore(b, tiles.children[1] || null); }
  const pj = pajangan513(), st = $('#mbox .hq59stats'); if (st && !$('#mbox .paj513')) { const d = document.createElement('div'); d.className = 'paj513'; d.innerHTML = '<b>🏆 Pajangan Kantor</b>' + (pj.length ? pj.slice(0, 24).map(([i, n]) => '<span title="' + esc(n) + '">' + i + '</span>').join('') : '<small>Belum ada — liburan, mancing, berkebun atau shopping di 🌴 Gaya Hidup!</small>'); d.onclick = () => openLife513('koleksi'); st.after(d); }
} catch (e) { loopErr(e); } return r; };
const omOld513 = openMenu59;
openMenu59 = function (...a) { const r = omOld513.apply(this, a); try { const g = $('#mbox .m59grid'); if (g && !$('#mbox [data-lf513]')) { const b = document.createElement('button'); b.className = 'm59'; b.dataset.lf513 = '1'; const gr = gardenReady513(); b.innerHTML = '<span class="mi">🌴</span><b>Gaya Hidup</b><small>Liburan · mancing · kebun · shopping</small>' + (gr ? '<em>🌾' + gr + '</em>' : '<em>BARU</em>'); b.onclick = () => { SFX.click(); openLife513(); }; g.insertBefore(b, g.children[1] || null); } } catch (e) { loopErr(e); } return r; };
const sanOld513b = sanitize; sanitize = function (m, ...rest) { m = sanOld513b(m, ...rest); try { lfSan(m); } catch (e) { m.life513 = undefined; lfSan(m); } return m; };
window.__lf513 = { LF, openLife513, LS, lfSan, fiAction, FI513, gardenReady513, pajangan513, lfAch, tripActive513 };

// ===== V59 END =====
})();

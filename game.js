// Apotek Sehat Mart v5.2 — 2.5D canvas + akun Firebase (+failover), plain JS, tanpa build step.
// Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.
(() => {
'use strict';
const GAME_VERSION = '5.2.0';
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
const batchesFor = (p, day) => (p.cat === 'premium' || p.cat === 'inovasi') ? [] : batches(day); // Koleksi Premium mulai kosong (beli sendiri)
function freshStock(day) { const st = {}; D.products.forEach(p => st[p.id] = batchesFor(p, day)); return st; }
// ================= v5.2: CABANG, KANTOR PUSAT (KELOLA OMSET), EVENT & TENDER =================
const STORE_KEYS = ['stock', 'shelves', 'shelfCats', 'theme', 'ownedThemes', 'vehicle', 'ownedVehicles', 'spg', 'merch', 'orders', 'clean'];
const locById = id => D.locations.find(l => l.id === id);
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
  Object.keys(h.br).forEach(id => { if (!locById(id)) delete h.br[id]; });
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
const salesBonus = () => (bizLv('label') * (D.biz.find(b => b.id === 'label').sales)) + HQ().train * 0.02;
const bizLv = id => (HQ().biz[id] || 0);
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const hqRent = () => { const b = curBr(); return b && b.own ? 0 : curLoc().rent; };
const locTrafficMult = () => { const l = curLoc(), season = l.season && l.season.months.includes(new Date().getMonth() + 1) ? l.season.mult : 1; return Math.max(0.7, Math.min(1.7, l.foot / 55)) * (1 + 0.08 * brLv('fas')) * season; };

// ---------- biaya & slot cabang ----------
const branchesOpen = () => Object.keys(HQ().br).filter(id => id !== 'pusat');
const branchSlots = () => D.branchRules.baseSlots + (hasPass() ? 1 : 0) + HQ().slotsBought;
const locMinLevel = l => Math.max(6, l.minLevel - (hasPass() ? D.branchRules.passLevelDiscount : 0));
function locCost(l) {
  const open = branchesOpen().map(locById);
  if (l.dia) return Math.round(l.dia * (1 + 0.25 * open.filter(x => x.dia).length));
  return Math.round(l.cost * (1 + D.branchRules.costStep * open.filter(x => x.cost).length) / 100000) * 100000;
}
const upCost = (k, lv) => Math.round(D.brUpgrades.find(u => u.id === k).base * (1 + 0.9 * lv) / 50000) * 50000;
const buildingPrice = l => l.rent * D.branchRules.buyoutMonths;
function openBranchNow(id, dia) {
  const l = locById(id), H = HQ(), cost = dia ? 0 : locCost(l);
  H.br[id] = newBr({ tier: 'junior', name: pick(D.mgrNames) }, S.day, dia ? Math.round(locCost(l) * D.diamond.exchangeValue * 0.5) : cashCost(cost));
  H.stores[id] = newStore(); ensureAllStocks(S); float(640, 300, `🏬 Cabang ${l.city} dibuka!`, '#1565c0'); SFX.level(); checkAch();
}
function newStore() { const st = { stock: freshStock(S.day), shelves: 4, shelfCats: D.shelfOrder.slice(), theme: 'standar', ownedThemes: ['standar'], vehicle: null, ownedVehicles: [], spg: [], merch: [], orders: [], clean: 100 }; return st; }
function switchStore(id) {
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
    if (id === H.cur || !H.br[id].open) return; const r = storeSim(id);
    S.cash += r.profit; brRecord(id, r.rev, r.profit); plAdd('rev', 'Cabang (otomatis)', r.rev); plAdd('exp', 'HPP cabang', r.rev - r.gross); plAdd('exp', 'Sewa & gaji cabang', r.rent + r.sal);
    rep.lines.push(`${locById(id).icon} ${locById(id).city}${id === 'pusat' ? ' (pusat, ditinggal)' : ''}: omset ${rpShort(r.rev)} · laba ${r.profit >= 0 ? '' : '−'}${rpShort(Math.abs(r.profit))}${r.noMgr ? ' ⚠️ tanpa manajer' : ''}`); rep.passive += r.profit;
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
  brRecord(H.cur, day.income, prof); plAdd('rev', 'Penjualan toko', day.income); plAdd('exp', 'Stok toko', day.spent); plAdd('exp', 'Operasional & sewa', ops); plAdd('exp', 'Gaji', wages);
  if (prof > 0 && H.cur !== 'pusat') H.weekly.cnt.branchDay++;
  passiveDay(rep, false);
  // tender
  H.tenders = H.tenders.filter(t => { if (S.day > t.due) { changeRep(-D.tenderRules.repFail); rep.lines.push(`📦 Tender ${esc(t.client)} GAGAL (lewat tenggat) · reputasi −${D.tenderRules.repFail}`); return false; } return true; });
  if (!H.fx.slow.length) {} 
  // neg cash
  if (S.cash < 0) { H.neg++; if (H.neg >= D.loanRules.negDaysLimit) { H.neg = 0; changeRep(-D.loanRules.penaltyRep); rep.lines.push(`📞 Penagih utang datang! Kas negatif ${D.loanRules.negDaysLimit} hari → reputasi −${D.loanRules.penaltyRep}`); } else rep.lines.push(`⚠️ Kas negatif (${H.neg}/${D.loanRules.negDaysLimit} hari)`); } else H.neg = 0;
  // tujuan mingguan
  H.weekly.goals.forEach(g => { if (!g.done && weeklyProg(g) >= g.n) { g.done = true; S.cash += g.reward.cash || 0; if (g.reward.xp) addXP(g.reward.xp); if (g.reward.rep) changeRep(g.reward.rep); plAdd('rev', 'Hadiah tujuan mingguan', g.reward.cash || 0); rep.lines.push(`🎯 Tujuan mingguan selesai: ${g.text} → +${rp(g.reward.cash || 0)}`); SFX.level(); } });
  const net = invValue();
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
  const H = HQ(); if (H.startDay === S.day) return; H.startDay = S.day; rollWeekly();
  if (S.day >= 4 && H.tenders.length < D.tenderRules.maxActive && S.day - H.tenderLast >= 4 && Math.random() < 0.5) { H.tenderLast = S.day; return tenderOffer(); }
  if (S.day >= 3 && !H.evt.pending && S.day - H.evt.lastDay >= 2 && Math.random() < 0.45) { const e = pickEvent(); if (e) { H.evt.pending = e.id; H.evt.lastDay = S.day; showEvent(); } }
}

// ---------- EVENT ACAK ----------
const hasExpired = () => D.products.some(p => expiredQty(p.id) > 0);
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
function sellRisky() { const H = HQ(); let tot = 0; D.invest.filter(i => i.riskN >= 3).forEach(i => { const p = H.inv.pos[i.id]; if (!p || !p.u) return; const v = Math.round(p.u * H.inv.px[i.id] * (1 - D.investRules.fee)); tot += v; plAdd(v - p.cost >= 0 ? 'rev' : 'exp', 'Investasi (realisasi)', Math.abs(v - p.cost)); S.cash += v; delete H.inv.pos[i.id]; }); return tot; }
function pickEvent() { const pool = EVENTS.filter(e => !e.need || e.need()); const bag = pool.flatMap(e => Array(e.w).fill(e)); return pick(bag); }
function showEvent() {
  const H = HQ(), e = EVENTS.find(x => x.id === H.evt.pending); if (!e) { H.evt.pending = null; return; }
  modal(`<h2>${e.icon} ${e.title}</h2><div class="card">${e.text}</div><div class="grid">${e.ch.map((c, i) => `<button class="opt evc" data-ev="${i}" ${c.cost && S.cash < c.cost ? 'disabled' : ''}><b>${c.label}</b>${c.cost ? ` <span class="price">${rp(c.cost)}</span>` : ''}<br><span class="muted">${c.desc}</span></button>`).join('')}</div><div class="muted" style="font-size:13px">Pilihan ini memengaruhi beberapa hari ke depan.</div>`);
  $$('[data-ev]').forEach(b => b.onclick = () => { const c = e.ch[+b.dataset.ev]; if (c.cost) { if (S.cash < c.cost) return SFX.err(); S.cash -= c.cost; plAdd('exp', 'Denda & event', c.cost); }
    const res = c.fn(); H.evt.pending = null; H.evt.log.unshift({ day: S.day, icon: e.icon, title: e.title, pick: c.label, res }); H.evt.log = H.evt.log.slice(0, 8); SFX.ok(); save();
    modal(`<h2>${e.icon} ${e.title}</h2><div class="card"><b>Kamu memilih:</b> ${c.label}<br>${res}</div><div class="row end"><button class="btn" id="x">Lanjut</button></div>`); bindClose(); });
}
// ---------- TENDER ----------
function tenderOffer() {
  const H = HQ(), pool = D.products.filter(p => ['obat', 'vitamin', 'perawatan', 'alkes', 'minuman', 'makanan', 'bayi', 'sanitasi'].includes(p.cat) && p.sell <= 160000 && unlockedCats().includes(p.cat));
  if (pool.length < 3) return; const items = {}; shuffle(pool).slice(0, 3).forEach(p => items[p.id] = rint(10, 28));
  const val = Object.entries(items).reduce((a, [id, n]) => a + prodById[id].sell * n, 0), t = { id: 't' + S.day + rint(10, 99), client: pick(D.tenderClients), items, due: S.day + D.tenderRules.daysLimit, reward: Math.round(val * D.tenderRules.markup / 10000) * 10000 };
  modal(`<h2>📦 Tender Baru!</h2><div class="card"><b>${esc(t.client)}</b> membuka tender pengadaan:<ul>${Object.entries(items).map(([id, n]) => `<li>${prodById[id].name} × <b>${n}</b></li>`).join('')}</ul>Tenggat: <b>hari ${t.due}</b> (${D.tenderRules.daysLimit} hari) · Hadiah <b class="price">${rp(t.reward)}</b> (×${D.tenderRules.markup} harga jual) + reputasi +${D.tenderRules.repWin}. Gagal = reputasi −${D.tenderRules.repFail}.</div>
    <div class="row end"><button class="btn sec" id="no">Tolak</button><button class="btn gold" id="yes">Ambil tender</button></div>`);
  $('#yes').onclick = () => { H.tenders.push(t); SFX.ok(); save(); closeModal(); }; $('#no').onclick = closeModal;
}
function tenderCan(t) { return Object.entries(t.items).every(([id, n]) => qty(id) - expiredQty(id) >= n); }

// ---------- NET WORTH ----------
function netWorth() {
  const H = HQ(), parts = {};
  parts.Kas = S.cash; parts.Investasi = Math.round(invValue());
  parts['Bisnis sampingan'] = D.biz.reduce((a, d) => { const lv = bizLv(d.id); return a + (lv ? Math.round((d.cost || d.dia * D.diamond.exchangeValue) * (1 + 0.5 * (lv - 1)) * D.bizSellBack) : 0); }, 0);
  parts.Gedung = Object.values(H.assets).reduce((a, x) => a + x.v, 0);
  parts['Gaya hidup'] = Math.round(H.life.reduce((a, id) => { const x = D.lifestyle.find(l => l.id === id); return a + (x.price || x.dia * D.diamond.exchangeValue) * D.lifeValue; }, 0));
  parts.Cabang = Math.round(Object.entries(H.br).reduce((a, [id, b]) => a + b.invested * 0.6, 0));
  const stockOf = st => D.products.reduce((a, p) => a + ((st[p.id] || []).reduce((s, b) => s + b.q, 0)) * p.buy, 0);
  parts.Stok = Math.round(stockOf(S.stock) + Object.values(H.stores).reduce((a, s) => a + stockOf(s.stock), 0));
  parts['Pinjaman'] = -Object.values(H.loans).reduce((a, v) => a + v, 0);
  return { total: Object.values(parts).reduce((a, v) => a + v, 0), parts };
}
const prestige = () => HQ().life.reduce((a, id) => a + D.lifestyle.find(l => l.id === id).pres, 0);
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
      status = `<div>Omset hari ini <b>${rpShort(st.dO)}</b> · bulan ini <b>${rpShort(st.mO)}</b> · total ${rpShort(st.tO)}<br>Laba hari ini <b style="color:${st.dP >= 0 ? '#0b7a5a' : '#d84343'}">${sgn(st.dP)}</b> · bulan ini <b style="color:${st.mP >= 0 ? '#0b7a5a' : '#d84343'}">${sgn(st.mP)}</b> · total ${sgn(st.tP)}</div>
        <div class="muted">👤 ${mg ? esc(b.mgr.name) + ' (' + mg.name.replace('Apoteker Manajer ', '') + ')' : l.id === H.cur ? 'kamu yang jaga (tanpa manajer — pasang manajer agar tetap untung saat ditinggal)' : '<b style="color:#d84343">Tanpa manajer (performa 50%)</b>'}${b.own ? ' · 🏢 gedung milik sendiri' : ''}${sim ? ` · perkiraan pasif ±${sgn(sim.profit)}/hari` : ' · <b>sedang kamu mainkan</b>'}</div>
        <div class="row" style="margin-top:6px"><button class="btn small ${sel ? '' : 'sec'}" data-a="sel" data-v="${l.id}">⚙️ Kelola</button>${l.id === H.cur ? '<span class="ptag ok">📍 SEDANG DIMAINKAN</span>' : `<button class="btn small gold" data-a="play" data-v="${l.id}">🎮 Main di sini</button><span class="muted" style="font-size:12px">(otomatis bila ditinggal)</span>`}</div>`;
    } else if (S.level < lvReq) status = `<span class="muted">🔒 Buka di Level ${lvReq}${hasPass() ? '' : ' (Paket Pionir 400💎: −4 level)'}</span>`;
    else if (branchesOpen().length >= branchSlots()) status = `<span class="muted">🔒 Slot cabang penuh (${branchesOpen().length}/${branchSlots()}). Beli slot 💎 di bawah.</span>`;
    else { const c = locCost(l); if (l.dia) { pays['open_' + l.id] = { dia: c, ok: () => openBranchNow(l.id, true) }; status = `<span class="ptag">💎 PREMIUM</span> ${diaBtn('open_' + l.id, c)}`; } else { pays['open_' + l.id] = { cost: c, ok: () => openBranchNow(l.id, false) }; status = payBtns('open_' + l.id, c); } }
    return `<div class="card brc ${l.premium ? 'prem' : ''} ${sel ? 'sel' : ''}"><div class="row between"><b>${l.icon} ${l.name}</b>${l.premium ? '<span class="ptag">💎 PREMIUM</span>' : ''}</div><div class="muted" style="font-size:13px">${l.desc}</div><div style="font-size:13px;margin:4px 0">${traits}</div>${status}</div>`;
  }).join('');
}
function hqBranchDetail(pays) {
  const H = HQ(), id = hqSel, l = id && locById(id), b = l && H.br[id]; if (!b) return '';
  const ups = D.brUpgrades.map(u => { const lv = b.up[u.id], c = lv < D.brMaxLv ? upCost(u.id, lv) : 0; if (c) pays['up_' + u.id] = { cost: c, ok: () => { b.up[u.id]++; b.invested += cashCost(c); } };
    return `<div class="card row"><span style="font-size:28px">${u.icon}</span><div style="flex:1"><b>${u.name}</b> <span class="muted">Lv ${lv}/${D.brMaxLv}</span><br><span class="muted" style="font-size:13px">${u.desc}</span></div>${c ? payBtns('up_' + u.id, c) : '<span class="price">✅ Maks</span>'}</div>`; }).join('');
  const mg = b.mgr, opts = D.managers.map(m => { const cur = mg && mg.tier === m.id; pays['mg_' + m.id] = m.dia ? { dia: m.dia, ok: () => { b.mgr = { tier: m.id, name: pick(D.mgrNames) }; } } : { cost: m.hire, ok: () => { b.mgr = { tier: m.id, name: pick(D.mgrNames) }; } };
    return `<div class="card row ${m.dia ? 'prem' : ''}"><div style="flex:1"><b>${m.name}</b> ${m.dia ? '<span class="ptag">💎 EKSKLUSIF</span>' : ''} ${cur ? '<span class="ptag ok">BERTUGAS</span>' : ''}<br><span class="muted" style="font-size:13px">Performa ×${m.skill} · ${m.salary ? 'gaji ' + rp(m.salary) + '/hari' : 'tanpa gaji'} · ${m.desc}</span></div>${cur ? '' : m.dia ? diaBtn('mg_' + m.id, m.dia) : payBtns('mg_' + m.id, m.hire)}</div>`; }).join('');
  let bld = ''; if (id !== 'pusat' || true) { const pr = buildingPrice(l); pays['own_' + id] = { cost: pr, ok: () => { H.assets[id] = { v: pr }; b.own = true; b.invested += cashCost(pr); } };
    bld = b.own ? `<div class="card row"><div style="flex:1">🏢 <b>Gedung milik sendiri</b> — tidak bayar sewa ${rp(l.rent)}/hari. Nilai ${rp(H.assets[id] ? H.assets[id].v : 0)}.</div><button class="btn sec small" data-a="sellBld" data-v="${id}">Jual gedung (${Math.round(D.branchRules.sellBuilding * 100)}%)</button></div>`
      : `<div class="card row"><div style="flex:1">🏢 <b>Beli gedung</b> — berhenti bayar sewa ${rp(l.rent)}/hari; gedung naik nilai tiap hari & masuk kekayaan.</div>${payBtns('own_' + id, pr)}</div>`; }
  const sim = id !== H.cur ? storeSim(id) : null;
  return `<div class="card prem"><h3 style="margin:0 0 6px">⚙️ Kelola ${l.icon} ${l.name}</h3>${sim ? `<div class="muted">Simulasi 1 hari (otomatis): ±${sim.cust} pelanggan · omset ${rpShort(sim.rev)} · sewa ${rpShort(sim.rent)} · gaji ${rpShort(sim.sal)} → <b>laba ±${sgn(sim.profit)}</b></div>` : ''}
    <h4 style="margin:8px 0 2px">Upgrade cabang</h4>${ups}<h4 style="margin:8px 0 2px">Manajer</h4>${opts}${bld}</div>`;
}
function openHQ(tab = 'ringkas', sel = null) {
  const H = HQ(); hqTab = tab; if (sel !== undefined && sel !== null) hqSel = sel; else if (tab !== 'cabang') hqSel = null;
  const pays = {}; let body = '';
  const tabs = [['ringkas', '📊 Ringkasan'], ['cabang', '🗺️ Cabang'], ['invest', '📈 Investasi'], ['bisnis', '🏭 Bisnis'], ['program', '📣 Program'], ['uang', '💰 Pinjaman & Aset'], ['event', '🎪 Event & Tender']];
  const nw = netWorth(), rep = pays;
  if (tab === 'ringkas') {
    const parts = Object.entries(nw.parts).filter(([, v]) => v);
    body = `<div class="row top" style="gap:14px"><div class="card center" style="flex:1"><div class="muted">Kekayaan bersih pemilik</div><div style="font-size:34px;font-weight:900;color:#0b7a5a">${rp(nw.total)}</div><span class="ptag">${prestigeTitle()}</span> <span class="muted">· prestise ${prestige()}</span>
        <div class="muted" style="font-size:12px;text-align:left;margin-top:6px">${parts.map(([k, v]) => `${k}: <b>${sgn(v)}</b>`).join(' · ')}</div></div>
      <div class="card" style="flex:1"><b>🧑‍🤝‍🧑 Moral karyawan</b> ${H.morale}/100<div class="hbar wide"><div style="width:${H.morale}%"></div></div><span class="muted" style="font-size:12px">Memengaruhi kesabaran pelanggan & performa cabang (moral turun 3/hari).</span>
        <div style="margin-top:6px"><b>📣 Efek aktif</b>: ${[...H.fx.traffic.map(f => `🚶${pct(f.v)} ${f.left}h`), ...H.fx.patience.map(f => `😌${pct(f.v)} ${f.left}h`), ...H.fx.cost.map(f => `💸${pct(f.v)} ${f.left}h`), ...H.fx.slow.map(f => `🐌 ${f.left}h`)].join(' · ') || '<span class="muted">tidak ada</span>'}</div></div></div>
      <div class="row top" style="gap:14px">${plTable(H.pl.cur, `📒 Laba-rugi bulan game ke-${H.pl.m} (30 hari)`)}${plTable(H.pl.prev, '📒 Bulan sebelumnya')}</div>
      <p class="muted" style="font-size:13px">💡 Ide: cabang & bisnis menghasilkan kas pasif tiap hari; investasi menumbuhkan uang menganggur (dengan risiko); program marketing/CSR/R&D memperkuat toko. Lokasi, slot & fitur eksklusif <b>💎</b> jauh lebih hemat daripada kas.</p>`;
  } else if (tab === 'cabang') {
    const slotN = H.slotsBought, nextSlot = D.branchRules.slotDia[slotN];
    if (nextSlot) pays.slot = { dia: nextSlot, ok: () => { H.slotsBought++; } };
    body = `${hqMap()}<div class="row"><span class="pill dark" style="margin-left:0">Slot cabang ${branchesOpen().length}/${branchSlots()}${hasPass() ? ' (termasuk bonus Paket Pionir)' : ''}</span>${nextSlot ? `<span class="muted">Slot tambahan:</span> ${diaBtn('slot', nextSlot)}` : '<span class="muted">Slot maksimal tercapai.</span>'}${hasPass() ? '' : '<span class="muted" style="font-size:12px">Paket Pionir 💎400 (menu Fitur Khusus): buka cabang lebih awal + 1 slot gratis.</span>'}</div>
      ${hqSel ? hqBranchDetail(pays) : ''}<div class="grid">${hqBranchCards(pays)}</div>
      <div class="muted" style="font-size:13px">Cabang yang tidak kamu mainkan berjalan <b>otomatis</b> tiap hari game (dan ±1 hari per 10 menit saat offline, maks 6). Pindah cabang bisa di awal hari / saat tutup toko; stok, rak & staf tiap cabang terpisah.</div>`;
  } else if (tab === 'invest') {
    const cap = i => (i.id === 'depo' ? D.investRules.depoCap : D.investRules.capBase + D.investRules.capPerLevel * S.level);
    body = `<div class="demo">⚠️ Pasar FIKTIF & hanya permainan — bukan saran investasi. Harga berubah tiap hari game. Biaya jual/beli ${D.investRules.fee * 100}%. Batas per instrumen mengikuti levelmu.</div><div class="grid">${D.invest.map(i => {
      const px = H.inv.px[i.id], hist = H.inv.hist[i.id], chg = hist.length > 1 ? px / hist[hist.length - 2] - 1 : 0, pos = H.inv.pos[i.id] || { u: 0, cost: 0 }, val = pos.u * px, gain = val - pos.cost;
      return `<div class="card"><div class="row between"><b>${i.icon} ${i.name}</b><span class="ptag ${i.riskN <= 2 ? 'ok' : ''}">${i.risk}</span></div><div class="muted" style="font-size:13px">${i.desc}</div>
        <div class="row between"><div>Harga <b>${rp(px)}</b> <span style="color:${chg >= 0 ? '#2e7d32' : '#c62828'}">${pct(chg)}</span></div>${spark(hist)}</div>
        <div style="font-size:13px">Punya: <b>${rpShort(val)}</b>${pos.u ? ` · modal ${rpShort(pos.cost)} · <b style="color:${gain >= 0 ? '#2e7d32' : '#c62828'}">${gain >= 0 ? 'untung' : 'rugi'} ${rpShort(Math.abs(gain))}</b>` : ''} <span class="muted">(batas ${rpShort(cap(i))})</span></div>
        <div class="row"><button class="btn small" data-a="invBuy" data-v="${i.id}|1000000" ${S.cash < 1000000 ? 'disabled' : ''}>Beli 1jt</button><button class="btn small" data-a="invBuy" data-v="${i.id}|5000000" ${S.cash < 5000000 ? 'disabled' : ''}>5jt</button><button class="btn small" data-a="invBuy" data-v="${i.id}|20000000" ${S.cash < 20000000 ? 'disabled' : ''}>20jt</button>
        <button class="btn small sec" data-a="invSell" data-v="${i.id}|0.5" ${pos.u ? '' : 'disabled'}>Jual ½</button><button class="btn small sec" data-a="invSell" data-v="${i.id}|1" ${pos.u ? '' : 'disabled'}>Jual semua</button></div></div>`; }).join('')}</div>`;
  } else if (tab === 'bisnis') {
    body = `<p class="muted">Bisnis sampingan menghasilkan kas pasif tiap hari (acak ±25%), tapi punya biaya operasional & risiko insiden. Naikkan level untuk pendapatan lebih besar.</p><div class="grid">${D.biz.map(d => {
      const lv = bizLv(d.id), locked = S.level < d.minLevel, price = d.cost || 0, upc = d.cost ? Math.round(d.cost * D.bizUpMult * (lv) / 100000) * 100000 : 0;
      const next = lv < 3 ? (lv ? (d.cost ? upc : d.dia * 2) : (d.cost || d.dia)) : 0, key = lv ? 'bu_' + d.id : 'bb_' + d.id;
      if (next) pays[key] = d.cost ? { cost: next, ok: () => { H.biz[d.id] = lv + 1; } } : { dia: lv ? Math.round(d.dia * 0.8) : d.dia, ok: () => { H.biz[d.id] = lv + 1; } };
      const est = lv ? d.inc * D.bizMult[lv - 1] * (d.rep ? 0.7 + S.rep / 100 * 0.6 : 1) - d.upkeep * (1 + 0.3 * (lv - 1)) : d.inc * 1 - d.upkeep;
      return `<div class="card ${d.exclusive ? 'prem' : ''}"><div class="row between"><b>${d.icon} ${d.name}</b>${d.exclusive ? '<span class="ptag">💎 EKSKLUSIF</span>' : ''}${lv ? `<span class="ptag ok">Lv ${lv}/3</span>` : ''}</div><div class="muted" style="font-size:13px">${d.desc}</div>
        <div style="font-size:13px">${d.inc ? `Pendapatan ±${rpShort(d.inc * D.bizMult[Math.max(0, lv - 1)])}/hr · ` : ''}biaya ${rpShort(d.upkeep)}/hr${d.risk ? ` · risiko insiden ${Math.round(d.risk * 100)}%/hr` : ''}${d.inc && !lv ? ` → bersih ±${rpShort(est)}/hr` : ''}${lv && d.inc ? ` → bersih ±${rpShort(est)}/hr` : ''}</div>
        <div class="row">${locked ? `<span class="muted">🔒 Level ${d.minLevel}</span>` : next ? (d.cost ? payBtns(key, next, lv ? '⬆️ ' : 'Beli ') : diaBtn(key, lv ? Math.round(d.dia * 0.8) : d.dia)) : '<span class="price">✅ Level maksimal</span>'}${lv ? `<button class="btn sec small" data-a="bizSell" data-v="${d.id}">Jual (${Math.round(D.bizSellBack * 100)}%)</button>` : ''}</div></div>`; }).join('')}</div>`;
  } else if (tab === 'program') {
    const lab = bizLv('lab') > 0, cur = H.rnd.cur;
    body = `<h3>📣 Marketing</h3><div class="grid">${D.marketing.map(m => { const on = H.fx.traffic.find(f => f.tag === 'mkt_' + m.id); return `<div class="card row"><span style="font-size:30px">${m.icon}</span><div style="flex:1"><b>${m.name}</b> ${on ? `<span class="ptag ok">aktif ${on.left} hari</span>` : ''}<br><span class="muted" style="font-size:13px">${m.desc}</span></div><button class="btn small" data-a="mkt" data-v="${m.id}" ${S.cash < m.cost ? 'disabled' : ''}>${rpShort(m.cost)}</button></div>`; }).join('')}</div><div class="muted" style="font-size:12px">Total bonus marketing dibatasi +${D.marketingCap * 100}%.</div>
      <h3>🤲 CSR — reputasi & citra</h3><div class="grid">${D.csr.map(c => { const left = (H.csrAt[c.id] || -99) + c.cd - S.day; return `<div class="card row"><span style="font-size:30px">${c.icon}</span><div style="flex:1"><b>${c.name}</b><br><span class="muted" style="font-size:13px">Reputasi +${c.rep} · +${c.xp} XP · jeda ${c.cd} hari</span></div><button class="btn small" data-a="csr" data-v="${c.id}" ${S.cash < c.cost || left > 0 ? 'disabled' : ''}>${left > 0 ? left + ' hr lagi' : rpShort(c.cost)}</button></div>`; }).join('')}</div>
      <h3>🧑‍🤝‍🧑 Karyawan (moral ${H.morale}/100 · pelatihan ${H.train}/5)</h3><div class="grid">${D.staffProg.map(c => `<div class="card row"><span style="font-size:30px">${c.icon}</span><div style="flex:1"><b>${c.name}</b><br><span class="muted" style="font-size:13px">${c.desc}</span></div><button class="btn small" data-a="staff" data-v="${c.id}" ${S.cash < c.cost || (c.train && H.train >= 5) ? 'disabled' : ''}>${rpShort(c.cost)}</button></div>`).join('')}</div>
      <h3>🔬 R&D — produk eksklusif ${lab ? '<span class="ptag ok">Lab: riset −35% waktu</span>' : ''}</h3>${cur ? `<div class="card prem"><b>Sedang riset: ${D.rnd.find(r => r.id === cur.id).name}</b> — sisa ${cur.left} hari <button class="btn gold small" data-a="rndFast" data-v="1" ${S.diamonds < diaDisc(D.rndFast.dia * cur.left) ? 'disabled' : ''}>⚡ Riset kilat 💎 ${diaDisc(D.rndFast.dia * cur.left)}</button></div>` : ''}<div class="grid">${D.rnd.map(r => { const done = H.rnd.done.includes(r.id), days = Math.max(1, Math.round(r.days * (lab ? 1 - D.rndFast.labCut : 1))), need = r.lab && !lab;
      return `<div class="card ${done ? 'got' : ''}"><b>${r.name}</b> ${done ? '<span class="ptag ok">SELESAI</span>' : ''}<br><span class="muted" style="font-size:13px">Membuka: ${r.products.map(id => D.rndProducts.find(p => p.id === id).name).join(', ')} · ${days} hari${r.lab ? ' · butuh Laboratorium' : ''}</span>
        ${done ? '' : `<div class="row"><button class="btn small" data-a="rnd" data-v="${r.id}" ${S.cash < r.cost || cur || need ? 'disabled' : ''}>${need ? '🔒 Butuh Lab' : rpShort(r.cost)}</button></div>`}</div>`; }).join('')}</div>
      <div class="muted" style="font-size:13px">Produk Inovasi: pasang kategorinya di rak lewat Upgrade → Atur Rak. Margin ±45% (lebih tinggi dari produk biasa).</div>`;
  } else if (tab === 'uang') {
    const nwv = nw.total;
    body = `<h3>🏦 Pinjaman — ekspansi lebih cepat, ada bunganya</h3><div class="grid">${D.loans.map(L => { const pr = H.loans[L.id] || 0, room = Math.max(0, L.max - pr), locked = S.level < L.minLevel, rate = L.rate * (vipOn() ? 1 - D.loanRules.primeDiscount : 1);
      return `<div class="card"><b>${L.icon} ${L.name}</b><br><span class="muted" style="font-size:13px">${L.desc}${vipOn() ? ' (Prime: −25% bunga)' : ''}</span><div style="font-size:13px">Pinjaman: <b>${rp(pr)}</b> · bunga/hari ${rp(Math.round(pr * rate))} · plafon sisa ${rpShort(room)}</div>
        <div class="row">${locked ? `<span class="muted">🔒 Level ${L.minLevel}</span>` : `<button class="btn small" data-a="loan" data-v="${L.id}|10000000" ${room < 10000000 ? 'disabled' : ''}>Pinjam 10jt</button><button class="btn small" data-a="loan" data-v="${L.id}|${room}" ${room < 1000000 ? 'disabled' : ''}>Maks (${rpShort(room)})</button>`}<button class="btn sec small" data-a="repay" data-v="${L.id}|10000000" ${pr && S.cash >= Math.min(pr, 10000000) ? '' : 'disabled'}>Bayar 10jt</button><button class="btn sec small" data-a="repay" data-v="${L.id}|${pr}" ${pr && S.cash >= pr ? '' : 'disabled'}>Lunasi</button></div></div>`; }).join('')}</div>
      <div class="muted" style="font-size:13px">⚠️ Kas negatif ${D.loanRules.negDaysLimit} hari berturut-turut → penagih utang datang (reputasi −${D.loanRules.penaltyRep}). Bunga dipotong otomatis tiap hari.</div>
      <h3>🏢 Aset — gedung</h3><div class="grid">${Object.keys(H.br).map(id => { const l = locById(id), b = H.br[id], pr = buildingPrice(l); pays['asset_' + id] = { cost: pr, ok: () => { H.assets[id] = { v: pr }; b.own = true; b.invested += cashCost(pr); } };
      return `<div class="card row"><div style="flex:1"><b>${l.icon} Gedung ${l.name}</b><br><span class="muted" style="font-size:13px">${b.own ? `Milik sendiri · nilai ${rp(H.assets[id].v)} (+${D.assetRules.appreciation * 100}%/hari)` : `Sewa ${rp(l.rent)}/hari → harga beli ${rp(pr)}`}</span></div>${b.own ? `<button class="btn sec small" data-a="sellBld" data-v="${id}">Jual</button>` : payBtns('asset_' + id, pr)}</div>`; }).join('')}</div>
      <h3>👑 Gaya hidup & koleksi — prestise <span class="ptag">${prestigeTitle()} · ${prestige()}</span></h3><div class="muted" style="font-size:13px">Barang gaya hidup menaikkan prestise tapi menyusut: hanya dihitung ${D.lifeValue * 100}% di kekayaan bersih.</div><div class="grid">${D.lifestyle.map(x => { const own = H.life.includes(x.id); if (!own) pays['life_' + x.id] = x.dia ? { dia: x.dia, ok: () => { H.life.push(x.id); } } : { cost: x.price, ok: () => { H.life.push(x.id); } };
      return `<div class="card row ${x.dia ? 'prem' : ''}"><span style="font-size:32px">${x.icon}</span><div style="flex:1"><b>${x.name}</b> ${x.dia ? '<span class="ptag">💎 EKSKLUSIF</span>' : ''}<br><span class="muted" style="font-size:13px">Prestise +${x.pres}</span></div>${own ? '<span class="price">✅ Dimiliki</span>' : x.dia ? diaBtn('life_' + x.id, x.dia) : payBtns('life_' + x.id, x.price)}</div>`; }).join('')}</div>`;
  } else {
    const pend = H.evt.pending;
    body = `${pend ? `<div class="demo">📣 Ada event menunggu keputusan! <button class="btn small gold" data-a="showEvt" data-v="1">Putuskan</button></div>` : ''}
      <h3>🎯 Tujuan mingguan (minggu ${H.weekly.wk})</h3><div class="grid">${H.weekly.goals.map(g => { const p = Math.min(g.n, weeklyProg(g)); return `<div class="card ${g.done ? 'got' : ''}"><b>${g.done ? '✅' : '⬜'} ${g.text}</b><div class="hbar wide"><div style="width:${p / g.n * 100}%"></div></div><span class="muted" style="font-size:13px">${key52(g, p)} · hadiah ${rpShort(g.reward.cash || 0)}${g.reward.rep ? ' + rep' : ''}</span></div>`; }).join('') || '<span class="muted">Mulai hari baru untuk mendapat tujuan.</span>'}</div>
      <h3>📦 Tender & pesanan massal</h3>${H.tenders.length ? `<div class="grid">${H.tenders.map(t => { const can = tenderCan(t); return `<div class="card"><b>${esc(t.client)}</b> <span class="muted">· tenggat hari ${t.due}</span><ul style="margin:4px 0">${Object.entries(t.items).map(([id, n]) => `<li>${prodById[id].name} × ${n} <span class="muted">(stok ${Math.max(0, qty(id) - expiredQty(id))})</span></li>`).join('')}</ul><div class="row between"><b class="price">${rp(t.reward)}</b><button class="btn small gold" data-a="tender" data-v="${t.id}" ${can ? '' : 'disabled'}>${can ? '🚚 Kirim dari stok toko ini' : 'Stok kurang'}</button></div></div>`; }).join('')}</div>` : '<div class="muted">Belum ada tender aktif. Tender baru datang tiap ±4–8 hari.</div>'}
      <h3>🗞️ Kejadian terakhir</h3>${H.evt.log.length ? H.evt.log.map(l => `<div class="card small">${l.icon} <b>Hari ${l.day}: ${l.title}</b> — ${esc(l.pick)}<br><span class="muted">${l.res}</span></div>`).join('') : '<div class="muted">Belum ada kejadian.</div>'}`;
  }
  modal(`<h2>🏛️ Kantor Pusat <span class="muted" style="font-size:14px">· ${curLoc().icon} ${curLoc().name} · 💰 ${rp(S.cash)} · 💎 ${S.diamonds.toLocaleString('id-ID')}</span></h2><div class="tabs wrap">${tabs.map(([k, l]) => `<button class="btn small ${tab === k ? '' : 'sec'}" data-hq="${k}">${l}${k === 'event' && (H.evt.pending || H.tenders.length) ? ' •' : ''}</button>`).join('')}</div>${body}<div class="row end">${closeBtn()}</div>`, true);
  $$('[data-hq]').forEach(b => b.onclick = () => openHQ(b.dataset.hq, null));
  $$('[data-bp]').forEach(g => g.onclick = () => { hqSel = H.br[g.dataset.bp] ? g.dataset.bp : null; openHQ('cabang', hqSel); });
  Object.values(pays).forEach(h => h.after = () => openHQ(hqTab, hqSel)); bindPay(pays);
  $$('[data-a]').forEach(b => b.onclick = () => { const r = HQACT[b.dataset.a](...(b.dataset.v || '').split('|')); if (r === 'noreload') return; save(); if (S.hq) openHQ(hqTab, hqSel); });
  bindClose();
}
const key52 = (g, p) => g.key === 'omset' ? `${rpShort(p)} / ${rpShort(g.n)}` : `${p} / ${g.n}`;
const HQACT = {
  sel: id => { hqSel = hqSel === id ? null : id; },
  play: id => { if (switchStore(id)) { closeModal(); return 'noreload'; } return 'noreload'; },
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
  showEvt: () => { showEvent(); return 'noreload'; }
};

function defaultState() {
  return { v: 5, sv: '5.2', cash: 1500000, diamonds: D.startDiamonds ?? 5, xp: 0, level: 1, rep: 50, day: 1, shelves: 4,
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
    hq: defaultHQ() };
}
function sanitize(m) {
  m.hq = sanitizeHQ(m.hq); syncRnd(m);
  D.products.forEach(p => { if (!Array.isArray(m.stock[p.id])) m.stock[p.id] = batchesFor(p, m.day); });
  m.ownedThemes = (m.ownedThemes || ['standar']).filter(t => D.themes.some(x => x.id === t)); if (!m.ownedThemes.includes('standar')) m.ownedThemes.unshift('standar');
  if (!m.ownedThemes.includes(m.theme)) m.theme = 'standar';
  m.ownedVehicles = (m.ownedVehicles || []).filter(v => D.vehicles.some(x => x.id === v)); if (!m.ownedVehicles.includes(m.vehicle)) m.vehicle = null;
  m.shelves = Math.min(10, Math.max(4, m.shelves || 4));
  const d0 = defaultState(); m.stats = Object.assign(d0.stats, m.stats || {}); m.login = Object.assign(d0.login, m.login || {});
  m.spg = (m.spg || []).filter(x => D.spgRoles.some(r => r.id === x.role)); m.merch = (m.merch || []).filter(id => D.merch.some(x => x.id === id));
  m.reviews = (m.reviews || []).map((r, i) => Object.assign({ id: 'r' + i + '_' + (r.day || 0), ts: Date.now(), tag: '', reply: null }, r)); m.claimed = m.claimed || {}; m.reviewCount = Math.max(m.reviewCount || 0, m.reviews.length);
  // v5
  m.perks = Object.assign({ premShelf: false }, m.perks || {});
  const okCat = c => catById[c] && c !== 'keras' && !(catById[c].exclusive && !m.perks.premShelf);
  m.shelfCats = Array.from({ length: 10 }, (_, i) => okCat((m.shelfCats || [])[i]) ? m.shelfCats[i] : D.shelfOrder[i]);
  m.ownedFrames = (m.ownedFrames || []).filter(id => D.frames.some(f => f.id === id)); m.ownedLogos = (m.ownedLogos || []).filter(id => D.logos.some(f => f.id === id));
  if (!m.ownedFrames.includes(m.frameId)) m.frameId = ''; if (!m.ownedLogos.includes(m.logoId)) m.logoId = '';
  m.premiumSpg = (m.premiumSpg || []).filter(id => D.premiumSpg.some(x => x.id === id));
  m.boost = Object.assign(d0.boost, m.boost || {}); m.orders = (m.orders || []).filter(o => o && prodById[o.id] && o.n > 0);
  // v5.1
  m.comp = Object.assign({ own: {}, active: '', skins: [], skin: '' }, m.comp || {}); m.comp.own = Object.assign({ magang: 0, senior: 0, ahli: 0 }, m.comp.own || {});
  D.companions.forEach(d => { m.comp.own[d.id] = Math.max(0, Math.min(d.maxLv, Math.floor(+m.comp.own[d.id] || 0))); });
  if (!(m.comp.own[m.comp.active] > 0)) { const best = [...D.companions].reverse().find(d => m.comp.own[d.id] > 0); m.comp.active = best ? best.id : ''; }
  m.comp.skins = (m.comp.skins || []).filter(id => D.compSkins.some(x => x.id === id)); if (!m.comp.skins.includes(m.comp.skin)) m.comp.skin = '';
  m.vipUntil = Math.max(0, +m.vipUntil || 0); m.vipClaim = m.vipClaim || ''; m.freeDia = Object.assign({ d: '', n: 0 }, m.freeDia || {}); m.sv = '5.2'; ensureAllStocks(m);
  m.v = 5; return m;
}
function readKey(k) { try { const s = JSON.parse(localStorage.getItem(k)); if (s && (s.v === 5 || s.v === 4)) { const old = s.sv !== '5.2', m = sanitize(Object.assign(defaultState(), s)); if (old) m.notice = (s.sv ? '' : V51_NOTICE + ' ') + V52_NOTICE; return m; } } catch (e) {} return null; }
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
const shelfCat = i => (S.shelfCats || D.shelfOrder)[i];
const unlockedCats = () => [...new Set((S.shelfCats || D.shelfOrder).slice(0, S.shelves))];
const catAvailable = c => c.id !== 'keras' && (c.exclusive ? !!(S.perks && S.perks.premShelf) : (!c.lvl || S.level >= c.lvl)); // kategori yang boleh dipasang di rak
const kasirQueuePos = i => ({ x: 1100 - i * 50, y: 606 });
const counterQueuePos = i => ({ x: 1110 - i * 50, y: 345 });

// ---------- HARI ----------
const WEATHER = { cerah: { icon: '☀️', name: 'Cerah' }, hujan: { icon: '🌧️', name: 'Musim hujan — flu meningkat' }, panas: { icon: '🥵', name: 'Panas terik — minuman laris' } };
const MISSIONS = [
  { key: 'served', text: n => `Layani ${n} pelanggan`, n: () => rint(10, 16), reward: { cash: 150000 } },
  { key: 'rxOk', text: n => `Resep tepat ${n}x`, n: () => rint(2, 3), reward: { diamonds: 1 } },
  { key: 'swOk', text: n => `Swamedikasi/rujukan tepat ${n}x`, n: () => rint(2, 4), reward: { cash: 120000 } },
  { key: 'referOk', text: () => 'Rujuk 1 kasus bahaya dengan benar', n: () => 1, reward: { diamonds: 1 } },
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
  const ev = curEvent(); let w = S.day === 1 ? 'cerah' : pick(['cerah', 'cerah', 'hujan', 'hujan', 'panas']); if (ev && ev.rain && Math.random() < ev.rain) w = 'hujan';
  S.clean = Math.min(100, (S.clean ?? 100) + 30);
  const promoCat = pick(unlockedCats());
  const hasExp = D.products.some(p => expiredQty(p.id) > 0);
  let pool = shuffle(MISSIONS.filter(m => m.key !== 'expRemoved' || hasExp));
  if (!pool.slice(0, 3).some(m => m.key === 'upAccepted') && Math.random() < 0.6) pool = [MISSIONS.find(m => m.key === 'upAccepted'), ...pool.filter(m => m.key !== 'upAccepted')];
  day = { t: 0, len: 150, ended: false, reportShown: false, income: 0, spent: 0, served: 0, rxOk: 0, rxBad: 0, swOk: 0, swBad: 0, referOk: 0,
    lost: 0, repStart: S.rep, delivered: 0, promoSold: 0, newMembers: 0, expRemoved: 0, expiredSold: 0, upOffered: 0, upAccepted: 0, upRevenue: 0,
    weather: w, promoCat, rushShown: false, todayReviews: [], counted: 0, capex: 0, compServed: 0, compEsc: 0, spgStat: {}, dirt: [], inspAt: S.day >= 4 && Math.random() < 0.2 ? rnd(40, 120) : null, inspDone: false,
    missions: pool.slice(0, 3).map(m => { const n = m.n(); return { key: m.key, n, text: m.text(n), reward: m.reward, done: false }; }) };
  customers = []; floats = []; flies = []; spawnT = 1.5;
  delivery = { orders: makeOrders(), busy: 0, current: null }; hqDue = true;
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
  const r = Math.random(), ev = curEvent(), swRate = (day.weather === 'hujan' ? 0.27 : 0.19) + (ev && ev.sw || 0);
  const lm = curLoc().mix, rxA = Math.max(0.05, swRate + (lm.rx || 0)), swB = Math.max(0.08, 0.2 + (lm.sw || 0));
  const type = force || (r < 1 - swB - rxA ? 'shop' : r < 1 - swB ? 'rx' : 'sw');
  const c = { id: nextId++, type, x: -30, y: DOOR.y, path: [], state: 'enter', patience: 0, maxPatience: 34 * (1 + mod('patience') + (vipOn() ? D.vip.patience : 0) + 0.05 * brLv('tim') + fxSum('patience') + (HQ().morale - 50) / 500), items: [], wait: 0, phase: Math.random() * 6, reach: 0, member: Math.random() < Math.min(0.6, 0.2 + S.members * 0.01) };
  if (type === 'shop') {
    c.look = P.random(); c.vip = Math.random() < 0.08; if (c.vip) c.maxPatience = 20;
    if (vipOn() && Math.random() < D.vip.sultan) { c.sultan = true; c.vip = false; c.maxPatience = 28; float(150, 560, '👑 Pelanggan Sultan datang!', '#7b1fa2'); }
    let s = Math.floor(Math.random() * S.shelves);
    const idx = cat => [...Array(S.shelves).keys()].filter(i => shelfCat(i) === cat);
    if (idx(day.promoCat).length && Math.random() < 0.3) s = pick(idx(day.promoCat));
    if (day.weather === 'panas' && idx('minuman').length && Math.random() < 0.3) s = pick(idx('minuman'));
    if (day.weather === 'hujan' && Math.random() < 0.25) s = 0;
    if (ev && ev.prefer && Math.random() < 0.25) { const ix = ev.prefer.flatMap(idx); if (ix.length) s = pick(ix); }
    { const dm = curLoc().demand; if (dm.length && Math.random() < 0.35) { const ix = dm.flatMap(idx); if (ix.length) s = pick(ix); } }
    for (const sp of S.spg) { const role = spgRole(sp.role); if (role.cat && idx(role.cat).length && Math.random() < 0.2) { s = idx(role.cat)[0]; c.spg = sp.role; } }
    if (c.sultan) { const px = idx('premium'); if (px.length && Math.random() < 0.7) s = pick(px); }
    const sr = shelfRect(s); c.shelf = s; c.toPick = c.sultan ? rint(4, 6) : c.vip ? rint(3, 5) : rint(1, 3);
    const boost = S.spg.find(sp => spgRole(sp.role).cat === shelfCat(s));
    if (boost && Math.random() < 0.5) { c.toPick++; c.spgBoost = boost.role; }
    if (Math.random() < mod('impulse')) c.toPick++;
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
  const p = pick(pool), exp = take(p.id, 1), it = { id: p.id, exp };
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
        else { c.state = 'kasir'; c.qAt = performance.now() + Math.random(); c.path = [{ x: CORR_X, y: c.y }, { x: CORR_X, y: 606 }]; }
      }
    } else if (c.state === 'toCounter') { c.state = 'counter'; c.qAt = performance.now() + Math.random(); }
    if (c.state === 'kasir' || c.state === 'counter') {
      const q = queueOf(c.state), i = q.indexOf(c), pos = c.state === 'kasir' ? kasirQueuePos(i) : counterQueuePos(i);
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
const kasirQ = () => queueOf('kasir').filter(c => !c.path.length);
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
  addXP(3 + c.items.length + (c.vip ? 5 : 0) + (c.sultan ? 8 : 0) + (o.auto ? 0 : 1)); day.served++; S.totalServed++; leave(c, bad.length ? 'angry' : promoMiss ? 'sad' : 'happy'); checkMissions();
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
function openKasir() {
  const c = kasirQ()[0]; if (!c) return;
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
function modal(html, wide) { paused = true; $('#mbox').className = 'box' + (wide ? ' wide' : ''); $('#mbox').innerHTML = html; $('#mbox').scrollTop = 0; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); paused = false; save(); if (pendingNext) { const f = pendingNext; pendingNext = null; f(); } }
const closeBtn = () => `<button class="btn sec" id="x">Tutup</button>`;
function bindClose() { const x = $('#x'); if (x) x.onclick = closeModal; }

// ---------- STOK ----------
function openStock(cat) {
  const cats = [...unlockedCats(), 'keras']; cat = cats.includes(cat) ? cat : cats[0];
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
    const next = S.shelves < 10 ? catById[shelfCat(S.shelves)] : null;
    const opts = i => D.categories.filter(c => c.id !== 'keras').map(c => `<option value="${c.id}" ${shelfCat(i) === c.id ? 'selected' : ''} ${catAvailable(c) ? '' : 'disabled'}>${c.name}${catAvailable(c) ? '' : c.exclusive ? ' 🔒 💎 Fitur Khusus' : ' 🔒 Lv ' + c.lvl}</option>`).join('');
    body = `<div class="card"><b>Rak terpasang: ${S.shelves}/10</b><br><span class="muted">Rak baru membuat pelanggan lebih ramai. Kategori tiap rak bisa diatur bebas (gratis).</span>
      ${next ? `<p>Rak berikutnya: <b>${next.name}</b></p><div class="row">${payBtns('shelf', shelfCost())}</div>` : '<p>✅ Rak sudah maksimal.</p>'}</div>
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
  const ex = D.diamond.exchangeValue, dv = D.diamond.directValue, live = !!(window.Payment && window.Payment.configured);
  const tabs = `<div class="tabs">${[['paket', '💎 Paket'], ['prime', '👑 Prime'], ['premium', '⚡ Fitur Khusus'], ['gaya', '🖼️ Bingkai & Logo']].map(([k, l]) => `<button class="btn small ${tab === k ? '' : 'sec'}" data-dt="${k}">${l}</button>`).join('')}<span class="pill dark">💎 ${S.diamonds.toLocaleString('id-ID')}</span></div>`;
  let body = '';
  if (tab === 'paket') {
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
  $$('[data-pk]').forEach(b => b.onclick = async () => {
    if (!window.Payment || !window.Payment.configured) return; // v5.1: tanpa server pembayaran → tidak ada apa pun yang diberikan
    const pkg = D.diamondPackages.find(p => p.id === b.dataset.pk); b.disabled = true;
    try { const res = await window.Payment.purchase(pkg, { session, BK }); // <-- satu-satunya hook pembayaran (kredit permata HANYA dari server/webhook)
      if (res && res.pending) { float(640, 300, '⏳ Menunggu pembayaran terverifikasi…', '#1565c0'); pollWallet(24); }
    } catch (e) { alert('Pembayaran gagal: ' + e.message); }
    openDiamond('paket');
  });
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
    <div class="row"><button class="btn gold" id="style">🖼️ Bingkai & Logo (💎)</button><button class="btn sec" id="ach">🏅 Prestasi & Cabang</button></div>
    <div class="row end">${closeBtn()}</div>`);
  $('#style').onclick = () => openDiamond('gaya'); $('#ach').onclick = openAchievements;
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
    if (!devPromptShown) { devPromptShown = true; float(640, 260, '🛠️ Hadiah DEV tertunda: verifikasi email dulu (Menu → Profil)', '#e65100'); }
    return false;
  }
  if (S.devGrant1M) return false;
  S.diamonds += 1000000; S.devGrant1M = true; save(); cloudSave(true); lbDirty(); SFX.level();
  modal(`<h2>🛠️ Akun DEV terverifikasi</h2><div class="card center"><div style="font-size:54px">💎</div><b>+1.000.000 permata</b> ditambahkan (sekali saja).<br><span class="devtag">DEV</span> tampil di profil & papan peringkat.</div><div class="row end"><button class="btn gold" id="x">Mantap!</button></div>`); bindClose();
  return true;
}
// Permata hasil pembayaran asli dikreditkan SERVER (webhook) ke players/{uid}.wallet — klien hanya membaca.
function applyWallet(doc) {
  if (!window.Payment || !window.Payment.configured) return false; // v5.1: tanpa server pembayaran aktif, field `wallet` di dokumen TIDAK dipercaya
  const w = doc && doc.wallet; if (!w) return false;
  const dd = (w.diamonds || 0) - (S.walletApplied || 0), dc = (w.cash || 0) - (S.walletCashApplied || 0);
  if (dd <= 0 && dc <= 0) return false;
  S.diamonds += Math.max(0, dd); S.cash += Math.max(0, dc); S.walletApplied = w.diamonds || 0; S.walletCashApplied = w.cash || 0; if (w.starter) S.starterBought = true;
  save(); cloudSave(true); SFX.level(); if (floats) float(640, 300, `💎 Top-up masuk: +${Math.max(0, dd)} 💎`, '#7b1fa2'); return true;
}
async function pollWallet(n) { if (!window.Payment || !window.Payment.configured) return false; for (let i = 0; i < n; i++) { await new Promise(r => setTimeout(r, 5000)); try { const d = await BK.loadPlayer(session.uid); if (applyWallet(d)) return true; } catch (e) {} } return false; }

// ---------- MENU / TUTORIAL / LAPORAN ----------
const starsTxt = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
function openMenu() {
  const ss = BK && BK.syncStatus ? BK.syncStatus() : { state: 'primary', pending: 0 };
  const acct = session && session.kind === 'user' ? `👤 <b>${esc(session.email)}</b>${S.devGrant1M ? ' <span class="devtag">DEV</span>' : ''} · ${ss.state === 'primary' ? (ss.pending ? '⏳ menyinkron…' : '☁️ tersimpan online') : ss.state === 'secondary' ? '🛟 server cadangan aktif' : '📴 server sibuk — progres disimpan di HP & akan disinkron'}` : `👤 <b>Mode tamu</b> — progres hanya di perangkat ini.`;
  modal(`<h2>☰ Menu</h2>
    <div class="card row"><div style="flex:1">${acct}<br><span class="muted">🏪 ${esc(S.apotekName || 'Apotek Sehat Mart')} · pemilik ${esc(S.playerName || 'Apoteker')}</span></div>
      ${session && session.kind === 'user' ? '<button class="btn sec small" id="logout">Keluar</button>' : (BK && BK.mode !== 'local' ? '<button class="btn small" id="login">🔐 Daftar / Masuk (simpan online)</button>' : '<span class="muted">Server akun belum tersedia</span>')}</div>
    <div class="disc">Game ini hiburan/edukasi, bukan acuan medis. Semua merek obat & produk fiktif; harga hanya perkiraan untuk game. Untuk masalah kesehatan, tanyakan dokter atau apoteker.</div>
    <h3>Cara main</h3><ul>
    <li>🧺 Tiap pelanggan membawa <b>keranjang</b>. Di <b>Kasir</b>: scan semua barang, terapkan promo, scan kartu member, tawarkan produk, lalu tagih. 📄💬 Resep/keluhan di <b>Meja Apoteker</b> → tarik produk ke keranjang.</li>
    <li>🛍️ Tawarkan <b>produk pendamping</b> yang relevan. 👥 Rekrut <b>SPG</b> & pasang <b>merchandise</b> pakai omset. 🧹 Ketuk noda lantai untuk membersihkan. 🌡️ Catat suhu tiap hari (cek termometer di dinding).</li>
    <li>🧑‍⚕️ <b>Apoteker Pendamping</b> (menu 👥 Tim) menangani kasir sendiri; Magang dari omset, Senior & Ahli eksklusif 💎. 👑 <b>Prime Pass</b> di 💎 Permata.</li>
    <li>🏛️ <b>Kantor Pusat (HQ)</b>: buka cabang di kota lain, investasi, bisnis sampingan, marketing, CSR, R&D, pinjaman, aset & gaya hidup — plus event acak & tender. Cabang berjalan otomatis saat kamu tidak di sana.</li>
    <li>📍 Balas ulasan pelanggan. 🏆 Kejar peringkat omset bulanan: juara 1/2/3 dapat bonus 30%/20%/15% omset + 5 💎.</li></ul>
    <div class="row"><button class="btn" id="prof">👤 Profil, Bingkai & Logo</button><button class="btn sec" id="ach">🏅 Prestasi & Cabang</button><button class="btn sec" id="home">📲 Layar penuh / Layar Utama</button></div>
    <p class="muted">Versi ${GAME_VERSION} · Hari ke-${S.day}, total dilayani ${S.totalServed}.</p>
    <div class="row between"><button class="btn red" id="reset">Ulang dari awal</button>${closeBtn()}</div>`);
  $('#reset').onclick = () => { if (confirm('Hapus semua progres apotek ini? (nama apotek, 💎, bingkai/logo, Prime, seragam, slot cabang 💎 & koleksi 💎 tetap)')) { const keep = { apotekName: S.apotekName, playerName: S.playerName, claimed: S.claimed, month: S.month, diamonds: S.diamonds, ownedFrames: S.ownedFrames, ownedLogos: S.ownedLogos, frameId: S.frameId, logoId: S.logoId, vipUntil: S.vipUntil, vipClaim: S.vipClaim, devGrant1M: S.devGrant1M, freeDia: S.freeDia, login: S.login, perks: S.perks, comp: { own: {}, active: '', skins: S.comp.skins, skin: S.comp.skin }, branchPass: S.branchPass, walletApplied: S.walletApplied, walletCashApplied: S.walletCashApplied, starterBought: S.starterBought }; const hq0 = defaultHQ(); hq0.slotsBought = S.hq.slotsBought; hq0.life = S.hq.life.filter(id => (D.lifestyle.find(x => x.id === id) || {}).dia); keep.hq = hq0; S = Object.assign(defaultState(), keep); syncRnd(S); ensureAllStocks(S); newDay(); staticKey = ''; save(); cloudSave(true); closeModal(); } };
  $('#home').onclick = () => homeHint(true);
  $('#ach').onclick = openAchievements; $('#prof').onclick = openProfile;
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
  day.reportShown = true;
  const ops = hqRent() + 60000 + S.shelves * 12000 + (S.vehicle ? 25000 : 0) + S.merch.length * 8000, wages = Math.round((S.spg.reduce((a, sp) => a + spgRole(sp.role).salary, 0) + compWage()) * (vipOn() ? 1 - D.vip.wages : 1)); S.cash -= ops + wages;
  const hqr = hqEndDay(ops, wages);
  const perfect = day.rxBad + day.swBad === 0 && day.lost === 0 && day.expiredSold === 0 && day.served >= 5, pg = perfect ? freeDia(1) : 0;
  const profit = day.income - day.spent - ops - wages;
  const roi = S.spg.map(sp => { const r = spgRole(sp.role), st = spgStat(sp.role); return r.staff ? `<tr><td>🧹 ${esc(sp.name)} (${r.name})</td><td>kebersihan ${Math.round(S.clean)}% · gaji ${rp(r.salary)}</td></tr>` : `<tr><td>👥 ${esc(sp.name)} (${r.name})</td><td>terbantu ${rp(st.sales)} · laba kotor ${rp(st.margin)} · gaji ${rp(r.salary)} → ROI <span style="color:${st.margin >= r.salary ? '#0b7a5a' : '#d84343'}">${Math.round((st.margin - r.salary) / r.salary * 100)}%</span></td></tr>`; }).join('');
  modal(`<h2>🌙 Laporan Hari ${S.day} ${WEATHER[day.weather].icon}</h2>
    <div class="row top" style="gap:20px"><table class="rep" style="flex:1">
      <tr><td>Omset</td><td>${rp(day.income)}</td></tr><tr><td>…dari upsell pendamping</td><td>${rp(day.upRevenue)}</td></tr><tr><td>Belanja stok</td><td>${rp(-day.spent)}</td></tr>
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
function toGame(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
cv.addEventListener('pointerdown', e => {
  audio(); if (paused) return;
  const p = toGame(e), inR = (x, y, w, h, pad = 0) => p.x >= x - pad && p.x <= x + w + pad && p.y >= y - pad && p.y <= y + h + pad;
  if (tapFloor(p)) return;
  if (p.x >= 900 && p.x <= 950 && p.y >= TOP && p.y <= TOP + 92) return openTemp();
  if (inR(KASIR.x, KASIR.y0 - KASIR.h, KASIR.w, KASIR.h + 35, 20) || (p.x > 860 && p.y > 525 && p.y < 654)) return openKasir();
  if (inR(COUNTER.x, COUNTER.y0 - COUNTER.h, COUNTER.w, COUNTER.h + 33, 20) || (p.x > 905 && p.y > 240 && p.y < 400)) return openCounter();
  for (let i = 0; i < 10; i++) { const r = shelfRect(i); if (inR(r.x, r.y0 - r.h, r.w + SH.dx, r.h + SH.depth)) { if (i < S.shelves) openStock(shelfCat(i)); else openUpgrade('rak'); return; } }
  if (p.x > 955 && p.y < 150) openStock('keras');
});
$$('#toolbar button').forEach(b => b.onclick = () => { SFX.click(); ({ stok: () => openStock(), upgrade: () => openUpgrade(), spg: openSPG, antar: openDelivery, misi: openMissions, ulasan: openReviews, rank: openLeaderboard, diamond: openDiamond, hq: () => openHQ(hqTab === 'cabang' ? 'cabang' : 'ringkas'), menu: openMenu })[b.dataset.act](); });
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
  const th = theme(), ev = curEvent(), key = [S.theme, day.weather, day.promoCat, K, S.apotekName, ev ? ev.id : '', S.frameId, S.logoId].join('|');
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
    if (th.deco === 'batik') { g.strokeStyle = 'rgba(93,46,12,.35)'; g.lineWidth = 1.5; for (let x = 10; x < W; x += 36) for (let y = TOP + 14; y < WALL_B - 12; y += 30) { g.beginPath(); g.ellipse(x + (y % 60 ? 18 : 0), y, 10, 6, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(x + (y % 60 ? 18 : 0), y, 2, 0, 7); g.stroke(); } }
    if (th.deco === 'neon') { ['#ff4dff', '#00e5ff'].forEach((c, i) => { g.save(); g.shadowColor = c; g.shadowBlur = 12; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(0, WALL_B - 14 - i * 8); g.lineTo(W, WALL_B - 14 - i * 8); g.stroke(); g.restore(); }); }
    if (th.deco === 'emerald') { g.fillStyle = '#c9a227'; g.fillRect(0, WALL_B - 12, W, 4); g.fillRect(0, TOP + 4, W, 3); for (let x = 30; x < W; x += 120) { g.fillStyle = '#004d40'; g.beginPath(); g.moveTo(x, TOP + 12); g.lineTo(x + 8, TOP + 20); g.lineTo(x, TOP + 28); g.lineTo(x - 8, TOP + 20); g.fill(); } }
    if (th.deco === 'sakura') { for (let i = 0; i < 40; i++) { const x = (i * 97) % W, y = TOP + 10 + (i * 37) % (WALL_B - TOP - 24); g.fillStyle = i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(194,24,91,.35)'; for (let k = 0; k < 5; k++) { const a = k * 1.256; g.beginPath(); g.ellipse(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4, 2, a, 0, 7); g.fill(); } } }
    for (let i = 0; i < 9; i++) { const lx = 60 + i * 140; const lgr = g.createRadialGradient(lx, TOP + 2, 2, lx, TOP + 2, 70); lgr.addColorStop(0, 'rgba(255,255,240,.55)'); lgr.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = lgr; g.fillRect(lx - 70, TOP, 140, 80); rr(g, lx - 18, TOP, 36, 5, 2, '#fffde7'); }
    [20, 118].forEach(x => { rr(g, x, TOP + 12, 84, 62, 6, '#eceff1'); const sky = day.weather === 'hujan' ? ['#78909c', '#b0bec5'] : day.weather === 'panas' ? ['#ffb74d', '#ffe0b2'] : ['#4fc3f7', '#b3e5fc']; const sg = g.createLinearGradient(0, TOP + 16, 0, TOP + 70); sg.addColorStop(0, sky[0]); sg.addColorStop(1, sky[1]); rr(g, x + 5, TOP + 17, 74, 52, 3, sg); g.fillStyle = '#eceff1'; g.fillRect(x + 40, TOP + 17, 4, 52); g.fillStyle = 'rgba(255,255,255,.35)'; poly(g, [[x + 10, TOP + 66], [x + 24, TOP + 20], [x + 32, TOP + 20], [x + 18, TOP + 66]]); });
    rr(g, 222, TOP + 8, 336, 46, 12, th.accent); rr(g, 222, TOP + 8, 336, 18, [12, 12, 0, 0], 'rgba(255,255,255,.15)');
    { const hasB = S.frameId || S.logoId, nm = (hasB ? '' : '✚ ') + (S.apotekName || 'Apotek Sehat Mart').toUpperCase(), maxW = hasB ? 276 : 318; let fs = 24; g.font = `800 ${fs}px Nunito,sans-serif`; while (g.measureText(nm).width > maxW && fs > 12) { fs--; g.font = `800 ${fs}px Nunito,sans-serif`; } txt(g, nm, hasB ? 412 : 390, TOP + 31, fs, '#fff');
      if (hasB) A.badge(g, 248, TOP + 31, 21, S.frameId, S.logoId, shade(th.accent, 0.8)); }
    rr(g, 222, TOP + 58, 336, 26, 8, '#e53935'); txt(g, `PROMO: ${catById[day.promoCat].name.toUpperCase()} DISKON 15%`, 390, TOP + 71, 13, '#fff');
    rr(g, 688, TOP + 10, 72, 76, 6, '#ffffff', '#cfd8dc'); txt(g, 'CUCI', 724, TOP + 28, 12, '#1565c0'); txt(g, 'TANGAN', 724, TOP + 43, 12, '#1565c0'); A.product(g, 'box', '#4db6ac', 724, TOP + 80, 22);
    if (ev) { rr(g, 772, TOP + 10, 124, 76, 6, '#e8f5e9', '#66bb6a'); txt(g, 'EVENT MINGGU INI', 834, TOP + 19, 8.5, '#2e7d32'); emoji(g, ev.icon, 834, TOP + 34, 15); const wds = ev.name.split(' '), half = Math.ceil(wds.length / 2); txt(g, wds.slice(0, half).join(' '), 834, TOP + 50, 9, '#1b5e20'); txt(g, wds.slice(half).join(' '), 834, TOP + 61, 9, '#1b5e20'); }
    else { rr(g, 772, TOP + 10, 124, 76, 6, '#fff8e1', '#ffcc80'); txt(g, 'MEMBER', 834, TOP + 28, 13, '#e65100'); txt(g, 'Kumpulkan poin', 834, TOP + 46, 11, '#6d4c41', 'center', 700); txt(g, 'tiap belanja!', 834, TOP + 62, 11, '#6d4c41', 'center', 700); }
    rr(g, 904, TOP + 10, 40, 80, 6, '#ffffff', '#cfd8dc'); rr(g, 920, TOP + 18, 8, 50, 4, '#eceff1', '#b0bec5', 1); g.fillStyle = '#e53935'; g.beginPath(); g.arc(924, TOP + 72, 7, 0, 7); g.fill(); g.fillRect(922, TOP + 40, 4, 30); txt(g, 'SUHU', 924, TOP + 84, 8, '#455a64');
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
  for (let i = 0; i < 10; i++) { const r = shelfRect(i); list.push({ y: r.y1, f: () => { const pad = 24; if (i < S.shelves) sprite('s' + i, shelfSig(i) + S.theme, r.x - pad, r.y0 - r.h - pad, r.w + SH.dx + pad * 2 + 10, r.h + SH.depth + pad * 2, g => drawShelf(g, i)); else sprite('l' + i, 'L' + S.shelves + shelfCost() + shelfCat(i), r.x - 10, r.y0 - r.h - 10, r.w + SH.dx + 30, r.h + SH.depth + 20, g => drawLocked(g, i)); } }); }
  list.push({ y: 175, f: () => P.draw(ctx, staff.apoteker, COUNTER.x + 145, 175, 0, false) });
  list.push({ y: COUNTER.y1, f: () => sprite('counter', S.theme, COUNTER.x - 10, COUNTER.y0 - COUNTER.h - 30, COUNTER.w + 40, COUNTER.h + 50, drawCounter) });
  list.push({ y: 420, f: () => { const a = activeComp(), px = KASIR.x + 182; if (!a) return P.draw(ctx, staff.kasir, px, 420, 0, false); const busy = !!comp.task, nm = `🧑‍⚕️ ${a.def.person} · Lv${a.lv}${a.rental ? ' (sewa)' : ''}`, col = compSkin() ? compSkin().uniform : a.def.uniform; P.draw(ctx, compLook(a.def), px, 420, 0, false, { reach: busy && Math.sin(performance.now() / 170) > 0.1 }); rr(ctx, px - 62, 420 - 98, 124, 15, 7, col); txt(ctx, nm, px, 420 - 90, 9, '#fff'); if (a.def.tier > 1) txt(ctx, a.def.tier > 2 ? '★★★' : '★★', px, 420 - 108, 10, '#f5b301'); } });
  list.push({ y: KASIR.y1, f: () => sprite('kasir', 'k', KASIR.x - 10, KASIR.y0 - KASIR.h - 40, KASIR.w + 40, KASIR.h + 60, drawKasir) });
  const v = D.vehicles.find(v => v.id === S.vehicle);
  if (v) list.push({ y: 640, f: () => {
    if (delivery.busy > 0) { rr(ctx, 1110, 612, 160, 36, 10, 'rgba(255,255,255,.88)'); txt(ctx, `${v.emoji} antar ${Math.ceil(delivery.busy)} dtk`, 1190, 630, 16, '#0b5a43'); }
    else { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(1236, 646, 26, 6, 0, 0, 7); ctx.fill(); emoji(ctx, v.emoji, 1235, 624, 42); const left = delivery.orders.filter(o => !o.done).length; if (left) { rr(ctx, 1250, 596, 24, 22, 11, '#d84343'); txt(ctx, String(left), 1262, 607, 13, '#fff'); } } } });
  S.merch.forEach(id => { const m = merchById[id]; list.push({ y: m.id === 'chiller' ? 478 : 575, f: () => sprite('m_' + id, id + S.theme, m.id === 'chiller' ? 900 : m.x - 60, m.id === 'chiller' ? 380 : 470, 130, 120, g => drawMerch(g, m)) }); });
  S.spg.forEach((sp, i) => { const pos = spgPos(sp, i); if (!pos) return; list.push({ y: pos.y, f: () => { P.draw(ctx, sp.look || (sp.look = P.make(sp.role === 'cleaner' ? 'cleaner' : 'spg', { uniform: spgRole(sp.role).uniform })), pos.x, pos.y, pos.phase || 0, !!pos.moving, { reach: !pos.moving && sp.role !== 'cleaner' && Math.sin(performance.now() / 600 + i) > 0.7 }); if (sp.role !== 'cleaner') { rr(ctx, pos.x - 26, pos.y - 92, 52, 13, 6, spgRole(sp.role).uniform); txt(ctx, 'SPG ' + sp.name, pos.x, pos.y - 85, 8.5, '#fff'); } } }); });
  (S.premiumSpg || []).forEach((id, i) => { const r = D.premiumSpg.find(x => x.id === id); if (!r) return; const pos = { x: id === 'legend' ? 612 : 452, y: 548 }; list.push({ y: pos.y, f: () => { const sp = premiumLooks[id] || (premiumLooks[id] = P.make('spg', { uniform: r.uniform })); P.draw(ctx, sp, pos.x, pos.y, 0, false, { reach: Math.sin(performance.now() / 500 + i) > 0.6 }); rr(ctx, pos.x - 34, pos.y - 94, 68, 14, 7, r.uniform); txt(ctx, id === 'legend' ? '★ LEGENDARIS' : '★ PREMIUM', pos.x, pos.y - 87, 8.5, '#fff'); } }); });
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
  if (kq) { const ac = activeComp(); txt(ctx, ac ? `🤝 ${ac.def.person} di kasir · ketuk untuk ambil alih` : '👆 Ketuk untuk scan & bayar', 1272, KASIR.y1 + 18, 15, ac ? '#1565c0' : '#b07d00', 'right'); }
  if (cq) txt(ctx, '👆 Ketuk untuk melayani', 1035, 362, 15, '#b07d00');
  ctx.globalAlpha = 1;
  if (branchesOpen().length) { const l = curLoc(); rr(ctx, 12, 70, 20 + l.name.length * 8.4, 26, 13, '#0b5a43cc'); txt(ctx, `${l.icon} ${l.name}`, 24, 83, 13, '#fff', 'left'); }
  if (isRush() && !day.ended) { rr(ctx, 350, 620, 300, 30, 15, '#ff7043'); txt(ctx, '⏰ JAM SIBUK! Pelanggan membludak', 500, 635, 14, '#fff'); }
  if (day.ended && !day.reportShown) { rr(ctx, 440, 300, 400, 60, 16, 'rgba(0,0,0,.65)'); txt(ctx, '🌙 Toko tutup… melayani sisa pelanggan', 640, 330, 19, '#fff'); }
}
let hudCache = '';
function updateHUD() {
  const vals = [`Hari ${S.day} · ${clockText()}`, rp(S.cash), `💎 ${S.diamonds}${vipOn() ? ' 👑' : ''}`, `Lv ${S.level}`, `⭐ ${avgRating().toFixed(1)}`, WEATHER[day.weather].icon, S.muted ? '🔇' : '🔊', (D.vehicles.find(v => v.id === S.vehicle) || { emoji: '🛵' }).emoji + ' Antar', `🎯 Misi ${day.missions.filter(m => m.done).length}/3`];
  $('#h-time').style.width = Math.min(100, day.t / day.len * 100) + '%';
  $('#h-xp').style.width = (S.xp / xpNeed(S.level) * 100) + '%';
  const k = vals.join('|'); if (k === hudCache) return; hudCache = k;
  ['#h-day', '#h-cash', '#h-dia', '#h-lvl', '#h-rep', '#h-weather', '#h-mute', '#b-antar', '#b-misi'].forEach((s, i) => $(s).textContent = vals[i]);
}

// ================= v4: SPG, MERCHANDISE, PERMATA, ULASAN, PERINGKAT, AKUN =================
const merchById = Object.fromEntries(D.merch.map(m => [m.id, m]));
const premiumLooks = {};
const MERCH_ICON = { standee: '🪧', endcap: '🛒', booth: '🍊', kids: '🧸', tensi: '🩺', chiller: '🧊' };
const spgRole = id => D.spgRoles.find(r => r.id === id);
const hasSpg = id => S.spg.some(s => s.role === id);
const hasMerch = id => S.merch.includes(id);
const spgStat = id => (day.spgStat[id] = day.spgStat[id] || { sales: 0, margin: 0 });
const mod = k => S.merch.reduce((a, id) => a + (merchById[id][k] || 0), 0) + (S.premiumSpg || []).reduce((a, id) => a + ((D.premiumSpg.find(x => x.id === id) || {})[k] || 0), 0);
const autoKasirOn = () => S.boost && S.boost.autoDay === S.day;
const fastOn = () => S.boost && S.boost.fastDay === S.day;
function curEvent() { const wk = Math.floor((S.day - 1) / 7); return wk >= 1 ? D.events[(wk - 1) % D.events.length] : null; }
function trafficMult() {
  let m = 1 + (avgRating() - 3.5) * 0.15 + mod('traffic') + S.spg.filter(s => s.role !== 'cleaner').length * 0.04 + ((curEvent() || {}).traffic || 0) + (vipOn() ? D.vip.traffic : 0);
  if (S.clean < 50) m -= 0.08; return Math.max(0.6, m) * locTrafficMult() * (1 + mktBonus());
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
  const g = Math.max(0, Math.min(Math.floor(n), D.freeDiaDailyCap - S.freeDia.n)); S.freeDia.n += g; S.diamonds += g; return g;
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
  const sk = compSkin(), key = def.id + '|' + (sk ? sk.id : '');
  return compLooks[key] || (compLooks[key] = P.make('pendamping', { uniform: sk ? sk.uniform : def.uniform, trim: sk ? sk.trim : def.trim, skin: def.id === 'ahli' ? '#dca47f' : def.id === 'magang' ? '#f6d5bd' : '#ecbf9c',
    hair: def.id === 'ahli' ? 'short' : null, hijab: def.id === 'senior' ? '#ffffff' : def.id === 'magang' ? '#a5d6a7' : null }));
}
const portraitCache = {};
function compPortrait(def) {
  const sk = compSkin(), key = def.id + '|' + (sk ? sk.id : '');
  if (!portraitCache[key]) { const c = document.createElement('canvas'); c.width = 84; c.height = 112; const g = c.getContext('2d'); g.fillStyle = 'rgba(255,255,255,.0)'; P.draw(g, compLook(def), 42, 106, 0, false, { size: 1.15 }); portraitCache[key] = c.toDataURL(); }
  return portraitCache[key];
}
const comp = { task: null };
function compWage() { const a = S.comp && S.comp.active; return a === 'magang' && S.comp.own.magang > 0 ? compDef('magang').salary : 0; }
function updateCompanion(dt) {
  const a = activeComp(); if (!a) { if (comp.task) comp.task.c.compProg = 0; comp.task = null; return; }
  const d = a.def, spd = vipOn() ? 1 - D.vip.comp : 1;
  let tk = comp.task;
  if (tk && !(customers.includes(tk.c) && !tk.c.path.length && tk.c.state === tk.kind)) { tk.c.compProg = 0; tk = comp.task = null; }
  if (!tk) {
    const cands = []; const kc = kasirQ()[0]; if (kc) cands.push(kc);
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
  day.compServed++; day.served++; S.totalServed++; dirty(0.3); rate(5, c, c.type === 'rx' ? 'rx_ok' : 'ramah'); SFX.ok(); float(c.x, c.y - 120, '✅ ' + a.def.person + ' melayani', '#1565c0'); leave(c, 'happy'); checkMissions();
}
function hireComp(id) { const d = compDef(id); S.comp.own[id] = 1; if (!S.comp.active || compDef(S.comp.active).tier < d.tier) S.comp.active = id; float(640, 330, `🧑‍⚕️ ${d.person} bergabung!`, '#1565c0'); checkAch(); }
function upgradeComp(id) { const d = compDef(id); if (S.comp.own[id] < d.maxLv) S.comp.own[id]++; float(640, 330, `⬆️ ${d.person} naik ke Lv ${S.comp.own[id]}`, '#1565c0'); }
const teamTabs = t => `<div class="tabs">${[['apoteker', '🧑‍⚕️ Apoteker Pendamping'], ['spg', '👥 SPG & Staf']].map(([k, l]) => `<button class="btn small ${t === k ? '' : 'sec'}" data-tt="${k}">${l}</button>`).join('')}<span class="pill dark">💰 ${rp(S.cash)} · 💎 ${S.diamonds.toLocaleString('id-ID')}</span></div>`;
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
    return `<div class="card row ${d.tier > 1 ? 'prem' : ''}"><img class="cport" src="${compPortrait(d)}" alt=""><div style="flex:1"><b>${d.name}</b> <span class="muted">· ${d.person}</span> ${d.tier > 1 ? '<span class="ptag">💎 EKSKLUSIF</span>' : '<span class="ptag ok">DARI OMSET</span>'} ${owned ? `<span class="muted">Lv ${lv}/${d.maxLv}</span>` : ''}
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
  if (tab !== 'spg') return openComp();
  const slots = D.spgSlots(S.level), used = S.spg.filter(s => !spgRole(s.role).staff).length, nextLv = [3, 6, 10, 15].find(l => l > S.level);
  const pays = {};
  const cards = D.spgRoles.map(r => {
    const hired = S.spg.find(s => s.role === r.id), catOk = !r.cat || unlockedCats().includes(r.cat), slotOk = r.staff ? S.level >= 2 : used < slots;
    pays['h_' + r.id] = { cost: r.hire, ok: () => { const used = new Set(S.spg.map(s => s.name)); S.spg.push({ role: r.id, name: pick(D.spgNames.filter(n => !used.has(n))) || 'Rina', since: S.day }); float(640, 330, `👋 ${r.name} siap bekerja!`, '#0b7a5a'); }, after: () => openSPG('spg') };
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
function dirty(n) { S.clean = Math.max(0, S.clean - n * (day.weather === 'hujan' ? 1.6 : 1)); updateDirt(); }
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
function runInspection() {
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
  for (const a of D.achievements) if (!S.ach[a.id] && a.test(S, avgRating())) { S.ach[a.id] = S.day; S.diamonds += a.dia; if (floats) float(640, 270, `🏅 Prestasi: ${a.name}! +${a.dia} 💎`, '#6a1b9a'); SFX.level(); }
}
function openAchievements() {
  modal(`<h2>🏅 Prestasi</h2><div class="grid3">${D.achievements.map(a => `<div class="card ach ${S.ach[a.id] ? 'got' : ''}"><span class="aicon">${a.icon}</span><div><b>${a.name}</b><br><span class="muted">${a.desc} · +${a.dia} 💎</span></div></div>`).join('')}</div>
    <h3>🏛️ Kantor Pusat & Cabang</h3><div class="card">Cabang dibuka: <b>${branchesOpen().length}/${branchSlots()}</b> · Kekayaan bersih: <b>${rp(netWorth().total)}</b> · ${prestigeTitle()}<br><button class="btn small" id="gohq">Buka Kantor Pusat</button></div>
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
let BK = null, pendingNext = null, authEmail = '', walletDoc = null;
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
      <ul><li>☁️ Progres tersimpan di akun — main di HP mana pun</li><li>🏆 Juara 1/2/3 tiap bulan dapat bonus omset + 💎</li><li>🚫 Tanpa iklan</li></ul><div class="disc">Game ini hiburan/edukasi, bukan acuan medis.</div><p class="muted">Versi ${GAME_VERSION}${BK && BK.mode === 'mock' ? ' · MOCK (uji lokal)' : ''}</p></div>
    <div class="aright">${local ? `<div class="demo">📴 ${BK && BK.reason === 'offline' ? 'Sedang offline' : 'Server akun belum tersedia'} — kamu tetap bisa <b>main sebagai tamu</b>; progres disimpan di perangkat ini.</div>` : ''}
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
  try { cloud = await Promise.race([BK.loadPlayer(u.uid), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 12000))]); } catch (e) { failed = true; console.warn('loadPlayer gagal', e && (e.code || e.message)); }
  const cache = readKey(KEY_USER(u.uid)); let st = null;
  if (cloud && cloud.stateJson) { try { const raw = JSON.parse(cloud.stateJson), old = raw.sv !== '5.2'; st = sanitize(Object.assign(defaultState(), raw)); if (old) st.notice = (raw.sv ? '' : V51_NOTICE + ' ') + V52_NOTICE; } catch (e) {} }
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
function begin(st) {
  S = sanitize(st); rollMonth(); staticKey = ''; spriteCache.clear(); const offR = hqCatchUp(); S.hq.lastTs = Date.now(); newDay(); save();
  if (session.kind === 'user') { cloudSave(true); submitLB(); }
  closeModal();
  if (session.kind === 'user' && walletDoc) { applyWallet(walletDoc); walletDoc = null; }
  const steps = [n => (!S.tutorialDone || S.notice) ? tutorial(n) : n(), rewardCheck, loginReward, n => offR ? offlineModal(offR, n) : n(), vipDaily, n => { if (!devCheck()) n(); else pendingNext = n; }];
  const go = () => { const f = steps.shift(); if (f) f(go); }; go();
}
async function logout() {
  if (session && session.kind === 'user') { save(); loading('☁️ Menyimpan…'); await Promise.race([cloudSave(true), new Promise(r => setTimeout(r, 5000))]); }
  try { if (BK) await BK.signOut(); } catch (e) {}
  session = null; localStorage.removeItem('asm_guest'); location.reload();
}
async function cloudSave(force) {
  if (!session || session.kind !== 'user' || !BK) return false;
  if (!cloudDirty && !force) return true;
  cloudDirty = false; lastCloud = performance.now();
  try {
    // masuk antrean tulis (WAL) di backend.js — dikirim dgn retry & failover; paling sering tiap 20 dtk kecuali force
    await BK.savePlayer(session.uid, { stateJson: JSON.stringify(S), apotekName: S.apotekName, name: S.playerName || 'Apoteker', level: S.level, clientSavedAt: S.savedAt, version: GAME_VERSION, claimed: S.claimed, devGrant1M: !!S.devGrant1M }, !!force);
    syncState = 'ok'; return true;
  } catch (e) { cloudDirty = true; syncState = 'err'; console.warn('Sinkron gagal', e && (e.code || e.message)); return false; }
}
const lbEntry = () => ({ name: S.playerName || 'Apoteker', apotekName: S.apotekName, omset: Math.round(S.monthOmset), level: S.level, frameId: S.frameId || '', logoId: S.logoId || '', dev: !!(S.devGrant1M && devVerified()) });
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
  S.cash += bonus; S.diamonds += r.diamonds; S.claimed[lm.month] = 'rank' + (i + 1); S.stats.podium++; checkAch(); save(); cloudSave(true); SFX.level();
  modal(`<h2>🏆 Selamat! Juara ${i + 1} ${monthName(lm.month)}</h2><div class="card center"><div style="font-size:60px">${['🥇', '🥈', '🥉'][i]}</div>Omset bulananmu ${rp(base)}<br>Bonus <b>${Math.round(r.pct * 100)}%</b> = <b class="price">${rp(bonus)}</b> + <b>${r.diamonds} 💎</b></div><div class="row end"><button class="btn gold" id="ok">Ambil hadiah</button></div>`);
  $('#ok').onclick = () => { closeModal(); next(); };
}
async function openLeaderboard(tab = 'now') {
  const m = tab === 'now' ? monthKey() : (S.lastMonth ? S.lastMonth.month : prevMonth(monthKey()));
  const today = wibDate(), [yy, mm] = today.split('-').map(Number), daysLeft = new Date(Date.UTC(yy, mm, 0)).getUTCDate() - Number(today.slice(8));
  const head = `<h2>🏆 Peringkat Omset Bulanan</h2><div class="tabs"><button class="btn small ${tab === 'now' ? '' : 'sec'}" data-lt="now">${monthName(monthKey())}</button><button class="btn small ${tab === 'prev' ? '' : 'sec'}" data-lt="prev">Bulan lalu</button>
    <span class="pill dark">🥇 30% · 🥈 20% · 🥉 15% omset + 5 💎</span></div>`;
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
    const row = (e, k) => `<div class="lrow ${e.uid === session.uid ? 'me' : ''}"><span class="lrank">${k <= 3 ? ['🥇', '🥈', '🥉'][k - 1] : k}</span>${badgeImg(okF(e.frameId), okL(e.logoId), 56, 'badge sm')}<div style="flex:1"><b>${esc(e.apotekName)}</b>${e.dev ? ' <span class="devtag">DEV</span>' : ''}<br><span class="muted">${esc(e.name)} · Lv ${e.level | 0}</span></div><b class="price">${rp(e.omset)}</b></div>`;
    modal(`${head}<p class="muted">${tab === 'now' ? `Bulan berjalan (WIB) · sisa ${daysLeft} hari. Hadiah dibagikan saat kamu login di bulan berikutnya.` : `Hasil akhir ${monthName(m)}.`} Omset dihitung maksimal ${rpShort(D.omsetDayCap(S.level))}/hari game.</p>
      <div class="lb">${top.map((e, i) => row(e, i + 1)).join('') || '<p class="muted">Belum ada pemain di bulan ini.</p>'}</div>
      ${meIdx < 0 && myEntry ? `<div class="lsep">⋯</div>${row({ ...myEntry, uid: session.uid }, myRank || '?')}` : ''}
      <div class="row between"><span class="muted">Peringkatmu: <b>${myRank ? '#' + myRank : '—'}</b></span>${closeBtn()}</div>`, true);
  } catch (e) { modal(`${head}<div class="demo">Gagal memuat peringkat (${esc(e.code || e.message)}). Coba lagi saat online.</div><div class="row end">${closeBtn()}</div>`); }
  bind();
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
function tick(now) {
  let dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
  if (!paused && day && fastOn() && !day.ended) dt *= 2; // ⏩ percepat hari (💎)
  if (!paused) {
    if (S.orders.length) deliverOrders(false);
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
      if (isRush() && !day.rushShown) { day.rushShown = true; SFX.chime(); }
      if (day.t >= day.len) day.ended = true;
    } else if (!day.reportShown && (!customers.length || day.t > day.len + 40)) { customers = []; endDayReport(); }
    if (delivery.busy > 0) { delivery.busy -= dt; if (delivery.busy <= 0) { delivery.busy = 0; if (delivery.reward) { earn(delivery.reward, 1190, 590); addXP(12); changeRep(1); day.delivered++; SFX.ding(); } } }
    updateCustomers(dt); updateCleaner(dt); updateDirt();
    if (day.inspAt && !day.inspDone && day.t >= day.inspAt && !day.ended) { float(640, 330, '📋 Inspeksi datang!', '#1565c0'); runInspection(); }
  }
  if (session && now - lastAuto > 60000) { lastAuto = now; save(); if (session.kind === 'user') { cloudSave(); submitLB(); } } // autosave 60 dtk (+ saat event penting)
  syncChip();
  ctx.setTransform(K, 0, 0, K, 0, 0);
  drawStatic(); drawDynamicWall(now); drawScene(); drawOverlay(); drawFloats(paused ? 0 : dt); updateHUD();
  requestAnimationFrame(tick);
}

newDay(); fit();
requestAnimationFrame(t => { lastT = t; tick(t); });
(async function boot() { // tunggu backend.js (ES module), lalu login / tamu
  loading('Menyiapkan apotek…');
  BK = await new Promise(r => { if (window.Backend) return r(window.Backend); const t = setTimeout(() => r(window.Backend || null), location.protocol === 'file:' ? 1500 : 12000); addEventListener('backend-ready', () => { clearTimeout(t); r(window.Backend); }, { once: true }); });
  let u = null; try { u = BK ? await BK.waitAuth() : null; } catch (e) {}
  if (u) startUser(u); else if (localStorage.getItem('asm_guest') === '1') startGuest(); else authScreen();
})();
window.__game = { openHQ, HQACT, hqEndDay, hqStartDay, netWorth, storeSim, switchStore, openBranchNow, locCost, branchSlots, hqCatchUp, EVENTS, showEvent, tenderOffer, rollWeekly, passiveDay, investTick, curLoc, locMinLevel, sanitizeHQ, hqRent, bizDaily, get HQ() { return S.hq; }, vipOn, activeComp, openComp, freeDia, cashCost, diaDisc, compCheckout, compServeCounter, hireComp, upgradeComp, claimVip, vipDaily, updateCompanion, get comp() { return comp; }, changeRep, rate, earn, addXP, openKasir, finalizeCheckout, openProfile, devCheck, buyPremium, applyWallet, deliverOrders, get lbCache() { return lbCache; }, get session() { return session; }, get BK() { return BK; }, startGuest, startUser, begin, authScreen, nameScreen, validateName, openSPG, openReviews, openLeaderboard, openAchievements, openQuiz, openTemp, runInspection, rewardCheck, loginReward, cloudSave, submitLB, trafficMult, diaPrice, checkout, tapFloor, openMenu, version: GAME_VERSION, get S() { return S; }, get day() { return day; }, get customers() { return customers; }, spawnCustomer, pickingModal, upsellModal, openDiamond, openUpgrade, openStock, openDelivery, openMissions, closeModal, qty, rp, get K() { return K; } };
})();

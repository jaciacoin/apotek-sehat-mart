// =====================================================================
// v5.12 — MONETISASI: bonus top-up pertama, Paket Pemula, paket event berbatas waktu, streak login harian.
// Semua bonus/hadiah dihitung & diberikan SERVER (D1). Klien hanya menampilkan.
//
//   GET  /promo/status            status promo pemain (login): bonus pertama, pemula, event aktif + hitung mundur, streak
//   POST /promo/daily             klaim streak login harian (sekali per hari WIB, idempoten)
//   POST /promo/items/ack {ids[]} tandai item paket sudah diterapkan di game
//   POST /orders {packageId}      (doku.js) menerima juga id paket pemula/event; syarat dicek server
//
// Konfigurasi event: env PROMO_EVENTS (JSON array) bila diisi, selain itu DEFAULT_EVENTS di bawah.
//   [{ "id":"libur-akhir-tahun-2026", "name":"...", "start":"2026-12-16T00:00:00+07:00", "end":"2027-01-02T00:00:00+07:00",
//      "packs":[{ "id":"ev_libur_25", "name":"...", "idr":25000, "diamonds":130, "items":{"shield":1}, "limit":2 }] }]
// Waktu boleh ISO dengan zona, atau "YYYY-MM-DD HH:MM" (dianggap WIB). end = waktu berakhir (tidak termasuk).
// =====================================================================
import { authUser } from './auth.js';
import { applyDelta, balanceOf, dayStartWib } from './dia.js';

export const PROMO = {
  firstBonusMult: 1,            // bonus top-up pertama = +100% 💎 paket (sekali per akun)
  starterId: 'starter',
  daily: [1, 1, 1, 1, 2, 2, 3], // 💎 per hari streak (hari 1..7, lalu berulang) → maks 3/hari, 11/minggu
  maxItems: 3,
  since: 1797327000000        // 15 Des 2026 16.30 WIB: pesanan yang dibuat sebelum v5.12 tidak dapat bonus pertama
};
export const STARTER = { id: 'starter', name: 'Paket Pemula', idr: 15000, diamonds: 75, items: { x2h: 1, shield: 1 }, once: true };
// Dasar harga paket biasa: Rp10.000=40 💎, Rp25.000=110, Rp50.000=230, Rp100.000=500.
export const DEFAULT_EVENTS = [
  { id: 'libur-akhir-tahun-2026', name: 'Promo Libur Akhir Tahun', start: '2026-12-15T00:00:00+07:00', end: '2027-01-02T00:00:00+07:00',
    packs: [
      { id: 'ev_libur_25', name: 'Paket Liburan', idr: 25000, diamonds: 130, limit: 2 },
      { id: 'ev_libur_50', name: 'Paket Liburan Besar', idr: 50000, diamonds: 270, items: { x2h: 1 }, limit: 2 }
    ] }
];
export const ITEM_NAMES = { x2h: 'Booster ×2 XP & Kas (1 jam)', shield: 'Asuransi Reputasi', supplier: 'Diskon Supplier 20% (1 hari)', autokasir: 'Auto-Kasir 1 hari' };

const now = () => Date.now();
const WIB = 7 * 3600e3;
export const dayWib = (t = now()) => new Date(t + WIB).toISOString().slice(0, 10);
const prevDay = d => new Date(Date.parse(d + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const json = (obj, status, cors) => new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(cors || {}) } });

export function parseTime(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  let s = String(v || '').trim(); if (!s) return NaN;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) s += 'T00:00:00+07:00';
  else if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(s)) s = s.replace(' ', 'T') + '+07:00';
  return Date.parse(s);
}
const cleanItems = it => { const o = {}; if (it && typeof it === 'object') for (const k of Object.keys(ITEM_NAMES)) { const n = Math.trunc(+it[k]); if (n > 0) o[k] = Math.min(n, PROMO.maxItems); } return o; };

// Daftar event valid dari konfigurasi (yang salah format diabaikan).
export function eventConfig(env) {
  let list = DEFAULT_EVENTS;
  if (env && typeof env.PROMO_EVENTS === 'string' && env.PROMO_EVENTS.trim()) { try { const j = JSON.parse(env.PROMO_EVENTS); if (Array.isArray(j)) list = j; } catch (e) { console.log('PROMO_EVENTS invalid JSON'); } }
  const out = [];
  for (const e of Array.isArray(list) ? list : []) {
    if (!e || !/^[a-z0-9_-]{3,40}$/.test(String(e.id || ''))) continue;
    const start = parseTime(e.start), end = parseTime(e.end); if (!(start < end)) continue;
    const packs = (Array.isArray(e.packs) ? e.packs : []).filter(p => p && /^(ev_)[a-z0-9_]{2,30}$/.test(String(p.id || '')) && +p.idr >= 1000 && +p.diamonds >= 1)
      .map(p => ({ id: String(p.id), name: String(p.name || p.id).slice(0, 40), idr: Math.trunc(+p.idr), diamonds: Math.trunc(+p.diamonds), items: cleanItems(p.items), limit: Math.max(0, Math.trunc(+p.limit || 0)), eventId: String(e.id) }));
    if (packs.length) out.push({ id: String(e.id), name: String(e.name || e.id).slice(0, 60), start, end, packs });
  }
  return out;
}
export const activeEvents = (env, t = now()) => eventConfig(env).filter(e => e.start <= t && t < e.end);
export const upcomingEvents = (env, t = now()) => eventConfig(env).filter(e => e.start > t).sort((a, b) => a.start - b.start);

// Paket pemula / event → definisi + syarat, atau null bila bukan paket promo.
export function promoPack(env, id) {
  if (id === STARTER.id) return { ...STARTER, items: cleanItems(STARTER.items), kind: 'starter' };
  for (const e of eventConfig(env)) { const p = e.packs.find(x => x.id === id); if (p) return { ...p, kind: 'event', event: e }; }
  return null;
}
const REGULAR = ['t10', 't25', 't50', 't100'];

async function paidCount(env, uid, where = '', ...args) { return ((await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE uid = ? AND status = 'PAID' " + where).bind(uid, ...args).first()) || {}).n || 0; }
const onceRow = (env, uid, kind) => env.DB.prepare('SELECT invoice FROM promo_once WHERE uid = ? AND kind = ?').bind(uid, kind).first();

// Syarat sebelum membuat pesanan paket promo. → null (boleh) | {status, error, code}
export async function promoOrderCheck(env, uid, id, t = now()) {
  const p = promoPack(env, id); if (!p) return null;
  if (p.kind === 'starter') {
    if (await onceRow(env, uid, 'starter') || await paidCount(env, uid, "AND package_id = 'starter'")) return { status: 409, error: 'Paket Pemula hanya bisa dibeli sekali per akun.', code: 'starter-owned' };
    const pend = ((await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE uid = ? AND package_id = 'starter' AND status = 'PENDING' AND expires_at > ?").bind(uid, t).first()) || {}).n || 0;
    if (pend) return { status: 409, error: 'Masih ada pesanan Paket Pemula yang menunggu pembayaran. Selesaikan atau tunggu sampai kedaluwarsa.', code: 'starter-pending' };
    return null;
  }
  const e = p.event;
  if (t < e.start) return { status: 409, error: 'Paket event ini belum dimulai.', code: 'event-not-started' };
  if (t >= e.end) return { status: 409, error: 'Paket event ini sudah berakhir.', code: 'event-ended' };
  if (p.limit) {
    const n = await paidCount(env, uid, 'AND package_id = ?', id);
    if (n >= p.limit) return { status: 409, error: 'Batas ' + p.limit + '× pembelian paket ini sudah tercapai.', code: 'event-limit' };
  }
  return null;
}

// Dipanggil dari creditTopup (notify / check-status / klaim yang SUDAH terverifikasi). Idempoten per invoice.
export async function onTopupPaid(env, order, baseNew) {
  const uid = order.uid, inv = order.invoice, pkg = order.package_id, t = now(), out = { bonus: 0, items: null };
  const pp = promoPack(env, pkg);
  // 1) item paket (pemula/event) → antrean item, diterapkan klien sekali (dicatat di server)
  if (pp && Object.keys(pp.items || {}).length) {
    await env.DB.prepare('INSERT OR IGNORE INTO item_grants (id, uid, source, items, created) VALUES (?, ?, ?, ?, ?)').bind('ig:' + inv, uid, pkg, JSON.stringify(pp.items), t).run();
    out.items = pp.items;
  }
  if (pp && pp.kind === 'starter') await env.DB.prepare("INSERT OR IGNORE INTO promo_once (uid, kind, invoice, ts) VALUES (?, 'starter', ?, ?)").bind(uid, inv, t).run();
  // 2) bonus top-up pertama: hanya paket 💎 biasa, sekali per akun, dan hanya untuk pesanan yang BARU lunas setelah v5.12 aktif
  if (REGULAR.includes(pkg) && baseNew && (+order.created_at || 0) >= PROMO.since) {
    const earlier = await paidCount(env, uid, "AND invoice != ? AND package_id IN ('t10','t25','t50','t100')", inv); // paket pemula/event tidak menghanguskan bonus top-up pertama
    if (!earlier && !(await onceRow(env, uid, 'first'))) {
      const bonus = Math.trunc(order.diamonds * PROMO.firstBonusMult);
      if (bonus > 0) {
        const ins = env.DB.prepare("INSERT INTO promo_once (uid, kind, invoice, ts) VALUES (?, 'first', ?, ?)").bind(uid, inv, t);
        try { const r = await applyDelta(env, uid, 'fb:' + inv, bonus, 'first-bonus', inv, [ins]); if (r.ok && !r.replay) out.bonus = bonus; }
        catch (e) { if (!/UNIQUE|PRIMARY KEY/i.test(String(e && e.message || e))) throw e; } // akun sudah pernah dapat bonus (invoice lain) → batal semua
      }
    }
  }
  return out;
}

async function itemsPending(env, uid) {
  const { results } = await env.DB.prepare('SELECT id, source, items FROM item_grants WHERE uid = ? AND applied_at IS NULL ORDER BY created LIMIT 50').bind(uid).all();
  return (results || []).map(r => { let it = {}; try { it = JSON.parse(r.items); } catch (e) {} return { id: r.id, source: r.source, items: cleanItems(it) }; });
}
async function streakInfo(env, uid, t = now()) {
  const r = await env.DB.prepare('SELECT last_day, streak, best FROM daily_streak WHERE uid = ?').bind(uid).first();
  const today = dayWib(t), claimedToday = !!r && r.last_day === today;
  const cont = !!r && (r.last_day === today || r.last_day === prevDay(today));
  const cur = cont ? r.streak : 0;
  const nextStreak = cur + 1; // hari berikutnya yang akan diklaim
  const rewardFor = s => PROMO.daily[(s - 1) % PROMO.daily.length];
  return { streak: cur, best: r ? r.best : 0, claimedToday, nextDay: ((nextStreak - 1) % PROMO.daily.length) + 1, nextReward: rewardFor(nextStreak), rewards: PROMO.daily, today };
}

export async function promoStatus(env, uid, t = now()) {
  const first = await onceRow(env, uid, 'first'), paidEver = await paidCount(env, uid, "AND package_id IN ('t10','t25','t50','t100')");
  const starterOwned = !!(await onceRow(env, uid, 'starter')) || (await paidCount(env, uid, "AND package_id = 'starter'")) > 0;
  const evs = [];
  for (const e of activeEvents(env, t)) {
    const packs = [];
    for (const p of e.packs) { const bought = await paidCount(env, uid, 'AND package_id = ?', p.id); packs.push({ ...p, bought, soldOut: !!(p.limit && bought >= p.limit) }); }
    evs.push({ id: e.id, name: e.name, start: e.start, end: e.end, packs });
  }
  const up = upcomingEvents(env, t)[0];
  return {
    now: t,
    firstBonus: { eligible: !first && !paidEver, used: !!first, mult: PROMO.firstBonusMult },
    starter: { ...STARTER, items: cleanItems(STARTER.items), owned: starterOwned },
    events: evs, upcoming: up ? { id: up.id, name: up.name, start: up.start } : null,
    daily: await streakInfo(env, uid, t),
    items: await itemsPending(env, uid), itemNames: ITEM_NAMES,
    balance: await balanceOf(env, uid)
  };
}

export async function dailyClaim(env, uid, t = now()) {
  const today = dayWib(t), yest = prevDay(today);
  const r = await env.DB.prepare('SELECT last_day, streak, best FROM daily_streak WHERE uid = ?').bind(uid).first();
  if (r && r.last_day === today) return { ok: false, already: true, granted: 0, daily: await streakInfo(env, uid, t), balance: await balanceOf(env, uid) };
  const streak = r && r.last_day === yest ? r.streak + 1 : 1;
  const reward = PROMO.daily[(streak - 1) % PROMO.daily.length];
  const up = env.DB.prepare('INSERT INTO daily_streak (uid, last_day, streak, best, updated) VALUES (?, ?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET last_day = excluded.last_day, streak = excluded.streak, best = MAX(best, excluded.streak), updated = excluded.updated WHERE daily_streak.last_day != excluded.last_day')
    .bind(uid, today, streak, streak, t);
  const x = await applyDelta(env, uid, 'dl:' + uid + ':' + today, reward, 'daily', 'streak ' + streak, [up]);
  const granted = x.ok && !x.replay ? reward : 0;
  return { ok: granted > 0, already: !granted, granted, streak, daily: await streakInfo(env, uid, t), balance: await balanceOf(env, uid) };
}

export async function promoRoute(req, env, url, cors) {
  const user = await authUser(req, env);
  if (!user) return json({ error: 'Login dulu (sesi tidak valid).', code: 'auth' }, 401, cors);
  let b = {}; if (req.method === 'POST') { try { b = await req.json(); } catch (e) { b = {}; } if (!b || typeof b !== 'object') b = {}; }
  const p = url.pathname, uid = user.uid;
  if (p === '/promo/status' && req.method === 'GET') return json(await promoStatus(env, uid), 200, cors);
  if (p === '/promo/daily' && req.method === 'POST') { const r = await dailyClaim(env, uid); return json(r, 200, cors); }
  if (p === '/promo/items/ack' && req.method === 'POST') {
    const ids = (Array.isArray(b.ids) ? b.ids : []).map(String).filter(s => /^ig:[A-Z0-9]{4,40}$/.test(s)).slice(0, 50);
    for (const id of ids) await env.DB.prepare('UPDATE item_grants SET applied_at = ? WHERE id = ? AND uid = ? AND applied_at IS NULL').bind(now(), id, uid).run();
    return json({ ok: true, items: await itemsPending(env, uid) }, 200, cors);
  }
  return json({ error: 'not found' }, 404, cors);
}

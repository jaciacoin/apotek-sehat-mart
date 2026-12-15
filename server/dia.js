// =====================================================================
// v5.11 — 💎 SERVER-AUTHORITATIVE (Cloudflare Worker + D1). Saldo di D1 = sumber kebenaran.
// Semua permintaan: Authorization: Bearer <Firebase ID token> (diverifikasi di auth.js → uid).
//
//   GET  /dia/balance                 saldo server {balance, imported, gifts}
//   POST /dia/sync {local, ops[]}     impor sekali + jalankan antrean op klien (idempoten per op.id)
//   POST /dia/spend {op, amount, reason}   belanja 💎 atomik (ditolak bila saldo kurang)
//   GET  /dia/ledger                  30 mutasi terakhir
//   POST /gift/send {op, toCode, toUid?, amount, msg, fromName, fromApotek, fromCode, level?}
//   GET  /gift/inbox                  hadiah 💎 belum diklaim
//   POST /gift/claim {id} | {all:true}
//
// Atomik: setiap mutasi = satu D1 batch (transaksi) [buat baris saldo bila belum ada, INSERT ledger(id unik), UPDATE saldo].
// CHECK (diamonds >= 0) membatalkan seluruh batch bila saldo kurang; PRIMARY KEY ledger.id = kunci idempoten.
// =====================================================================
import { authUser, accountCreatedAt, firestoreGet } from './auth.js';
import { onTopupPaid } from './promo.js';

export const POLICY = {
  importCap: 5000,          // impor saldo klien lama maks 5.000 💎 + total top-up DOKU lunas yang sudah diklaim klien lama
  earnDayCap: 10,           // 💎 hasil main (roda/kotak/dll) maks 10/hari (WIB) per akun
  rankMax: 50,              // hadiah juara bulanan maks 50 💎, sekali per bulan (kunci rank:YYYY-MM)
  giftFee: 0.10, giftMinLevel: 8, giftMinAgeDays: 3, giftSendsPerDay: 50,
  maxOps: 50, maxAmount: 1e9, devGrant: 1000000
};
const now = () => Date.now();
const WIB = 7 * 3600e3;
export const dayStartWib = (t = now()) => Math.floor((t + WIB) / 864e5) * 864e5 - WIB;
const json = (obj, status, cors) => new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(cors || {}) } });
const int = v => { const n = Math.trunc(Number(v)); return Number.isFinite(n) ? n : NaN; };
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

// Satu-satunya jalan mengubah saldo. → {ok:true} | {ok:true, replay:true} | {ok:false, code:'insufficient'}
export async function applyDelta(env, uid, id, delta, reason, ref, extra = []) {
  const ts = now(), DB = env.DB;
  try {
    await DB.batch([
      DB.prepare('INSERT INTO balances (uid, diamonds, updated) SELECT ?, 0, ? WHERE NOT EXISTS (SELECT 1 FROM balances WHERE uid = ?)').bind(uid, ts, uid),
      DB.prepare('INSERT INTO ledger (id, uid, delta, reason, ref, ts) VALUES (?, ?, ?, ?, ?, ?)').bind(id, uid, delta, reason, String(ref || '').slice(0, 160), ts),
      DB.prepare('UPDATE balances SET diamonds = diamonds + ?, updated = ? WHERE uid = ?').bind(delta, ts, uid),
      ...extra
    ]);
    return { ok: true };
  } catch (e) {
    const m = String((e && (e.message || (e.cause && e.cause.message))) || e);
    if (/UNIQUE|PRIMARY KEY/i.test(m)) return { ok: true, replay: true };
    if (/CHECK constraint/i.test(m)) return { ok: false, code: 'insufficient' };
    throw e;
  }
}
export async function balanceOf(env, uid) { const r = await env.DB.prepare('SELECT diamonds FROM balances WHERE uid = ?').bind(uid).first(); return r ? r.diamonds : 0; }
const hasLedger = async (env, id) => !!(await env.DB.prepare('SELECT 1 AS x FROM ledger WHERE id = ?').bind(id).first());
const giftCount = async (env, uid) => ((await env.DB.prepare('SELECT COUNT(*) AS n FROM gifts WHERE to_uid = ? AND claimed_at IS NULL').bind(uid).first()) || {}).n || 0;

// Top-up DOKU: dipanggil dari alur notify/check-status/klaim yang SUDAH terverifikasi. Idempoten per invoice.
export async function creditTopup(env, order) {
  if (!order || order.status !== 'PAID') return { ok: false };
  const r = await applyDelta(env, order.uid, 'tu:' + order.invoice, order.diamonds, 'topup', order.invoice);
  // v5.12: bonus top-up pertama & item paket promo (idempoten). baseNew = kredit dasar baru saja tercatat.
  try { await onTopupPaid(env, order, r.ok && !r.replay); } catch (e) { console.log('promo credit error', e && e.stack); }
  return r;
}

// Migrasi sekali: saldo klien lama → server (dibatasi). Lihat POLICY.importCap.
export async function ensureImport(env, user, local) {
  const id = 'imp:' + user.uid; if (await hasLedger(env, id)) return null;
  if (local === undefined || local === null || !Number.isFinite(Number(local))) return null;
  const raw = Math.max(0, Math.min(int(local) || 0, 1e12));
  const old = "o.uid = ? AND o.status = 'PAID' AND o.claimed_at IS NOT NULL AND (o.claim_nonce IS NULL OR o.claim_nonce NOT LIKE 'v511-%')";
  const paid = ((await env.DB.prepare('SELECT COALESCE(SUM(o.diamonds), 0) AS s FROM orders o WHERE ' + old).bind(user.uid).first()) || {}).s || 0;
  const dbl = ((await env.DB.prepare("SELECT COALESCE(SUM(l.delta), 0) AS s FROM ledger l JOIN orders o ON o.invoice = l.ref WHERE l.uid = ? AND l.reason = 'topup' AND " + old).bind(user.uid, user.uid).first()) || {}).s || 0;
  const cap = POLICY.importCap + paid, amount = Math.max(0, Math.min(raw, cap) - dbl);
  const r = await applyDelta(env, user.uid, id, amount, 'import', 'raw=' + raw + ' cap=' + cap + ' dbl=' + dbl);
  return r.replay ? null : { amount, raw, cap, capped: raw > cap };
}
export async function devGrant(env, user) {
  const dev = String(env.DEV_EMAIL || 'dekasaputra1197@gmail.com').toLowerCase();
  if (!user.email || user.email !== dev || user.emailVerified !== true) return 0;
  const id = 'dev:' + dev; if (await hasLedger(env, id)) return 0;
  const r = await applyDelta(env, user.uid, id, POLICY.devGrant, 'dev-grant', dev); return r.ok && !r.replay ? POLICY.devGrant : 0;
}

async function doOp(env, user, op) {
  const uid = user.uid, id = String((op && op.id) || '');
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(id)) return { id, ok: false, final: true, code: 'bad-id' };
  const d = int(op.d), r = clean(op.r, 40).replace(/[^\w:.\- ]/g, '') || 'game';
  if (!Number.isFinite(d) || d === 0 || Math.abs(d) > POLICY.maxAmount) return { id, ok: false, final: true, code: 'bad-amount' };
  if (d < 0) { const x = await applyDelta(env, uid, 'op:' + uid + ':' + id, d, 'spend', r); return x.ok ? { id, ok: true, final: true, replay: !!x.replay } : { id, ok: false, final: true, code: x.code }; }
  if (/^rank:\d{4}-\d{2}$/.test(r)) { // juara bulanan: sekali per bulan, maks POLICY.rankMax
    if (d > POLICY.rankMax) return { id, ok: false, final: true, code: 'earn-cap' };
    const x = await applyDelta(env, uid, 'ek:' + uid + ':' + r, d, 'earn', r); return { id, ok: !x.replay, final: true, replay: !!x.replay, code: x.replay ? 'already' : undefined };
  }
  const lid = 'op:' + uid + ':' + id; if (await hasLedger(env, lid)) return { id, ok: true, final: true, replay: true };
  const used = ((await env.DB.prepare("SELECT COALESCE(SUM(delta), 0) AS s FROM ledger WHERE uid = ? AND reason = 'earn' AND ref NOT LIKE 'rank:%' AND ts >= ?").bind(uid, dayStartWib()).first()) || {}).s || 0;
  const g = Math.min(d, POLICY.earnDayCap - used); if (g <= 0) return { id, ok: false, final: true, code: 'earn-cap' };
  const x = await applyDelta(env, uid, lid, g, 'earn', r); return { id, ok: true, final: true, granted: g, partial: g < d, replay: !!x.replay };
}

async function giftSend(env, user, b, cors) {
  const op = String(b.op || ''); if (!/^[A-Za-z0-9_-]{6,64}$/.test(op)) return json({ error: 'op tidak valid' }, 400, cors);
  const a = int(b.amount); if (!(a >= 1) || a > POLICY.maxAmount) return json({ error: 'Jumlah minimal 1 💎.' }, 400, cors);
  const fee = Math.ceil(a * POLICY.giftFee), total = a + fee, lid = 'gs:' + user.uid + ':' + op;
  const prev = await env.DB.prepare('SELECT ref FROM ledger WHERE id = ?').bind(lid).first();
  if (prev) return json({ ok: true, replay: true, id: prev.ref, amount: a, fee, balance: await balanceOf(env, user.uid) }, 200, cors);
  if (user.emailVerified !== true) return json({ error: 'Verifikasi email dulu.', code: 'verify' }, 403, cors);
  const created = await accountCreatedAt(env, user), age = created ? (now() - created) / 864e5 : 0;
  if (age < POLICY.giftMinAgeDays) return json({ error: 'Akun harus berumur ≥ ' + POLICY.giftMinAgeDays + ' hari (server: ' + age.toFixed(1) + ' hari).', code: 'age' }, 403, cors);
  let level = 0, toUid = '';
  const code = String(b.toCode || '').toUpperCase();
  if (user.mock) { level = int(b.level) || 0; toUid = clean(b.toUid, 128); }
  else {
    try { const p = await firestoreGet(env, user, 'players/' + encodeURIComponent(user.uid), ['level']); level = (p && int(p.level)) || 0; } catch (e) { return json({ error: 'Gagal membaca level di server, coba lagi.', code: 'level-read' }, 503, cors); }
    if (!/^[A-Z0-9]{6}$/.test(code)) return json({ error: 'Kode penerima tidak valid.', code: 'to' }, 400, cors);
    try { const c = await firestoreGet(env, user, 'playerCodes/' + code, ['uid']); toUid = (c && c.uid) || ''; } catch (e) { return json({ error: 'Gagal memeriksa penerima, coba lagi.', code: 'to-read' }, 503, cors); }
    if (b.toUid && toUid && b.toUid !== toUid) return json({ error: 'Penerima tidak cocok dengan kodenya.', code: 'to' }, 400, cors);
  }
  if (level < POLICY.giftMinLevel) return json({ error: 'Butuh Level ' + POLICY.giftMinLevel + ' (server membaca Lv ' + level + ' dari simpanan cloud).', code: 'level' }, 403, cors);
  if (!toUid) return json({ error: 'Penerima tidak ditemukan.', code: 'to' }, 404, cors);
  if (toUid === user.uid) return json({ error: 'Tidak bisa mengirim ke diri sendiri.', code: 'self' }, 400, cors);
  const sent = ((await env.DB.prepare('SELECT COUNT(*) AS n FROM gifts WHERE from_uid = ? AND created >= ?').bind(user.uid, dayStartWib()).first()) || {}).n || 0;
  if (sent >= POLICY.giftSendsPerDay) return json({ error: 'Batas ' + POLICY.giftSendsPerDay + ' kiriman per hari tercapai.', code: 'rate' }, 429, cors);
  const gid = ('g_' + user.uid.slice(0, 12) + '_' + op).slice(0, 90), ts = now();
  const ins = env.DB.prepare('INSERT INTO gifts (id, from_uid, to_uid, amount, fee, msg, from_name, from_apotek, from_code, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(gid, user.uid, toUid, a, fee, clean(b.msg, 60), clean(b.fromName, 24), clean(b.fromApotek, 24), clean(b.fromCode, 8), ts);
  const x = await applyDelta(env, user.uid, lid, -total, 'gift-send', gid, [ins]);
  if (!x.ok) return json({ error: '💎 di server tidak cukup (butuh ' + total + ').', code: 'insufficient', balance: await balanceOf(env, user.uid) }, 409, cors);
  return json({ ok: true, replay: !!x.replay, id: gid, amount: a, fee, total, toUid, balance: await balanceOf(env, user.uid) }, 200, cors);
}

async function giftClaim(env, user, b, cors) {
  const q = b.all ? env.DB.prepare('SELECT * FROM gifts WHERE to_uid = ? AND claimed_at IS NULL ORDER BY created LIMIT 100').bind(user.uid)
    : env.DB.prepare('SELECT * FROM gifts WHERE to_uid = ? AND id = ? AND claimed_at IS NULL').bind(user.uid, String(b.id || ''));
  const { results } = await q.all(); const claimed = []; let total = 0;
  for (const g of results || []) {
    const up = env.DB.prepare('UPDATE gifts SET claimed_at = ? WHERE id = ? AND to_uid = ? AND claimed_at IS NULL').bind(now(), g.id, user.uid);
    const x = await applyDelta(env, user.uid, 'gc:' + g.id, g.amount, 'gift-claim', g.id, [up]);
    if (x.ok && !x.replay) { claimed.push({ id: g.id, amount: g.amount, fromApotek: g.from_apotek }); total += g.amount; }
  }
  if (!b.all && !claimed.length) return json({ ok: false, error: 'Hadiah tidak ditemukan / sudah diklaim.', balance: await balanceOf(env, user.uid) }, 404, cors);
  return json({ ok: true, claimed, total, balance: await balanceOf(env, user.uid) }, 200, cors);
}

export async function diaRoute(req, env, url, cors) {
  const user = await authUser(req, env);
  if (!user) return json({ error: 'Login dulu (sesi tidak valid).', code: 'auth' }, 401, cors);
  let b = {}; if (req.method === 'POST') { try { b = await req.json(); } catch (e) { b = {}; } if (!b || typeof b !== 'object') b = {}; }
  const p = url.pathname, uid = user.uid;
  if (p === '/dia/balance' && req.method === 'GET') {
    const dg = await devGrant(env, user);
    return json({ balance: await balanceOf(env, uid), imported: await hasLedger(env, 'imp:' + uid), devGrant: dg, gifts: await giftCount(env, uid), policy: POLICY }, 200, cors);
  }
  if (p === '/dia/sync' && req.method === 'POST') {
    const imp = await ensureImport(env, user, b.local), dg = await devGrant(env, user);
    const ops = Array.isArray(b.ops) ? b.ops.slice(0, POLICY.maxOps) : [], results = [];
    for (const op of ops) results.push(await doOp(env, user, op));
    return json({ balance: await balanceOf(env, uid), imported: imp, devGrant: dg, results, gifts: await giftCount(env, uid), ts: now() }, 200, cors);
  }
  if (p === '/dia/spend' && req.method === 'POST') {
    const a = int(b.amount); if (!(a >= 1)) return json({ error: 'jumlah tidak valid' }, 400, cors);
    const r = await doOp(env, user, { id: b.op, d: -a, r: b.reason });
    return json({ ...r, balance: await balanceOf(env, uid) }, r.ok ? 200 : (r.code === 'insufficient' ? 409 : 400), cors);
  }
  if (p === '/dia/ledger' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT delta, reason, ref, ts FROM ledger WHERE uid = ? ORDER BY ts DESC LIMIT 30').bind(uid).all();
    return json({ balance: await balanceOf(env, uid), ledger: results || [] }, 200, cors);
  }
  if (p === '/gift/send' && req.method === 'POST') return giftSend(env, user, b, cors);
  if (p === '/gift/inbox' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT id, amount, msg, from_name, from_apotek, from_code, created FROM gifts WHERE to_uid = ? AND claimed_at IS NULL ORDER BY created DESC LIMIT 100').bind(uid).all();
    return json({ gifts: (results || []).map(g => ({ id: g.id, type: 'diamond', amount: g.amount, msg: g.msg, fromName: g.from_name, fromApotek: g.from_apotek, fromCode: g.from_code, createdAt: g.created, server: true })) }, 200, cors);
  }
  if (p === '/gift/claim' && req.method === 'POST') return giftClaim(env, user, b, cors);
  return json({ error: 'not found' }, 404, cors);
}

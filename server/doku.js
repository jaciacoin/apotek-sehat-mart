// =====================================================================
// Apotek Sehat Mart — server top-up 💎 via DOKU Checkout (Cloudflare Worker + D1, paket gratis)
// v5.8.0. TIDAK ADA RAHASIA DI FILE INI. Semua kunci = Worker secret (wrangler secret put).
//
// Endpoint (game → Worker, header Authorization: Bearer <Firebase ID token>):
//   GET  /health                     cek hidup (tanpa login)
//   GET  /packages                   daftar paket (harga ditentukan SERVER)
//   POST /orders  {packageId}        buat pesanan + sesi DOKU Checkout → {invoice, paymentUrl}
//   GET  /orders                     riwayat top-up pemain (20 terakhir)
//   GET  /orders/<invoice>           status satu pesanan (rekonsiliasi ke DOKU Check Status bila masih PENDING)
//   POST /orders/<invoice>/claim {nonce}   klaim 💎 SEKALI per pesanan (idempoten per nonce)
// DOKU → Worker:
//   POST /doku/notify                HTTP Notification (signature HMACSHA256 diverifikasi)
//
// Secret: DOKU_CLIENT_ID, DOKU_SECRET_KEY.   Binding: DB (D1).
// Vars: DOKU_PRODUCTION ("true"/"false"), FIREBASE_WEB_API_KEY (publik), ALLOWED_ORIGIN, GAME_URL, PUBLIC_URL (opsional)
// =====================================================================

// Harga = sumber kebenaran (klien hanya mengirim packageId). Samakan dengan data58.js.
export const PACKAGES = {
  t10: { diamonds: 40, idr: 10000, name: 'Kantong 40 Permata' },
  t25: { diamonds: 110, idr: 25000, name: 'Kotak 110 Permata' },
  t50: { diamonds: 230, idr: 50000, name: 'Peti 230 Permata' },
  t100: { diamonds: 500, idr: 100000, name: 'Brankas 500 Permata' }
};
export const NOTIFY_PATH = '/doku/notify';
const MAX_PENDING_PER_HOUR = 6;
import { authUser } from './auth.js';
import { diaRoute, creditTopup, balanceOf } from './dia.js';
import { promoPack, promoOrderCheck, promoRoute } from './promo.js';

const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
export async function digestB64(body) { return b64(await crypto.subtle.digest('SHA-256', enc.encode(body))); }
export function dokuTimestamp(d = new Date()) { return d.toISOString().slice(0, 19) + 'Z'; }
// Komponen signature DOKU (non-SNAP): baris "Nama:nilai" dipisah \n, Digest hanya bila ada body.
export function signatureComponent({ clientId, requestId, timestamp, target, digest }) {
  return 'Client-Id:' + clientId + '\nRequest-Id:' + requestId + '\nRequest-Timestamp:' + timestamp + '\nRequest-Target:' + target + (digest ? '\nDigest:' + digest : '');
}
export async function hmacB64(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
export async function dokuSignature(secret, parts) { return 'HMACSHA256=' + await hmacB64(secret, signatureComponent(parts)); }
export function timingSafeEqual(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

// Verifikasi HTTP Notification DOKU: Signature dihitung ulang dari header + path Notification URL + Digest(body mentah)
export async function verifyDokuNotification(headers, rawBody, target, env) {
  const clientId = headers.get('Client-Id'), requestId = headers.get('Request-Id'), timestamp = headers.get('Request-Timestamp'), sig = headers.get('Signature');
  if (!clientId || !requestId || !timestamp || !sig) return false;
  if (!timingSafeEqual(clientId, env.DOKU_CLIENT_ID)) return false;
  const expected = await dokuSignature(env.DOKU_SECRET_KEY, { clientId, requestId, timestamp, target, digest: await digestB64(rawBody) });
  return timingSafeEqual(expected, sig.trim());
}

const dokuApi = env => env.DOKU_PRODUCTION === 'true' ? 'https://api.doku.com' : 'https://api-sandbox.doku.com';
async function dokuRequest(env, method, path, bodyObj) {
  const requestId = crypto.randomUUID(), timestamp = dokuTimestamp(), body = bodyObj ? JSON.stringify(bodyObj) : '';
  const signature = await dokuSignature(env.DOKU_SECRET_KEY, { clientId: env.DOKU_CLIENT_ID, requestId, timestamp, target: path, digest: body ? await digestB64(body) : '' });
  const r = await fetch(dokuApi(env) + path, { method, headers: { 'Client-Id': env.DOKU_CLIENT_ID, 'Request-Id': requestId, 'Request-Timestamp': timestamp, Signature: signature, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body || undefined });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, json: j };
}

// ---- (lama, v5.8) verifikasi lewat Identity Toolkit — v5.11 memakai auth.js (RS256 kunci publik Google) ----
async function firebaseUserLegacy(env, idToken) {
  if (!idToken) return null;
  if (env.DEV_ALLOW_MOCK_TOKENS === '1' && idToken.startsWith('mock-token-')) return { uid: idToken.slice(11), email: 'mock@local' }; // HANYA uji lokal
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(env.FIREBASE_WEB_API_KEY), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
  if (!r.ok) return null; const j = await r.json().catch(() => ({})); const u = j.users && j.users[0];
  return u && !u.disabled ? { uid: u.localId, email: u.email || '' } : null;
}

const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });
const now = () => Date.now();
const pub = o => o && ({ invoice: o.invoice, packageId: o.package_id, diamonds: o.diamonds, amount: o.amount, status: o.status, paymentUrl: o.status === 'PENDING' && o.expires_at > now() ? o.payment_url : '', channel: o.channel || '', createdAt: o.created_at, paidAt: o.paid_at || 0, expiresAt: o.expires_at, claimed: !!o.claimed_at });
export function newInvoice() { const r = crypto.getRandomValues(new Uint8Array(6)); return ('ASM' + now().toString(36) + [...r].map(b => (b % 36).toString(36)).join('')).toUpperCase().slice(0, 30); } // tanpa simbol (aman untuk semua kanal)

async function createOrder(req, env, user, cors) {
  let body = {}; try { body = await req.json(); } catch (e) {}
  const pkg = PACKAGES[body.packageId] || promoPack(env, String(body.packageId || '')); if (!pkg) return json({ error: 'Paket tidak dikenal.' }, 400, cors);
  if (!PACKAGES[body.packageId]) { const pc = await promoOrderCheck(env, user.uid, body.packageId); if (pc) return json({ error: pc.error, code: pc.code }, pc.status, cors); } // v5.12: syarat paket promo dicek server
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE uid = ? AND status = 'PENDING' AND created_at > ?").bind(user.uid, now() - 3600e3).first();
  if (recent && recent.n >= MAX_PENDING_PER_HOUR) return json({ error: 'Terlalu banyak pesanan belum dibayar. Selesaikan atau tunggu sebentar.' }, 429, cors);
  const invoice = newInvoice(), dueMin = 60, game = (env.GAME_URL || 'https://jaciacoin.github.io/apotek-sehat-mart/');
  const back = game + (game.includes('?') ? '&' : '?') + 'topup=' + invoice;
  const origin = env.PUBLIC_URL || new URL(req.url).origin;
  const payload = {
    order: { amount: pkg.idr, invoice_number: invoice, currency: 'IDR', callback_url: back, callback_url_cancel: back, callback_url_result: back, language: 'ID', auto_redirect: true, disable_retry_payment: false,
      line_items: [{ id: body.packageId, name: pkg.name, quantity: 1, price: pkg.idr, sku: body.packageId, category: 'digital-goods' }] },
    payment: { payment_due_date: dueMin },
    customer: { id: user.uid.slice(0, 40), name: 'Pemain ASM', email: user.email || undefined },
    additional_info: { override_notification_url: origin + NOTIFY_PATH }
  };
  await env.DB.prepare('INSERT INTO orders (invoice, uid, email, package_id, diamonds, amount, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(invoice, user.uid, user.email || '', body.packageId, pkg.diamonds, pkg.idr, 'PENDING', now(), now() + dueMin * 60e3).run();
  const d = await dokuRequest(env, 'POST', '/checkout/v1/payment', payload);
  const url = d.json && d.json.response && d.json.response.payment && d.json.response.payment.url;
  if (!d.ok || !url) {
    await env.DB.prepare("UPDATE orders SET status = 'FAILED', note = ? WHERE invoice = ?").bind(('create ' + d.status + ' ' + JSON.stringify(d.json && (d.json.message || d.json.error) || '')).slice(0, 300), invoice).run();
    console.log('doku create failed', d.status, JSON.stringify(d.json).slice(0, 300));
    return json({ error: 'Gagal membuat pembayaran DOKU (' + d.status + ').' }, 502, cors);
  }
  await env.DB.prepare('UPDATE orders SET payment_url = ? WHERE invoice = ?').bind(url, invoice).run();
  return json({ invoice, paymentUrl: url, amount: pkg.idr, diamonds: pkg.diamonds, expiresAt: now() + dueMin * 60e3 }, 200, cors);
}

// Tandai lunas SEKALI (UPDATE bersyarat = atomik di D1). Nominal & status harus cocok.
export async function markPaid(env, invoice, amount, channel, source) {
  const o = await env.DB.prepare('SELECT * FROM orders WHERE invoice = ?').bind(invoice).first();
  if (!o) return { ok: false, reason: 'unknown order' };
  if (Math.round(Number(amount)) !== o.amount) return { ok: false, reason: 'amount mismatch' };
  const r = await env.DB.prepare("UPDATE orders SET status = 'PAID', paid_at = ?, channel = ?, note = ? WHERE invoice = ? AND status != 'PAID'").bind(now(), String(channel || '').slice(0, 60), source, invoice).run();
  // v5.11: kredit 💎 langsung ke saldo server (D1), idempoten per invoice (ledger id tu:<invoice>)
  await creditTopup(env, { ...o, status: 'PAID' });
  return { ok: true, changed: (r.meta && r.meta.changes) || 0 };
}

async function notify(req, env) {
  const raw = await req.text();
  if (!(await verifyDokuNotification(req.headers, raw, NOTIFY_PATH, env))) { console.log('notify bad signature'); return json({ ok: false, error: 'invalid signature' }, 401); }
  let n; try { n = JSON.parse(raw); } catch (e) { return json({ ok: false }, 400); }
  const invoice = n.order && n.order.invoice_number, status = n.transaction && n.transaction.status, reqId = req.headers.get('Request-Id');
  if (!invoice) return json({ ok: true, ignored: 'no invoice' });
  await env.DB.prepare('INSERT OR IGNORE INTO notifications (request_id, invoice, status, received_at) VALUES (?, ?, ?, ?)').bind(reqId, invoice, String(status || ''), now()).run();
  if (status === 'SUCCESS') {
    const res = await markPaid(env, invoice, n.order.amount, (n.channel && n.channel.id) || (n.service && n.service.id), 'notify');
    if (!res.ok) { console.log('notify reject', invoice, res.reason); return json({ ok: true, ignored: res.reason }); } // 200 agar DOKU tidak mengulang terus; pesanan tidak dikredit
    return json({ ok: true, credited: res.changed === 1, duplicate: res.changed === 0 });
  }
  if (status === 'FAILED' || status === 'EXPIRED') await env.DB.prepare("UPDATE orders SET status = ? WHERE invoice = ? AND status = 'PENDING'").bind(status, invoice).run();
  return json({ ok: true, status });
}

// Cadangan bila notifikasi terlambat: tanya DOKU Check Status (≥60 dtk setelah dibuat, maks tiap 30 dtk)
async function reconcile(env, o) {
  if (o.status !== 'PENDING' || now() - o.created_at < 60e3 || now() - (o.checked_at || 0) < 30e3) return o;
  await env.DB.prepare('UPDATE orders SET checked_at = ? WHERE invoice = ?').bind(now(), o.invoice).run();
  const d = await dokuRequest(env, 'GET', '/orders/v1/status/' + encodeURIComponent(o.invoice));
  const st = d.json && d.json.transaction && d.json.transaction.status;
  if (d.ok && st === 'SUCCESS' && d.json.order && d.json.order.invoice_number === o.invoice) await markPaid(env, o.invoice, d.json.order.amount, (d.json.channel && d.json.channel.id) || '', 'check-status');
  else if (d.ok && st === 'EXPIRED') await env.DB.prepare("UPDATE orders SET status = 'EXPIRED' WHERE invoice = ? AND status = 'PENDING'").bind(o.invoice).run();
  else if (o.expires_at + 30 * 60e3 < now()) await env.DB.prepare("UPDATE orders SET status = 'EXPIRED' WHERE invoice = ? AND status = 'PENDING'").bind(o.invoice).run();
  return env.DB.prepare('SELECT * FROM orders WHERE invoice = ?').bind(o.invoice).first();
}

// Klaim: 💎 diberikan ke akun SEKALI. nonce dibuat & disimpan game sebelum memanggil → aman diulang bila koneksi putus.
async function claim(req, env, user, invoice, cors) {
  let body = {}; try { body = await req.json(); } catch (e) {}
  const nonce = String(body.nonce || ''); if (!/^[A-Za-z0-9-]{8,64}$/.test(nonce)) return json({ error: 'nonce tidak valid' }, 400, cors);
  const r = await env.DB.prepare("UPDATE orders SET claimed_at = ?, claim_nonce = ? WHERE invoice = ? AND uid = ? AND status = 'PAID' AND claimed_at IS NULL").bind(now(), nonce, invoice, user.uid).run();
  const o = await env.DB.prepare('SELECT * FROM orders WHERE invoice = ? AND uid = ?').bind(invoice, user.uid).first();
  if (!o) return json({ error: 'Pesanan tidak ditemukan.' }, 404, cors);
  if (o.status !== 'PAID') return json({ ok: false, status: o.status }, 409, cors);
  if ((r.meta && r.meta.changes) === 1 || o.claim_nonce === nonce) { await creditTopup(env, o); return json({ ok: true, invoice, diamonds: o.diamonds, serverCredited: true, balance: await balanceOf(env, user.uid) }, 200, cors); } // v5.11: pesanan lunas sebelum v5.11 ikut dikredit (idempoten)
  return json({ ok: false, alreadyClaimed: true }, 409, cors);
}

export const handler = {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
    const cors = { 'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : (allowed[0] || ''), 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', Vary: 'Origin' };
    try {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (url.pathname === '/health') return json({ ok: true, provider: 'doku', dia: '5.12', production: env.DOKU_PRODUCTION === 'true', configured: !!(env.DOKU_CLIENT_ID && env.DOKU_SECRET_KEY) }, 200, cors);
      if (url.pathname === '/packages') return json({ packages: PACKAGES }, 200, cors);
      if (url.pathname === NOTIFY_PATH && req.method === 'POST') return await notify(req, env);
      if (url.pathname.startsWith('/dia/') || url.pathname.startsWith('/gift/')) return await diaRoute(req, env, url, cors);
      if (url.pathname.startsWith('/promo/')) return await promoRoute(req, env, url, cors); // v5.12
      if (url.pathname === '/orders' || url.pathname.startsWith('/orders/')) {
        const user = await authUser(req, env);
        if (!user) return json({ error: 'Login dulu (sesi tidak valid).' }, 401, cors);
        const parts = url.pathname.split('/').filter(Boolean); // ['orders', inv?, 'claim'?]
        if (parts.length === 1 && req.method === 'POST') return await createOrder(req, env, user, cors);
        if (parts.length === 1 && req.method === 'GET') {
          const { results } = await env.DB.prepare('SELECT * FROM orders WHERE uid = ? ORDER BY created_at DESC LIMIT 20').bind(user.uid).all();
          const list = []; for (const o of results || []) list.push(pub(o.status === 'PENDING' && list.length < 3 ? await reconcile(env, o) : o));
          return json({ orders: list }, 200, cors);
        }
        const inv = decodeURIComponent(parts[1] || '');
        if (parts.length === 2 && req.method === 'GET') { const o = await env.DB.prepare('SELECT * FROM orders WHERE invoice = ? AND uid = ?').bind(inv, user.uid).first(); return o ? json({ order: pub(await reconcile(env, o)) }, 200, cors) : json({ error: 'Pesanan tidak ditemukan.' }, 404, cors); }
        if (parts.length === 3 && parts[2] === 'claim' && req.method === 'POST') return await claim(req, env, user, inv, cors);
      }
      return json({ error: 'not found' }, 404, cors);
    } catch (e) { console.log('error', e && e.message); return json({ ok: false, error: 'server error' }, 500, cors); }
  }
};

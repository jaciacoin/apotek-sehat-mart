// =====================================================================
// Apotek Sehat Mart — server pembayaran top-up 💎 (Cloudflare Worker, paket gratis)
// STATUS: SIAP DEPLOY TAPI BELUM DI-DEPLOY. Tidak ada rahasia di file ini.
//
// Endpoint:
//   POST /create-transaction   (dipanggil game; header Authorization: Bearer <Firebase ID token>)
//   POST /webhook              (dipanggil Midtrans: HTTP Notification)
//   GET  /health
//
// Rahasia (wrangler secret put …) — JANGAN ditulis di kode/repo:
//   MIDTRANS_SERVER_KEY          Server Key Midtrans (izin: Snap Checkout=Write, Core API=Read)
//   MIDTRANS_SIGNATURE_KEY       Signature Secret Key Midtrans (verifikasi webhook, sejak 28 Okt 2026)
//   MIDTRANS_SIGNATURE_KEY_OLD   (opsional, hanya saat rotasi kunci)
//   GCP_SERVICE_ACCOUNT          JSON service account Firebase (peran: Cloud Datastore User)
// Variabel biasa (wrangler.toml [vars]):
//   MIDTRANS_PRODUCTION="false" | FIREBASE_PROJECT_ID | FIREBASE_WEB_API_KEY (publik) | ALLOWED_ORIGIN
// =====================================================================

// Harga ditentukan SERVER (klien hanya mengirim packageId). Samakan dengan web/data4.js.
export const PACKAGES = {
  p60: { diamonds: 60, idr: 15000, name: 'Kantong Permata 60' },
  p330: { diamonds: 330, idr: 69000, name: 'Kotak Permata 330' },
  p700: { diamonds: 700, idr: 139000, name: 'Peti Permata 700' },
  p1500: { diamonds: 1500, idr: 279000, name: 'Brankas Permata 1500' },
  starter: { diamonds: 150, idr: 29000, cash: 500000, once: true, name: 'Paket Pemula' }
};
const ENABLED_PAYMENTS = ['other_qris', 'bca_va', 'bni_va', 'bri_va', 'permata_va', 'echannel', 'cimb_va', 'other_va'];

const enc = new TextEncoder();
const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...headers } });
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlStr = s => b64url(enc.encode(s));
export async function sha512hex(s) { return hex(await crypto.subtle.digest('SHA-512', enc.encode(s))); }
export function timingSafeEqual(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

// ---- verifikasi tanda tangan webhook Midtrans ----
export async function verifyMidtransSignature(n, keys) {
  if (!n || !n.order_id || !n.status_code || !n.gross_amount || !n.signature_key) return false;
  for (const k of keys.filter(Boolean)) { if (timingSafeEqual(await sha512hex(n.order_id + n.status_code + n.gross_amount + k), String(n.signature_key).toLowerCase())) return true; }
  return false;
}

// ---- token akses Google dari service account (JWT RS256 → OAuth) ----
let tokenCache = { token: null, exp: 0 };
function pemToDer(pem) { const b = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''); const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
export async function signServiceJwt(sa, nowSec = Math.floor(Date.now() / 1000)) {
  const header = { alg: 'RS256', typ: 'JWT' };
  const claim = { iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: nowSec, exp: nowSec + 3600 };
  const unsigned = b64urlStr(JSON.stringify(header)) + '.' + b64urlStr(JSON.stringify(claim));
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  return unsigned + '.' + b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(unsigned)));
}
async function googleToken(env) {
  if (tokenCache.token && Date.now() < tokenCache.exp - 60000) return tokenCache.token;
  const sa = JSON.parse(env.GCP_SERVICE_ACCOUNT);
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + (await signServiceJwt(sa)) });
  const j = await r.json(); if (!r.ok) throw new Error('google token ' + r.status);
  tokenCache = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 }; return tokenCache.token;
}

// ---- Firestore REST (service account melewati security rules — hanya server yang boleh menulis wallet) ----
const fsBase = env => `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
const fsName = (env, path) => `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
const toFs = v => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : typeof v === 'number' ? { doubleValue: v } : v === null ? { nullValue: null } : v instanceof Date ? { timestampValue: v.toISOString() } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toFs(x)])) } };
const fromFs = f => f == null ? null : 'stringValue' in f ? f.stringValue : 'integerValue' in f ? Number(f.integerValue) : 'doubleValue' in f ? f.doubleValue : 'booleanValue' in f ? f.booleanValue : 'timestampValue' in f ? f.timestampValue : 'mapValue' in f ? Object.fromEntries(Object.entries(f.mapValue.fields || {}).map(([k, x]) => [k, fromFs(x)])) : null;
async function fsGet(env, path) {
  const r = await fetch(`${fsBase(env)}/${path}`, { headers: { Authorization: 'Bearer ' + await googleToken(env) } });
  if (r.status === 404) return null; if (!r.ok) throw new Error('firestore get ' + r.status);
  const d = await r.json(); return { data: Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, fromFs(v)])), updateTime: d.updateTime };
}
async function fsCommit(env, writes) {
  const r = await fetch(`${fsBase(env)}:commit`, { method: 'POST', headers: { Authorization: 'Bearer ' + await googleToken(env), 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) });
  if (!r.ok) { const t = await r.text(); const e = new Error('firestore commit ' + r.status); e.status = r.status; e.body = t.slice(0, 300); throw e; }
  return r.json();
}

// ---- verifikasi Firebase ID token (via Identity Toolkit accounts:lookup) ----
async function firebaseUser(env, idToken) {
  if (!idToken) return null;
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.FIREBASE_WEB_API_KEY)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
  if (!r.ok) return null; const j = await r.json(); const u = j.users && j.users[0];
  return u ? { uid: u.localId, email: u.email || '', emailVerified: !!u.emailVerified } : null;
}

const midBase = env => env.MIDTRANS_PRODUCTION === 'true' ? { snap: 'https://app.midtrans.com', api: 'https://api.midtrans.com' } : { snap: 'https://app.sandbox.midtrans.com', api: 'https://api.sandbox.midtrans.com' };
const basic = key => 'Basic ' + btoa(key + ':');

async function createTransaction(req, env, cors) {
  const user = await firebaseUser(env, (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
  if (!user) return json({ error: 'Login dulu (token tidak valid).' }, 401, cors);
  let body = {}; try { body = await req.json(); } catch (e) {}
  const pkg = PACKAGES[body.packageId]; if (!pkg) return json({ error: 'Paket tidak dikenal.' }, 400, cors);
  if (pkg.once) { const pl = await fsGet(env, `players/${user.uid}`); if (pl && pl.data.wallet && pl.data.wallet.starter) return json({ error: 'Paket pemula hanya sekali.' }, 409, cors); }
  const orderId = `ASM-${Date.now().toString(36)}-${user.uid.slice(0, 8)}-${crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`.slice(0, 50);
  // catat pesanan (pending) — sumber kebenaran untuk webhook
  await fsCommit(env, [{ update: { name: fsName(env, `purchases/${orderId}`), fields: toFs({ uid: user.uid, packageId: body.packageId, diamonds: pkg.diamonds, cash: pkg.cash || 0, amount: pkg.idr, status: 'pending', createdAt: new Date() }).mapValue.fields }, currentDocument: { exists: false } }]);
  const r = await fetch(midBase(env).snap + '/snap/v1/transactions', {
    method: 'POST', headers: { Authorization: basic(env.MIDTRANS_SERVER_KEY), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ transaction_details: { order_id: orderId, gross_amount: pkg.idr }, item_details: [{ id: body.packageId, price: pkg.idr, quantity: 1, name: pkg.name }], enabled_payments: ENABLED_PAYMENTS, customer_details: { email: user.email }, custom_field1: user.uid })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.token) return json({ error: 'Gagal membuat transaksi.' }, 502, cors);
  return json({ orderId, snapToken: j.token, redirectUrl: j.redirect_url }, 200, cors);
}

async function webhook(req, env) {
  let n; try { n = await req.json(); } catch (e) { return json({ ok: false }, 400); }
  if (!(await verifyMidtransSignature(n, [env.MIDTRANS_SIGNATURE_KEY, env.MIDTRANS_SIGNATURE_KEY_OLD]))) return json({ ok: false, error: 'bad signature' }, 401);
  // Pertahanan berlapis: tanyakan status langsung ke Midtrans
  const sr = await fetch(`${midBase(env).api}/v2/${encodeURIComponent(n.order_id)}/status`, { headers: { Authorization: basic(env.MIDTRANS_SERVER_KEY), Accept: 'application/json' } });
  const st = await sr.json().catch(() => ({}));
  if (!sr.ok || st.order_id !== n.order_id) return json({ ok: false, error: 'status check failed' }, 502);
  const purchase = await fsGet(env, `purchases/${n.order_id}`);
  if (!purchase) return json({ ok: true, ignored: 'unknown order' });
  const p = purchase.data, paid = st.transaction_status === 'settlement' || (st.transaction_status === 'capture' && st.fraud_status === 'accept');
  if (p.status === 'paid') return json({ ok: true, duplicate: true }); // idempoten
  if (paid) {
    if (Math.round(Number(st.gross_amount)) !== p.amount) return json({ ok: false, error: 'amount mismatch' }, 400);
    const pkg = PACKAGES[p.packageId] || {};
    try {
      await fsCommit(env, [
        // precondition updateTime: kalau webhook ganda datang bersamaan, hanya satu yang lolos
        { update: { name: fsName(env, `purchases/${n.order_id}`), fields: toFs({ status: 'paid', paidAt: new Date(), method: st.payment_type || '' }).mapValue.fields }, updateMask: { fieldPaths: ['status', 'paidAt', 'method'] }, currentDocument: { updateTime: purchase.updateTime } },
        { transform: { document: fsName(env, `players/${p.uid}`), fieldTransforms: [
          { fieldPath: 'wallet.diamonds', increment: { integerValue: String(p.diamonds) } },
          { fieldPath: 'wallet.cash', increment: { integerValue: String(p.cash || 0) } },
          ...(pkg.once ? [{ fieldPath: 'wallet.starter', setToServerValue: 'REQUEST_TIME' }] : []) ] } }
      ]);
    } catch (e) { if (e.status === 400 || e.status === 409) return json({ ok: true, duplicate: true }); throw e; }
    return json({ ok: true, credited: p.diamonds });
  }
  if (['expire', 'cancel', 'deny', 'failure'].includes(st.transaction_status) && p.status === 'pending') {
    await fsCommit(env, [{ update: { name: fsName(env, `purchases/${n.order_id}`), fields: toFs({ status: st.transaction_status }).mapValue.fields }, updateMask: { fieldPaths: ['status'] }, currentDocument: { updateTime: purchase.updateTime } }]).catch(() => {});
  }
  return json({ ok: true, status: st.transaction_status });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': origin === env.ALLOWED_ORIGIN ? origin : env.ALLOWED_ORIGIN, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', Vary: 'Origin' };
    try {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (url.pathname === '/health') return json({ ok: true, production: env.MIDTRANS_PRODUCTION === 'true' });
      if (url.pathname === '/create-transaction' && req.method === 'POST') return await createTransaction(req, env, cors);
      if (url.pathname === '/webhook' && req.method === 'POST') return await webhook(req, env);
      return json({ error: 'not found' }, 404);
    } catch (e) { console.log('error', e.message); return json({ ok: false, error: 'server error' }, 500, cors); }
  }
};

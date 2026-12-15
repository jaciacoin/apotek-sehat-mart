// Uji lokal Worker DOKU (tanpa jaringan): DOKU & Firebase dipalsukan, kunci uji acak. Jalankan: node test_worker.mjs
import { handler as worker, dokuSignature, digestB64, signatureComponent, verifyDokuNotification, NOTIFY_PATH, PACKAGES } from './doku.js';
import { makeD1 } from './d1shim.mjs';
import { createHmac, createHash, randomBytes } from 'node:crypto';
let ok = 0, fail = 0; const t = (name, c) => { c ? ok++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + name); };
const SECRET = 'SK-' + randomBytes(12).toString('hex'), CID = 'BRN-0000-' + randomBytes(5).toString('hex');
const env = { DB: makeD1(), DOKU_CLIENT_ID: CID, DOKU_SECRET_KEY: SECRET, DOKU_PRODUCTION: 'false', FIREBASE_WEB_API_KEY: 'test', ALLOWED_ORIGIN: 'https://jaciacoin.github.io', GAME_URL: 'https://jaciacoin.github.io/apotek-sehat-mart/', PUBLIC_URL: 'https://asm-pay.example.workers.dev', DEV_ALLOW_MOCK_TOKENS: '1' };
// --- implementasi pembanding independen (node:crypto) sesuai docs DOKU ---
const nodeDigest = s => createHash('sha256').update(s, 'utf8').digest('base64');
const nodeSig = (secret, c) => 'HMACSHA256=' + createHmac('sha256', secret).update(c, 'utf8').digest('base64');

// 1. Format komponen persis seperti contoh docs (Signature Component from Request Header)
const docComp = 'Client-Id:MCH-0001-10791114622547\nRequest-Id:cc682442-6c22-493e-8121-b9ef6b3fa728\nRequest-Timestamp:2020-08-11T08:45:42Z\nRequest-Target:/doku-virtual-account/v2/payment-code\nDigest:5WIYK2TJg6iiZ0d5v4IXSR0EkYEkYOezJIma3Ufli5s=';
t('komponen signature = format contoh docs DOKU', signatureComponent({ clientId: 'MCH-0001-10791114622547', requestId: 'cc682442-6c22-493e-8121-b9ef6b3fa728', timestamp: '2020-08-11T08:45:42Z', target: '/doku-virtual-account/v2/payment-code', digest: '5WIYK2TJg6iiZ0d5v4IXSR0EkYEkYOezJIma3Ufli5s=' }) === docComp);
t('komponen GET tanpa Digest = contoh docs Check Status', signatureComponent({ clientId: 'MCH-0001-10791114622547', requestId: 'd895fb53-479c-4f77-a76a-ab81b40d77cb', timestamp: '2020-08-11T08:45:42Z', target: '/orders/v1/status/INV-123123-12313' }) === 'Client-Id:MCH-0001-10791114622547\nRequest-Id:d895fb53-479c-4f77-a76a-ab81b40d77cb\nRequest-Timestamp:2020-08-11T08:45:42Z\nRequest-Target:/orders/v1/status/INV-123123-12313');
// Body contoh Java docs: {"order":{"invoice_number":"INV-20210124-0001","amount":15000},"virtual_account_info":{"expired_time":60,"amount":15000}}
const sampleBody = JSON.stringify({ order: { invoice_number: 'INV-20210124-0001', amount: 15000 }, virtual_account_info: { expired_time: 60, amount: 15000 } });
t('Digest (WebCrypto) = SHA-256 base64 node:crypto', (await digestB64(sampleBody)) === nodeDigest(sampleBody));
t('Signature (WebCrypto) = HMAC-SHA256 base64 node:crypto', (await dokuSignature('secret-key-from-DOKU-back-office', { clientId: 'yourClientId', requestId: 'yourRequestId', timestamp: '2020-10-21T03:38:28Z', target: '/request-target/goes-here', digest: nodeDigest(sampleBody) })) === nodeSig('secret-key-from-DOKU-back-office', 'Client-Id:yourClientId\nRequest-Id:yourRequestId\nRequest-Timestamp:2020-10-21T03:38:28Z\nRequest-Target:/request-target/goes-here\nDigest:' + nodeDigest(sampleBody)));

// --- fetch palsu: DOKU sandbox + Firebase ---
let lastDoku = null, checkStatus = null; const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.startsWith('https://identitytoolkit.googleapis.com')) { const tok = JSON.parse(init.body).idToken; const uid = { 'mock-token-uidA': 'uidA', 'mock-token-uidB': 'uidB' }[tok]; return new Response(JSON.stringify(uid ? { users: [{ localId: uid, email: uid + '@x.id' }] } : {}), { status: uid ? 200 : 400 }); }
  if (url.startsWith('https://api-sandbox.doku.com')) {
    const path = new URL(url).pathname, h = init.headers, body = init.body || '';
    lastDoku = { path, h, body, sigOk: h.Signature === nodeSig(SECRET, 'Client-Id:' + h['Client-Id'] + '\nRequest-Id:' + h['Request-Id'] + '\nRequest-Timestamp:' + h['Request-Timestamp'] + '\nRequest-Target:' + path + (body ? '\nDigest:' + nodeDigest(body) : '')) };
    if (!lastDoku.sigOk) return new Response(JSON.stringify({ error: { message: 'Invalid Signature' } }), { status: 401 });
    if (path === '/checkout/v1/payment') { const b = JSON.parse(body); return new Response(JSON.stringify({ message: ['SUCCESS'], response: { order: { invoice_number: b.order.invoice_number, amount: String(b.order.amount) }, payment: { url: 'https://sandbox.doku.com/checkout-link-v2/fake' + b.order.invoice_number, payment_due_date: 60 } } }), { status: 200 }); }
    if (path.startsWith('/orders/v1/status/')) return new Response(JSON.stringify(checkStatus || {}), { status: 200 });
  }
  return new Response('{}', { status: 404 });
};
const call = (method, path, { token, body, headers = {} } = {}) => worker.fetch(new Request('https://asm-pay.example.workers.dev' + path, { method, headers: { Origin: 'https://jaciacoin.github.io', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) }), env);
const J = async r => ({ s: r.status, j: await r.json().catch(() => null) });

// 2. Buat pesanan
t('tanpa login → 401', (await J(await call('POST', '/orders', { body: { packageId: 't25' } }))).s === 401);
t('paket palsu → 400', (await J(await call('POST', '/orders', { token: 'mock-token-uidA', body: { packageId: 'gratis', amount: 1 } }))).s === 400);
const c1 = await J(await call('POST', '/orders', { token: 'mock-token-uidA', body: { packageId: 't25', amount: 1 } }));
t('buat pesanan t25 → 200 + paymentUrl', c1.s === 200 && c1.j.paymentUrl.includes('checkout-link-v2') && c1.j.amount === 25000 && c1.j.diamonds === 110);
t('request ke DOKU bertanda tangan benar (verifikasi independen)', lastDoku.sigOk && lastDoku.path === '/checkout/v1/payment');
const sent = JSON.parse(lastDoku.body);
t('nominal dari SERVER (klien kirim amount:1 diabaikan)', sent.order.amount === 25000);
t('invoice tanpa simbol, ≤30 char', /^[A-Z0-9]{8,30}$/.test(sent.order.invoice_number));
t('override_notification_url → /doku/notify', sent.additional_info.override_notification_url === 'https://asm-pay.example.workers.dev/doku/notify');
t('callback kembali ke game ?topup=', sent.order.callback_url === 'https://jaciacoin.github.io/apotek-sehat-mart/?topup=' + c1.j.invoice);
const inv = c1.j.invoice;

// 3. Notifikasi
async function notif(body, { secret = SECRET, cid = CID, target = NOTIFY_PATH, rid = crypto.randomUUID(), tamper } = {}) {
  const raw = JSON.stringify(body), ts = new Date().toISOString().slice(0, 19) + 'Z';
  const sig = nodeSig(secret, 'Client-Id:' + cid + '\nRequest-Id:' + rid + '\nRequest-Timestamp:' + ts + '\nRequest-Target:' + target + '\nDigest:' + nodeDigest(raw));
  return J(await call('POST', NOTIFY_PATH, { body: tamper ? tamper(raw) : raw, headers: { 'Client-Id': cid, 'Request-Id': rid, 'Request-Timestamp': ts, Signature: sig } }));
}
const okBody = { service: { id: 'QRIS' }, acquirer: { id: 'DOKU' }, channel: { id: 'QRIS_DOKU' }, order: { invoice_number: inv, amount: 25000.00 }, transaction: { status: 'SUCCESS', date: '2026-12-15T04:00:00Z' } };
const claimNonce = 'nonce-' + randomBytes(6).toString('hex');
t('klaim sebelum lunas → 409', (await J(await call('POST', '/orders/' + inv + '/claim', { token: 'mock-token-uidA', body: { nonce: claimNonce } }))).s === 409);
t('notifikasi signature salah (secret lain) → 401', (await notif(okBody, { secret: 'salah' })).s === 401);
t('notifikasi body diubah setelah ditandatangani → 401', (await notif(okBody, { tamper: r => r.replace('25000', '250000') })).s === 401);
t('notifikasi Client-Id lain → 401', (await notif(okBody, { cid: 'BRN-9999' })).s === 401);
t('notifikasi target path lain → 401', (await notif(okBody, { target: '/lain' })).s === 401);
t('notifikasi tanpa header → 401', (await J(await call('POST', NOTIFY_PATH, { body: okBody }))).s === 401);
const amt = await notif({ ...okBody, order: { invoice_number: inv, amount: 1000 } });
t('nominal tidak cocok → tidak lunas', amt.s === 200 && amt.j.ignored === 'amount mismatch' && (await env.DB.prepare('SELECT status FROM orders WHERE invoice=?').bind(inv).first()).status === 'PENDING');
const n1 = await notif(okBody); t('notifikasi SUCCESS sah → PAID (credited)', n1.s === 200 && n1.j.credited === true);
const n2 = await notif(okBody); t('notifikasi ganda → duplicate, tidak berubah', n2.s === 200 && n2.j.duplicate === true);
t('invoice tak dikenal → diabaikan', (await notif({ ...okBody, order: { invoice_number: 'ASMXXXX', amount: 25000 } })).j.ignored === 'unknown order');
const st = await J(await call('GET', '/orders/' + inv, { token: 'mock-token-uidA' })); t('status pesanan → PAID, belum diklaim', st.j.order.status === 'PAID' && !st.j.order.claimed && st.j.order.channel === 'QRIS_DOKU');
t('pemain lain tidak bisa lihat pesanan', (await J(await call('GET', '/orders/' + inv, { token: 'mock-token-uidB' }))).s === 404);
t('pemain lain tidak bisa klaim', (await J(await call('POST', '/orders/' + inv + '/claim', { token: 'mock-token-uidB', body: { nonce: 'nonce-bbbbbbbb' } }))).s === 404);
const k1 = await J(await call('POST', '/orders/' + inv + '/claim', { token: 'mock-token-uidA', body: { nonce: claimNonce } }));
t('klaim pertama → +110 💎', k1.s === 200 && k1.j.ok && k1.j.diamonds === 110);
const k2 = await J(await call('POST', '/orders/' + inv + '/claim', { token: 'mock-token-uidA', body: { nonce: claimNonce } }));
t('ulang klaim nonce sama (koneksi putus) → idempoten ok', k2.s === 200 && k2.j.ok);
const k3 = await J(await call('POST', '/orders/' + inv + '/claim', { token: 'mock-token-uidA', body: { nonce: 'nonce-lainlain1' } }));
t('klaim nonce lain (perangkat lain/curang) → 409 alreadyClaimed', k3.s === 409 && k3.j.alreadyClaimed);
const ls = await J(await call('GET', '/orders', { token: 'mock-token-uidA' })); t('riwayat berisi pesanan (claimed)', ls.j.orders.length === 1 && ls.j.orders[0].claimed && ls.j.orders[0].paymentUrl === '');

// 4. Rekonsiliasi Check Status (notifikasi hilang)
const c2 = await J(await call('POST', '/orders', { token: 'mock-token-uidA', body: { packageId: 't10' } }));
await env.DB.prepare('UPDATE orders SET created_at = created_at - 120000 WHERE invoice = ?').bind(c2.j.invoice).run();
checkStatus = { order: { invoice_number: c2.j.invoice, amount: 10000 }, transaction: { status: 'SUCCESS' }, channel: { id: 'VIRTUAL_ACCOUNT_BCA' } };
const s2 = await J(await call('GET', '/orders/' + c2.j.invoice, { token: 'mock-token-uidA' }));
t('Check Status GET bertanda tangan benar tanpa Digest', lastDoku.sigOk && lastDoku.path === '/orders/v1/status/' + c2.j.invoice && !lastDoku.body);
t('rekonsiliasi Check Status SUCCESS → PAID', s2.j.order.status === 'PAID');
const c3 = await J(await call('POST', '/orders', { token: 'mock-token-uidA', body: { packageId: 't100' } }));
await env.DB.prepare('UPDATE orders SET created_at = created_at - 120000 WHERE invoice = ?').bind(c3.j.invoice).run();
checkStatus = { order: { invoice_number: c3.j.invoice, amount: 1 }, transaction: { status: 'SUCCESS' } };
t('Check Status nominal salah → tetap PENDING', (await J(await call('GET', '/orders/' + c3.j.invoice, { token: 'mock-token-uidA' }))).j.order.status === 'PENDING');
// 5. kegagalan DOKU tidak meninggalkan pesanan PENDING
const save = env.DOKU_SECRET_KEY; env.DOKU_SECRET_KEY = 'salah';
const c4 = await J(await call('POST', '/orders', { token: 'mock-token-uidB', body: { packageId: 't10' } })); env.DOKU_SECRET_KEY = save;
t('DOKU menolak → 502 & pesanan FAILED', c4.s === 502 && (await env.DB.prepare("SELECT COUNT(*) n FROM orders WHERE uid='uidB' AND status='FAILED'").first()).n === 1);
// 6. konsistensi harga dengan game
t('paket: 4 paket, Rp10rb–100rb', Object.keys(PACKAGES).join() === 't10,t25,t50,t100');
t('CORS origin game', (await call('OPTIONS', '/orders')).headers.get('Access-Control-Allow-Origin') === 'https://jaciacoin.github.io');
console.log('\n' + ok + ' lulus, ' + fail + ' gagal'); if (fail) process.exit(1);

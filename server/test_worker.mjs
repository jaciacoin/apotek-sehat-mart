// Uji lokal Worker (tanpa akun asli): semua panggilan jaringan dipalsukan. Kunci uji dibuat acak di sini.
import worker, { verifyMidtransSignature, sha512hex, signServiceJwt } from './worker.js';
import { generateKeyPairSync, createVerify, randomBytes } from 'node:crypto';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const SIG = randomBytes(16).toString('hex'), SK = 'SB-Mid-server-' + randomBytes(8).toString('hex');
const env = { MIDTRANS_PRODUCTION: 'false', MIDTRANS_SERVER_KEY: SK, MIDTRANS_SIGNATURE_KEY: SIG, FIREBASE_PROJECT_ID: 'apotek-sehat-mart', FIREBASE_WEB_API_KEY: 'test', ALLOWED_ORIGIN: 'https://jaciacoin.github.io',
  GCP_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'svc@test.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }) };
let ok = 0, fail = 0; const t = (name, c) => { c ? ok++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + name); };
// 1. JWT RS256 valid
const jwt = await signServiceJwt(JSON.parse(env.GCP_SERVICE_ACCOUNT), 1700000000);
const [h, c, sgn] = jwt.split('.'); const v = createVerify('RSA-SHA256'); v.update(h + '.' + c);
t('JWT RS256 terverifikasi dengan public key', v.verify(publicKey, Buffer.from(sgn, 'base64url')));
t('JWT klaim scope datastore', JSON.parse(Buffer.from(c, 'base64url')).scope.includes('datastore'));
// 2. signature webhook
const n = { order_id: 'ASM-x-1', status_code: '200', gross_amount: '69000.00' }; n.signature_key = await sha512hex(n.order_id + n.status_code + n.gross_amount + SIG);
t('signature benar diterima', await verifyMidtransSignature(n, [SIG]));
t('signature salah ditolak', !(await verifyMidtransSignature({ ...n, gross_amount: '1.00' }, [SIG])));
t('signature dgn server key lama ditolak', !(await verifyMidtransSignature(n, [SK])));
// 3. alur penuh dengan fetch palsu
const db = {}; let commits = []; let midStatus = 'settlement';
globalThis.fetch = async (url, init = {}) => {
  url = String(url); const body = init.body ? (typeof init.body === 'string' ? init.body : '') : '';
  const R = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
  if (url.startsWith('https://oauth2.googleapis.com/token')) return R({ access_token: 'ya29.test', expires_in: 3600 });
  if (url.includes('accounts:lookup')) { const tok = JSON.parse(body).idToken; return tok === 'good' ? R({ users: [{ localId: 'UIDabcdef123', email: 'a@b.c', emailVerified: true }] }) : R({ error: {} }, 400); }
  if (url.includes('/snap/v1/transactions')) { const j = JSON.parse(body); t('Snap: harga dari server', j.transaction_details.gross_amount === 69000); t('Snap: QRIS & BCA VA aktif', j.enabled_payments.includes('other_qris') && j.enabled_payments.includes('bca_va')); t('Snap: Basic auth server key', init.headers.Authorization === 'Basic ' + btoa(SK + ':')); return R({ token: 'snap-tok', redirect_url: 'https://app.sandbox.midtrans.com/x' }); }
  if (url.includes('/v2/') && url.endsWith('/status')) { const id = decodeURIComponent(url.split('/v2/')[1].replace('/status', '')); return R({ order_id: id, transaction_status: midStatus, gross_amount: '69000.00', payment_type: 'qris' }); }
  if (url.includes(':commit')) { const j = JSON.parse(body); commits.push(j);
    for (const w of j.writes) { if (w.update) { const path = w.update.name.split('/documents/')[1]; if (w.currentDocument && w.currentDocument.exists === false && db[path]) return R({ error: 'exists' }, 409); if (w.currentDocument && w.currentDocument.updateTime && db[path].updateTime !== w.currentDocument.updateTime) return R({ error: 'precondition' }, 400); db[path] = { fields: { ...(db[path] ? db[path].fields : {}), ...w.update.fields }, updateTime: String(Date.now()) + Math.random() }; } }
    return R({ writeResults: [] }); }
  if (url.includes('firestore.googleapis.com')) { const path = url.split('/documents/')[1]; return db[path] ? R({ fields: db[path].fields, updateTime: db[path].updateTime }) : R({}, 404); }
  throw new Error('unexpected fetch ' + url);
};
const call = (path, body, headers = {}) => worker.fetch(new Request('https://asm-pay.test' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://jaciacoin.github.io', ...headers }, body: JSON.stringify(body) }), env);
let r = await call('/create-transaction', { packageId: 'p330' }); t('tanpa token → 401', r.status === 401);
r = await call('/create-transaction', { packageId: 'p330' }, { Authorization: 'Bearer good' }); const cj = await r.json();
t('create-transaction OK + snapToken', r.status === 200 && cj.snapToken === 'snap-tok' && /^ASM-/.test(cj.orderId));
t('pesanan pending tercatat', db['purchases/' + cj.orderId] && db['purchases/' + cj.orderId].fields.status.stringValue === 'pending');
r = await call('/create-transaction', { packageId: 'hack999' }, { Authorization: 'Bearer good' }); t('paket palsu → 400', r.status === 400);
const notif = { order_id: cj.orderId, status_code: '200', gross_amount: '69000.00', transaction_status: 'settlement' }; notif.signature_key = await sha512hex(notif.order_id + notif.status_code + notif.gross_amount + SIG);
r = await call('/webhook', { ...notif, signature_key: 'f'.repeat(128) }); t('webhook signature palsu → 401', r.status === 401);
commits = [];
r = await call('/webhook', notif); const wj = await r.json(); t('webhook sah → kredit 330 💎', wj.credited === 330);
const tr = commits[0] && commits[0].writes.find(w => w.transform); t('increment wallet.diamonds di players/UID', tr && tr.transform.document.endsWith('players/UIDabcdef123') && tr.transform.fieldTransforms[0].increment.integerValue === '330');
r = await call('/webhook', notif); t('webhook ganda → tidak dikredit lagi', (await r.json()).duplicate === true);
console.log(`\n${ok} lulus, ${fail} gagal`); process.exit(fail ? 1 : 0);

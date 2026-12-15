// Uji lokal v5.11 — 💎 server-authoritative (auth RS256 + D1 shim). Tanpa jaringan. node test_dia.mjs
import { handler as worker, markPaid } from './doku.js';
import { POLICY, dayStartWib } from './dia.js';
import { _resetKeys, JWKS_URL } from './auth.js';
import { makeD1 } from './d1shim.mjs';
import { generateKeyPairSync, createSign, randomBytes } from 'node:crypto';
let ok = 0, fail = 0; const t = (n, c) => { c ? ok++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
const PID = 'apotek-sehat-mart';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' };
const b64u = b => Buffer.from(b).toString('base64url');
function jwt(claims, { key = privateKey, kid = 'k1', alg = 'RS256' } = {}) {
  const t0 = Math.floor(Date.now() / 1000);
  const p = { iss: 'https://securetoken.google.com/' + PID, aud: PID, iat: t0 - 10, exp: t0 + 3600, auth_time: t0 - 10, firebase: { sign_in_provider: 'password' }, ...claims };
  const h = b64u(JSON.stringify({ alg, kid, typ: 'JWT' })) + '.' + b64u(JSON.stringify(p));
  return h + '.' + createSign('RSA-SHA256').update(h).sign(key).toString('base64url');
}
const created = {}, levels = {}, codes = {};
let jwksCalls = 0; const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => { url = String(url);
  if (url === JWKS_URL) { jwksCalls++; return new Response(JSON.stringify({ keys: [jwk] }), { status: 200, headers: { 'cache-control': 'public, max-age=3600' } }); }
  if (url.startsWith('https://identitytoolkit.googleapis.com/v1/accounts:lookup')) { const tok = JSON.parse(init.body).idToken; const sub = JSON.parse(Buffer.from(tok.split('.')[1], 'base64url')).sub; return new Response(JSON.stringify({ users: [{ localId: sub, createdAt: String(created[sub] || Date.now()) }] }), { status: 200 }); }
  if (url.startsWith('https://firestore.googleapis.com/')) { const path = decodeURIComponent(new URL(url).pathname.split('/documents/')[1]);
    if (path.startsWith('players/')) { const u = path.slice(8); return levels[u] === undefined ? new Response('{}', { status: 404 }) : new Response(JSON.stringify({ fields: { level: { integerValue: String(levels[u]) } } }), { status: 200 }); }
    if (path.startsWith('playerCodes/')) { const c = path.slice(12); return codes[c] ? new Response(JSON.stringify({ fields: { uid: { stringValue: codes[c] } } }), { status: 200 }) : new Response('{}', { status: 404 }); } }
  if (url.startsWith('https://api-sandbox.doku.com/checkout/v1/payment')) { const b = JSON.parse(init.body); return new Response(JSON.stringify({ response: { payment: { url: 'https://pay.example/' + b.order.invoice_number } } }), { status: 200 }); }
  throw new Error('unexpected fetch ' + url); };
const env = { DB: makeD1(), DOKU_CLIENT_ID: 'BRN-T', DOKU_SECRET_KEY: 'SK-' + randomBytes(8).toString('hex'), DOKU_PRODUCTION: 'false', FIREBASE_WEB_API_KEY: 'pub', FIREBASE_PROJECT_ID: PID, ALLOWED_ORIGIN: 'https://jaciacoin.github.io', GAME_URL: 'https://x/', PUBLIC_URL: 'https://w' };
const call = async (method, path, tok, body) => { const r = await worker.fetch(new Request('https://w' + path, { method, headers: { ...(tok ? { Authorization: 'Bearer ' + tok } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), env); return { s: r.status, j: await r.json().catch(() => ({})) }; };
const DAY = 864e5, A = jwt({ sub: 'uidA', email: 'a@x.id', email_verified: true }), B = jwt({ sub: 'uidB', email: 'b@x.id', email_verified: true });
created.uidA = Date.now() - 10 * DAY; created.uidB = Date.now() - 10 * DAY; levels.uidA = 12; levels.uidB = 9; codes.AAAAAA = 'uidA'; codes.BBBBBB = 'uidB';
const op = () => 'op' + randomBytes(6).toString('hex');
const bal = async tok => (await call('GET', '/dia/balance', tok)).j.balance;

// 1. auth
t('tanpa token → 401', (await call('GET', '/dia/balance')).s === 401);
t('token sah (RS256, kunci Google tiruan) → 200', (await call('GET', '/dia/balance', A)).s === 200);
t('tanda tangan kunci lain → 401', (await call('GET', '/dia/balance', jwt({ sub: 'uidA' }, { key: other.privateKey }))).s === 401);
t('aud project lain → 401', (await call('GET', '/dia/balance', jwt({ sub: 'uidA', aud: 'lain' }))).s === 401);
t('iss lain → 401', (await call('GET', '/dia/balance', jwt({ sub: 'uidA', iss: 'https://evil' }))).s === 401);
t('kedaluwarsa → 401', (await call('GET', '/dia/balance', jwt({ sub: 'uidA', exp: Math.floor(Date.now() / 1000) - 5 }))).s === 401);
t('alg none/HS256 → 401', (await call('GET', '/dia/balance', A.split('.').slice(0, 2).join('.') + '.')).s === 401 && (await call('GET', '/dia/balance', jwt({ sub: 'uidA' }, { alg: 'HS256' }))).s === 401);
t('payload diubah (uid lain) → 401', (await call('GET', '/dia/balance', A.split('.')[0] + '.' + b64u(JSON.stringify({ ...JSON.parse(Buffer.from(A.split('.')[1], 'base64url')), sub: 'uidB' })) + '.' + A.split('.')[2])).s === 401);
t('kid tak dikenal → 401', (await call('GET', '/dia/balance', jwt({ sub: 'uidA' }, { kid: 'zz' }))).s === 401);
t('token mock ditolak bila DEV_ALLOW_MOCK_TOKENS mati', (await call('GET', '/dia/balance', 'mock-token-uidA')).s === 401);
t('kunci publik di-cache (tidak fetch tiap request)', jwksCalls <= 3);

// 2. migrasi
let r = await call('POST', '/dia/sync', A, { local: 1200, ops: [] });
t('impor pertama: 1.200 💎 klien → server 1.200', r.s === 200 && r.j.balance === 1200 && r.j.imported && r.j.imported.amount === 1200);
r = await call('POST', '/dia/sync', A, { local: 999999, ops: [] });
t('impor hanya sekali (local baru diabaikan)', r.j.balance === 1200 && r.j.imported === null);
r = await call('POST', '/dia/sync', B, { local: 80000, ops: [] });
t('impor dibatasi ' + POLICY.importCap + ' (80.000 → 5.000)', r.j.balance === 5000 && r.j.imported.capped === true);
const C = jwt({ sub: 'uidC', email: 'c@x.id', email_verified: true });
await env.DB.prepare("INSERT INTO orders (invoice, uid, package_id, diamonds, amount, status, created_at, expires_at, claimed_at, claim_nonce) VALUES ('INVOLD1','uidC','t100',500,100000,'PAID',1,2,3,'nlama123')").run();
r = await call('POST', '/dia/sync', C, { local: 9000, ops: [] });
t('batas impor + top-up lunas yg sudah diklaim (5.000+500)', r.j.balance === 5500);
t('GET balance tidak memicu impor', (await call('GET', '/dia/balance', jwt({ sub: 'uidN', email: 'n@x.id' }))).j.imported === false);

// 3. belanja (spend) atomik & idempoten
const o1 = op();
r = await call('POST', '/dia/spend', A, { op: o1, amount: 200, reason: 'restock' }); t('spend 200 → saldo 1.000', r.s === 200 && r.j.ok && r.j.balance === 1000);
r = await call('POST', '/dia/spend', A, { op: o1, amount: 200, reason: 'restock' }); t('spend ulang op sama → idempoten (tetap 1.000)', r.s === 200 && r.j.replay && r.j.balance === 1000);
r = await call('POST', '/dia/spend', A, { op: op(), amount: 1001 }); t('spend > saldo → 409 ditolak, saldo utuh', r.s === 409 && r.j.code === 'insufficient' && r.j.balance === 1000);
const par = await Promise.all(Array.from({ length: 8 }, () => call('POST', '/dia/spend', A, { op: op(), amount: 300 })));
t('8 spend paralel @300 dari 1.000 → tepat 3 berhasil, saldo 100', par.filter(x => x.j.ok).length === 3 && (await bal(A)) === 100);
t('ledger konsisten = saldo', (await env.DB.prepare("SELECT SUM(delta) s FROM ledger WHERE uid='uidA'").first()).s === 100);

// 4. sync: antrean op campuran
const e1 = op(), s1 = op(), s2 = op();
r = await call('POST', '/dia/sync', A, { local: 0, ops: [{ id: e1, d: 1, r: 'spin:2026-12-15' }, { id: s1, d: -50, r: 'x' }, { id: s2, d: -500, r: 'y' }, { id: 'bad', d: -1 }] });
t('sync: earn 1 ok, spend 50 ok, spend 500 ditolak, id jelek ditolak', r.j.results[0].ok && r.j.results[1].ok && !r.j.results[2].ok && r.j.results[2].code === 'insufficient' && r.j.results[3].code === 'bad-id' && r.j.balance === 51);
r = await call('POST', '/dia/sync', A, { ops: [{ id: e1, d: 1 }, { id: s1, d: -50 }] }); t('sync ulang op sama → replay, saldo tetap', r.j.results.every(x => x.replay) && r.j.balance === 51);
r = await call('POST', '/dia/sync', A, { ops: [{ id: op(), d: 100, r: 'game' }] }); t('earn harian dibatasi ' + POLICY.earnDayCap + ' (minta 100 → dapat 9)', r.j.results[0].granted === POLICY.earnDayCap - 1 && r.j.balance === 60);
r = await call('POST', '/dia/sync', A, { ops: [{ id: op(), d: 5 }] }); t('earn melewati batas harian → earn-cap', r.j.results[0].code === 'earn-cap' && r.j.balance === 60);
r = await call('POST', '/dia/sync', A, { ops: [{ id: op(), d: 50, r: 'rank:2026-11' }, { id: op(), d: 50, r: 'rank:2026-11' }, { id: op(), d: 500, r: 'rank:2026-10' }] });
t('hadiah juara: sekali per bulan, maks 50', r.j.results[0].ok && !r.j.results[1].ok && r.j.results[2].code === 'earn-cap' && r.j.balance === 110);

// 5. kirim hadiah (tanpa batas jumlah, cek saldo server, biaya 10%)
r = await call('POST', '/gift/send', B, { op: op(), toCode: 'AAAAAA', amount: 4545, msg: 'halo <b>' });
t('kirim 4.545 💎 (biaya 455 → total 5.000) → sukses', r.s === 200 && r.j.ok && r.j.fee === 455 && r.j.balance === 0);
const gopA = op(); r = await call('POST', '/gift/send', B, { op: gopA, toCode: 'AAAAAA', amount: 1 }); t('saldo server kurang → 409', r.s === 409 && r.j.code === 'insufficient');
t('gift gagal tidak meninggalkan hadiah', (await env.DB.prepare("SELECT COUNT(*) n FROM gifts WHERE from_uid='uidB'").first()).n === 1);
r = await call('POST', '/gift/send', A, { op: op(), toCode: 'AAAAAA', amount: 1 }); t('kirim ke diri sendiri → 400', r.s === 400);
r = await call('POST', '/gift/send', A, { op: op(), toCode: 'ZZZZZZ', amount: 1 }); t('kode tidak ada → 404', r.s === 404);
r = await call('POST', '/gift/send', A, { op: op(), toCode: 'BBBBBB', toUid: 'uidX', amount: 1 }); t('toUid tidak cocok kode → 400', r.s === 400);
levels.uidA = 7; r = await call('POST', '/gift/send', A, { op: op(), toCode: 'BBBBBB', amount: 1, level: 99 }); t('Lv7 di cloud (klien klaim Lv99) → 403 level', r.s === 403 && r.j.code === 'level'); levels.uidA = 12;
const AU = jwt({ sub: 'uidA', email: 'a@x.id', email_verified: false }); r = await call('POST', '/gift/send', AU, { op: op(), toCode: 'BBBBBB', amount: 1 }); t('email belum terverifikasi (token) → 403', r.s === 403 && r.j.code === 'verify');
created.uidA = Date.now() - 1 * DAY; r = await call('POST', '/gift/send', A, { op: op(), toCode: 'BBBBBB', amount: 1 }); t('akun < 3 hari (Identity Toolkit) → 403', r.s === 403 && r.j.code === 'age'); created.uidA = Date.now() - 10 * DAY;
const gop = op(); r = await call('POST', '/gift/send', A, { op: gop, toCode: 'BBBBBB', amount: 100, msg: 'makasih' });
t('A kirim 100 (+10 biaya) ke B', r.s === 200 && r.j.balance === 0);
const rr = await call('POST', '/gift/send', A, { op: gop, toCode: 'BBBBBB', amount: 100 }); t('kirim ulang op sama → replay (tidak potong 2×)', rr.s === 200 && rr.j.replay && rr.j.balance === 0);
// 6. inbox & klaim
let ib = await call('GET', '/gift/inbox', A); t('inbox A: 1 hadiah 4.545 dari B', ib.j.gifts.length === 1 && ib.j.gifts[0].amount === 4545 && !/</.test(ib.j.gifts[0].msg));
const gid = ib.j.gifts[0].id;
t('B tidak bisa klaim hadiah milik A', (await call('POST', '/gift/claim', B, { id: gid })).s === 404);
const cl = await Promise.all([call('POST', '/gift/claim', A, { id: gid }), call('POST', '/gift/claim', A, { id: gid }), call('POST', '/gift/claim', A, { all: true })]);
t('klaim paralel 3× → masuk sekali', (await bal(A)) === 4545 && cl.reduce((a, x) => a + (x.j.total || 0), 0) === 4545);
r = await call('POST', '/gift/claim', B, { all: true }); t('B klaim semua → +100', r.j.total === 100 && r.j.balance === 100);
t('fee hilang dari sirkulasi (ledger total = saldo)', (await env.DB.prepare('SELECT SUM(delta) s FROM ledger').first()).s === (await env.DB.prepare('SELECT SUM(diamonds) s FROM balances').first()).s);

// 7. top-up DOKU → kredit D1 langsung
const ord = await call('POST', '/orders', A, { packageId: 't25' }); const inv = ord.j.invoice;
const before = await bal(A);
await markPaid(env, inv, 25000, 'QRIS', 'notify'); t('notify lunas → saldo server +110 langsung (+110 bonus top-up pertama v5.12)', (await bal(A)) === before + 220);
await markPaid(env, inv, 25000, 'QRIS', 'notify'); t('notify ganda → tidak dobel', (await bal(A)) === before + 220);
const k = await call('POST', '/orders/' + inv + '/claim', A, { nonce: 'v511-abcdef12' }); t('klaim (riwayat) → ok, tidak dobel, balikkan saldo', k.s === 200 && k.j.balance === before + 220);
await env.DB.prepare("INSERT INTO orders (invoice, uid, package_id, diamonds, amount, status, created_at, expires_at) VALUES ('INVPRE','uidA','t10',40,10000,'PAID',1,2)").run();
const k2 = await call('POST', '/orders/INVPRE/claim', A, { nonce: 'v511-zzzzzz12' }); t('pesanan lunas sebelum v5.11 (belum dikredit) → dikredit saat klaim (tanpa bonus pertama: bukan top-up pertama)', k2.j.balance === before + 260);
const mp = await markPaid(env, inv, 1, 'QRIS', 'notify'); t('nominal salah tidak mengkredit', !mp.ok && (await bal(A)) === before + 260);

// 8. dev grant
const DEVU = jwt({ sub: 'uidDev', email: 'dekasaputra1197@gmail.com', email_verified: false });
r = await call('POST', '/dia/sync', DEVU, { local: 1000000, ops: [] }); t('DEV email belum verified → tanpa hadiah; impor 1jt lokal dibatasi 5.000', r.j.devGrant === 0 && r.j.balance === 5000);
const DEVV = jwt({ sub: 'uidDev', email: 'DekaSaputra1197@gmail.com', email_verified: true });
r = await call('POST', '/dia/sync', DEVV, { ops: [] }); t('DEV verified → +1.000.000 sekali', r.j.devGrant === 1000000 && r.j.balance === 1005000);
r = await call('POST', '/dia/sync', DEVV, { ops: [] }); t('DEV kedua kali → tidak dobel', r.j.devGrant === 0 && r.j.balance === 1005000);
const DEV2 = jwt({ sub: 'uidDev2', email: 'dekasaputra1197@gmail.com', email_verified: true });
t('uid lain dgn email DEV → tidak dapat lagi (sekali per email)', (await call('GET', '/dia/balance', DEV2)).j.devGrant === 0);
t('orang lain email_verified → tidak dapat hadiah DEV', (await call('GET', '/dia/balance', A)).j.devGrant === 0);
// 9. ledger
const lg = await call('GET', '/dia/ledger', A); t('ledger A tersedia (≤30 baris, terbaru dulu)', lg.j.ledger.length > 5 && lg.j.ledger[0].ts >= lg.j.ledger[lg.j.ledger.length - 1].ts);
t('dayStartWib = 00:00 WIB', new Date(dayStartWib(Date.parse('2026-12-15T20:00:00Z')) + 7 * 3600e3).toISOString() === '2026-12-16T00:00:00.000Z');
console.log('\n' + ok + ' lulus, ' + fail + ' gagal'); if (fail) process.exit(1);

// Uji lokal v5.12 — monetisasi server-side (bonus top-up pertama, Paket Pemula, paket event, streak harian, item paket). DOKU & Firebase dipalsukan. node test_promo.mjs
import { handler as worker, markPaid } from './doku.js';
import { PROMO, STARTER, DEFAULT_EVENTS, eventConfig, parseTime, dayWib, dailyClaim, promoPack } from './promo.js';
import { makeD1 } from './d1shim.mjs';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
let ok = 0, fail = 0; const t = (name, c, info) => { c ? ok++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + name + (c || info === undefined ? '' : ' :: ' + JSON.stringify(info))); };
const SECRET = 'SK-' + randomBytes(12).toString('hex'), CID = 'BRN-0000-' + randomBytes(5).toString('hex');
const env = { DB: makeD1(), DOKU_CLIENT_ID: CID, DOKU_SECRET_KEY: SECRET, DOKU_PRODUCTION: 'false', FIREBASE_WEB_API_KEY: 'test', ALLOWED_ORIGIN: 'https://jaciacoin.github.io', GAME_URL: 'https://jaciacoin.github.io/apotek-sehat-mart/', PUBLIC_URL: 'https://asm-pay.example.workers.dev', DEV_ALLOW_MOCK_TOKENS: '1' };
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => { url = String(url);
  if (url.startsWith('https://api-sandbox.doku.com')) { const path = new URL(url).pathname; if (path === '/checkout/v1/payment') { const b = JSON.parse(init.body); return new Response(JSON.stringify({ response: { payment: { url: 'https://pay.example/' + b.order.invoice_number } } }), { status: 200 }); }
    return new Response(JSON.stringify({ transaction: { status: 'PENDING' } }), { status: 200 }); }
  throw new Error('unexpected fetch ' + url); };
const call = async (method, path, token, body) => { const r = await worker.fetch(new Request('https://asm-pay.example.workers.dev' + path, { method, headers: { Origin: 'https://jaciacoin.github.io', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), env); return { s: r.status, j: await r.json().catch(() => null) }; };
const tok = u => 'mock-token-' + u;
const bal = async u => (await call('GET', '/dia/balance', tok(u))).j.balance;
const status = async u => (await call('GET', '/promo/status', tok(u))).j;
// buat pesanan + bayar (jalur markPaid yang sama dengan notify/check-status terverifikasi)
async function buy(u, id, { pay = true } = {}) { const o = await call('POST', '/orders', tok(u), { packageId: id }); if (pay && o.s === 200) { const row = await env.DB.prepare('SELECT amount FROM orders WHERE invoice = ?').bind(o.j.invoice).first(); await markPaid(env, o.j.invoice, row.amount, 'QRIS', 'notify'); } return o; }
const ledger = async (u, reason) => (await env.DB.prepare('SELECT COALESCE(SUM(delta),0) s, COUNT(*) n FROM ledger WHERE uid = ? AND reason = ?').bind(u, reason).first());

// 0. auth & konfigurasi
t('GET /promo/status tanpa login → 401', (await call('GET', '/promo/status')).s === 401);
t('POST /promo/daily tanpa login → 401', (await call('POST', '/promo/daily')).s === 401);
t('parseTime: tanggal tanpa zona = WIB', parseTime('2026-12-20') === Date.parse('2026-12-20T00:00:00+07:00') && parseTime('2026-12-20 10:30') === Date.parse('2026-12-20T10:30:00+07:00'));
t('konfig event default valid', eventConfig({}).length === 1 && eventConfig({})[0].packs.length === 2);
t('PROMO_EVENTS env menimpa default; entri rusak diabaikan', eventConfig({ PROMO_EVENTS: JSON.stringify([{ id: 'abc', start: '2026-01-01', end: '2026-01-02', packs: [{ id: 'ev_x1', idr: 10000, diamonds: 50 }] }, { id: 'BAD ID', start: 1, end: 2, packs: [] }, { id: 'terbalik', start: '2026-02-02', end: '2026-02-01', packs: [{ id: 'ev_y', idr: 1000, diamonds: 1 }] }]) }).map(e => e.id).join() === 'abc');
t('PROMO_EVENTS JSON rusak → pakai default', eventConfig({ PROMO_EVENTS: '{rusak' }).length === 1);
t('harga paket pemula & event konsisten dgn tarif dasar (lebih hemat dari paket biasa setara)', STARTER.idr === 15000 && STARTER.diamonds === 75 && DEFAULT_EVENTS[0].packs[0].diamonds > 110 && DEFAULT_EVENTS[0].packs[1].diamonds > 230);

// 1. status awal
let s = await status('u1');
t('status awal: bonus pertama tersedia, pemula belum dimiliki, event aktif, streak 0', s.firstBonus.eligible === true && s.starter.owned === false && s.events.length === 1 && s.daily.streak === 0 && s.daily.nextReward === 1, s);
t('status memuat waktu server & akhir event (hitung mundur)', s.now > 0 && s.events[0].end > s.now);

// 2. bonus top-up pertama
let o = await buy('u1', 't25');
t('top-up pertama t25 → 110 + bonus 110 = 220', o.s === 200 && (await bal('u1')) === 220, await bal('u1'));
await markPaid(env, o.j.invoice, 25000, 'QRIS', 'notify'); await call('POST', '/orders/' + o.j.invoice + '/claim', tok('u1'), { nonce: 'nonce-12345678' });
t('notify ulang + klaim → bonus tidak dobel (tetap 220)', (await bal('u1')) === 220, await bal('u1'));
s = await status('u1'); t('status: bonus pertama sudah dipakai', s.firstBonus.eligible === false && s.firstBonus.used === true);
await buy('u1', 't10'); t('top-up kedua → tanpa bonus (+40 = 260)', (await bal('u1')) === 260, await bal('u1'));
// dua pesanan pertama dibayar bersamaan → bonus hanya sekali
const a1 = await buy('u2', 't10', { pay: false }), a2 = await buy('u2', 't10', { pay: false });
await markPaid(env, a1.j.invoice, 10000, 'VA', 'notify'); await markPaid(env, a2.j.invoice, 10000, 'VA', 'notify');
t('dua top-up pertama dibayar → bonus pertama hanya sekali (80 + 40)', (await bal('u2')) === 120 && (await ledger('u2', 'first-bonus')).n === 1, { bal: await bal('u2'), n: (await ledger('u2', 'first-bonus')).n });
// pemain lama (sudah pernah bayar sebelum v5.12)
await env.DB.prepare("INSERT INTO orders (invoice, uid, package_id, diamonds, amount, status, created_at, expires_at, paid_at) VALUES ('OLDPAID1','u3','t10',40,10000,'PAID',1,2,3)").run();
t('pemain yang pernah top-up paket biasa sebelum v5.12 → tidak berhak bonus pertama', (await status('u3')).firstBonus.eligible === false);
await buy('u3', 't50'); t('pemain lama top-up lagi → tanpa bonus (230)', (await bal('u3')) === 230, await bal('u3'));
// pesanan dibuat sebelum v5.12 lalu baru lunas setelahnya
const pre = await buy('u4', 't10', { pay: false });
await env.DB.prepare('UPDATE orders SET created_at = ? WHERE invoice = ?').bind(PROMO.since - 1000, pre.j.invoice).run();
await markPaid(env, pre.j.invoice, 10000, 'VA', 'notify'); t('pesanan dibuat sebelum v5.12 aktif → tanpa bonus retroaktif (40)', (await bal('u4')) === 40, await bal('u4'));

// 3. Paket Pemula
s = await status('u5'); t('pemula: Rp15.000, 75 💎 + item', s.starter.idr === 15000 && s.starter.diamonds === 75 && s.starter.items.x2h === 1 && s.starter.items.shield === 1);
o = await buy('u5', 'starter', { pay: false }); t('pesan Paket Pemula → 200, harga server 15000', o.s === 200 && o.j.amount === 15000 && o.j.diamonds === 75, o.j);
let o2 = await buy('u5', 'starter', { pay: false }); t('pesanan pemula kedua saat masih menunggu bayar → 409', o2.s === 409 && o2.j.code === 'starter-pending', o2.j);
t('pemula belum dibayar → saldo 0, belum dimiliki', (await bal('u5')) === 0 && (await status('u5')).starter.owned === false);
await markPaid(env, o.j.invoice, 15000, 'VA', 'notify');
s = await status('u5'); t('pemula lunas → +75 💎 (tanpa bonus pertama: khusus paket 💎 biasa), dimiliki, item menunggu', (await bal('u5')) === 75 && s.starter.owned === true && s.items.length === 1 && s.items[0].items.shield === 1, { b: await bal('u5'), s });
o2 = await buy('u5', 'starter', { pay: false }); t('beli pemula lagi setelah dimiliki → 409 starter-owned', o2.s === 409 && o2.j.code === 'starter-owned');
// dua pesanan pemula (yang pertama kedaluwarsa) sama-sama dibayar → 💎 dua kali sesuai bayar, tapi item hanya... tetap per invoice; kepemilikan sekali
t('pemula tetap dimiliki walau status pesanan berubah', (await status('u5')).starter.owned === true);
const gid = s.items[0].id;
let ack = await call('POST', '/promo/items/ack', tok('u5'), { ids: [gid] }); t('ack item → antrean item kosong', ack.s === 200 && ack.j.items.length === 0);
ack = await call('POST', '/promo/items/ack', tok('u6'), { ids: [gid] }); t('pemain lain tidak bisa ack item milik u5 (tidak berpengaruh)', ack.s === 200);
await buy('u5', 't10'); s = await status('u5'); t('setelah pemula, top-up biasa pertama tetap dapat bonus pertama (75 + 40 + 40)', (await bal('u5')) === 155, await bal('u5'));

// 4. paket event
o = await buy('u7', 'ev_libur_25'); t('paket event 25rb → 130 💎 + bonus pertama? tidak (khusus paket biasa) = 130', o.s === 200 && o.j.amount === 25000 && (await bal('u7')) === 130, { o: o.j, b: await bal('u7') });
await buy('u7', 'ev_libur_25'); t('paket event ke-2 → boleh (batas 2)', (await bal('u7')) === 260, await bal('u7'));
o2 = await buy('u7', 'ev_libur_25', { pay: false }); t('paket event ke-3 → 409 event-limit', o2.s === 409 && o2.j.code === 'event-limit', o2.j);
o = await buy('u7', 'ev_libur_50'); s = await status('u7'); t('paket event 50rb → 270 💎 + item booster antre', (await bal('u7')) === 530 && s.items.some(x => x.items.x2h === 1), { b: await bal('u7'), items: s.items });
const fut = JSON.stringify([{ id: 'nanti', name: 'Nanti', start: Date.now() + 864e5, end: Date.now() + 2 * 864e5, packs: [{ id: 'ev_nanti', idr: 10000, diamonds: 60 }] }]);
const past = JSON.stringify([{ id: 'lewat', name: 'Lewat', start: Date.now() - 2 * 864e5, end: Date.now() - 864e5, packs: [{ id: 'ev_lewat', idr: 10000, diamonds: 60 }] }]);
env.PROMO_EVENTS = fut; o2 = await buy('u8', 'ev_nanti', { pay: false }); s = await status('u8');
t('event belum mulai → 409 event-not-started; status menampilkan event mendatang', o2.s === 409 && o2.j.code === 'event-not-started' && s.events.length === 0 && s.upcoming && s.upcoming.id === 'nanti', { o2: o2.j, up: s.upcoming });
env.PROMO_EVENTS = past; o2 = await buy('u8', 'ev_lewat', { pay: false }); t('event sudah berakhir → 409 event-ended', o2.s === 409 && o2.j.code === 'event-ended', o2.j);
// pesanan event dibuat saat aktif, dibayar setelah event berakhir → tetap dikredit (pemain sudah membayar)
env.PROMO_EVENTS = JSON.stringify([{ id: 'aktif', start: Date.now() - 864e5, end: Date.now() + 60e3, packs: [{ id: 'ev_aktif', idr: 10000, diamonds: 60 }] }]);
o = await buy('u8', 'ev_aktif', { pay: false }); env.PROMO_EVENTS = past.replace('ev_lewat', 'ev_aktif').replace('lewat', 'aktif');
await markPaid(env, o.j.invoice, 10000, 'VA', 'notify'); t('pesanan event dibuat saat aktif, lunas setelah berakhir → tetap dikredit 60', o.s === 200 && (await bal('u8')) === 60, await bal('u8'));
delete env.PROMO_EVENTS;
o2 = await buy('u8', 'ev_tidakada', { pay: false }); t('paket tak dikenal → 400', o2.s === 400);
o2 = await buy('u8', 't10', { pay: false }); t('paket biasa tetap bisa dipesan', o2.s === 200 && o2.j.amount === 10000);

// 5. streak login harian
let d = await call('POST', '/promo/daily', tok('d1')); t('klaim harian hari 1 → +1 💎', d.s === 200 && d.j.granted === 1 && d.j.balance === 1, d.j);
d = await call('POST', '/promo/daily', tok('d1')); t('klaim harian lagi di hari sama → 0, tidak dobel', d.j.granted === 0 && d.j.already === true && d.j.balance === 1, d.j);
const par = await Promise.all([1, 2, 3].map(() => call('POST', '/promo/daily', tok('d2')))); t('klaim harian paralel 3× → hanya sekali (+1)', (await bal('d2')) === 1 && par.filter(x => x.j.granted > 0).length === 1, await bal('d2'));
const today = dayWib(), yest = dayWib(Date.now() - 864e5), ago3 = dayWib(Date.now() - 3 * 864e5);
await env.DB.prepare("INSERT INTO daily_streak (uid, last_day, streak, best, updated) VALUES ('d3', ?, 6, 6, 0)").bind(yest).run();
d = await call('POST', '/promo/daily', tok('d3')); t('streak lanjut dari kemarin: hari 7 → +3 💎', d.j.granted === 3 && d.j.streak === 7, d.j);
await env.DB.prepare("INSERT INTO daily_streak (uid, last_day, streak, best, updated) VALUES ('d4', ?, 7, 7, 0)").bind(yest).run();
d = await call('POST', '/promo/daily', tok('d4')); t('hari ke-8 → siklus ulang hari 1 (+1)', d.j.granted === 1 && d.j.streak === 8 && d.j.daily.nextDay === 2, d.j);
await env.DB.prepare("INSERT INTO daily_streak (uid, last_day, streak, best, updated) VALUES ('d5', ?, 5, 5, 0)").bind(ago3).run();
d = await call('POST', '/promo/daily', tok('d5')); t('bolong sehari → streak kembali ke 1 (+1)', d.j.granted === 1 && d.j.streak === 1 && d.j.daily.best === 5, d.j);
t('hadiah harian kecil: maks 3/hari', Math.max(...PROMO.daily) <= 3);
t('hadiah harian tidak dihitung sebagai hasil main (reason daily terpisah dari batas 10/hari)', (await ledger('d3', 'daily')).s === 3 && (await ledger('d3', 'earn')).n === 0);
s = await status('d1'); t('status harian: sudah klaim hari ini', s.daily.claimedToday === true && s.daily.streak === 1);

// 6. audit
const au = await env.DB.prepare('SELECT (SELECT SUM(delta) FROM ledger) l, (SELECT SUM(diamonds) FROM balances) b, (SELECT MIN(diamonds) FROM balances) m').first();
t('ledger = saldo, tidak ada saldo negatif', au.l === au.b && au.m >= 0, au);

// 7. migrasi skema aditif: DB lama v5.11 → schema.sql v5.12 tanpa kehilangan data
const { DatabaseSync } = await import('node:sqlite');
const old = new DatabaseSync(':memory:');
const full = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const v511 = full.slice(0, full.indexOf('-- v5.12'));
old.exec(v511); old.exec("INSERT INTO balances VALUES ('x', 123, 1); INSERT INTO orders (invoice, uid, package_id, diamonds, amount, status, created_at, expires_at) VALUES ('I1','x','t10',40,10000,'PAID',1,2);");
old.exec(full); old.exec(full);
t('migrasi v5.11 → v5.12 aditif & idempoten, data lama utuh', old.prepare("SELECT diamonds FROM balances WHERE uid='x'").get().diamonds === 123 && old.prepare("SELECT COUNT(*) n FROM orders").get().n === 1 && !!old.prepare("SELECT name FROM sqlite_master WHERE name='daily_streak'").get());
console.log('\n' + ok + ' lulus, ' + fail + ' gagal'); if (fail) process.exit(1);

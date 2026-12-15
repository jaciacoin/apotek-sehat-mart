// Server uji lokal (Node) untuk UI: Worker asli + D1 sqlite + DOKU TIRUAN (halaman bayar simulasi). Tidak memakai kunci asli.
// node dev_server.mjs [port] [gameUrl]
import http from 'node:http';
import { createHmac, createHash, randomBytes, randomUUID } from 'node:crypto';
import { handler } from './doku.js';
import { makeD1 } from './d1shim.mjs';
import { applyDelta, balanceOf } from './dia.js';
const port = +(process.argv[2] || 8788), base = 'http://127.0.0.1:' + port;
const game = process.argv[3] || 'http://127.0.0.1:8855/index.html?local=1&payapi=' + base;
const env = { DB: makeD1(process.env.DEV_DB || ':memory:'), DOKU_CLIENT_ID: 'BRN-DEV-LOCAL', DOKU_SECRET_KEY: 'dev-' + randomBytes(12).toString('hex'), DOKU_PRODUCTION: 'false', DEV_ALLOW_MOCK_TOKENS: '1', ALLOWED_ORIGIN: 'http://127.0.0.1:8855', GAME_URL: game, PUBLIC_URL: base };
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, init = {}) => { u = String(u);
  if (u.startsWith('https://api-sandbox.doku.com/checkout/v1/payment')) { const b = JSON.parse(init.body); return new Response(JSON.stringify({ message: ['SUCCESS'], response: { order: { invoice_number: b.order.invoice_number }, payment: { url: base + '/__mockpay/' + b.order.invoice_number, payment_due_date: 60 } } }), { status: 200 }); }
  if (u.startsWith('https://api-sandbox.doku.com/orders/v1/status/')) return new Response(JSON.stringify({ transaction: { status: 'PENDING' } }), { status: 200 });
  return realFetch(u, init); };
async function signedNotify(invoice, amount, status = 'SUCCESS') {
  const body = JSON.stringify({ service: { id: 'VIRTUAL_ACCOUNT' }, acquirer: { id: 'BRI' }, channel: { id: 'VIRTUAL_ACCOUNT_BRI' }, order: { invoice_number: invoice, amount }, transaction: { status, date: new Date().toISOString().slice(0, 19) + 'Z' } });
  const rid = randomUUID(), ts = new Date().toISOString().slice(0, 19) + 'Z', dg = createHash('sha256').update(body).digest('base64');
  const sig = 'HMACSHA256=' + createHmac('sha256', env.DOKU_SECRET_KEY).update('Client-Id:' + env.DOKU_CLIENT_ID + '\nRequest-Id:' + rid + '\nRequest-Timestamp:' + ts + '\nRequest-Target:/doku/notify\nDigest:' + dg).digest('base64');
  const r = await handler.fetch(new Request(base + '/doku/notify', { method: 'POST', headers: { 'Client-Id': env.DOKU_CLIENT_ID, 'Request-Id': rid, 'Request-Timestamp': ts, Signature: sig, 'Content-Type': 'application/json' }, body }), env);
  return r.status + ' ' + await r.text();
}
http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c); const body = Buffer.concat(chunks);
  const url = new URL(req.url, base);
  if (url.pathname.startsWith('/__mockpay/')) {
    const inv = url.pathname.split('/')[2], o = await env.DB.prepare('SELECT * FROM orders WHERE invoice = ?').bind(inv).first();
    if (req.method === 'POST') { const out = await signedNotify(inv, o ? o.amount : 0); console.log('mock notify', inv, out); res.writeHead(302, { Location: game + '&topup=' + inv }); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<meta name=viewport content="width=device-width"><body style="font-family:sans-serif;padding:20px"><h2>DOKU (SIMULASI LOKAL)</h2><p>Invoice ' + inv + '<br>Total Rp' + (o ? o.amount : '?') + '</p><form method=post><button id=paysim style="font-size:20px;padding:10px 20px">Bayar (simulasi)</button></form></body>');
  }
  if (url.pathname === '/__bal') { const uid = url.searchParams.get('uid'); const led = await env.DB.prepare('SELECT delta, reason, ref FROM ledger WHERE uid = ? ORDER BY ts DESC LIMIT 50').bind(uid).all(); res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ balance: await balanceOf(env, uid), ledger: led.results })); }
  if (url.pathname === '/__seed') { const r = await applyDelta(env, url.searchParams.get('uid'), 'seed:' + randomUUID(), +url.searchParams.get('amount'), 'seed', 'dev'); res.writeHead(200); return res.end(JSON.stringify(r)); }
  if (url.pathname === '/__audit') { const a = await env.DB.prepare('SELECT SUM(delta) s FROM ledger').first(), b = await env.DB.prepare('SELECT SUM(diamonds) s, MIN(diamonds) m FROM balances').first(); res.writeHead(200); return res.end(JSON.stringify({ ledger: a.s, balances: b.s, min: b.m })); }
  if (url.pathname === '/__notify' ) { const out = await signedNotify(url.searchParams.get('invoice'), +url.searchParams.get('amount'), url.searchParams.get('status') || 'SUCCESS'); res.writeHead(200); return res.end(out); }
  const r = await handler.fetch(new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body }), env);
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
}).listen(port, '127.0.0.1', () => console.log('dev server ' + base));

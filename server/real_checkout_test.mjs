// Uji NYATA create-checkout ke DOKU production (TIDAK membayar apa pun). Kredensial dibaca dari env shell, tidak pernah dicetak.
import { handler as worker } from './doku.js';
import { makeD1 } from './d1shim.mjs';
if (!process.env.DOKU_CLIENT_ID || !process.env.DOKU_SECRET_KEY) { console.log('env DOKU_* tidak ada'); process.exit(1); }
const env = { DB: makeD1(), DOKU_CLIENT_ID: process.env.DOKU_CLIENT_ID, DOKU_SECRET_KEY: process.env.DOKU_SECRET_KEY, DOKU_PRODUCTION: 'true', DEV_ALLOW_MOCK_TOKENS: '1', ALLOWED_ORIGIN: 'https://jaciacoin.github.io', GAME_URL: 'https://jaciacoin.github.io/apotek-sehat-mart/', PUBLIC_URL: process.env.PUBLIC_URL || 'https://asm-pay.invalid' };
const realFetch = globalThis.fetch; let seen = [];
globalThis.fetch = async (u, i) => { const r = await realFetch(u, i); const c = r.clone(); let j = null; try { j = await c.json(); } catch (e) {} seen.push({ path: new URL(String(u)).pathname, status: r.status, j }); return r; };
const res = await worker.fetch(new Request('https://local/orders', { method: 'POST', headers: { Authorization: 'Bearer mock-token-uji-deka', 'Content-Type': 'application/json' }, body: JSON.stringify({ packageId: 't10' }) }), env);
const out = await res.json();
const d = seen.find(s => s.path === '/checkout/v1/payment');
console.log('worker status', res.status, out.error || '');
console.log('DOKU HTTP', d && d.status, 'message', JSON.stringify(d && d.j && d.j.message));
const p = d && d.j && d.j.response && d.j.response.payment;
if (p) { const u = new URL(p.url); console.log('payment url host', u.host, 'path prefix', u.pathname.split('/').slice(0, 2).join('/')); console.log('due', p.payment_due_date, 'expired', p.expired_date); console.log('methods', (p.payment_method_types || []).join(', ')); console.log('invoice', out.invoice, 'amount', d.j.response.order && d.j.response.order.amount); }
else console.log('DOKU error body', JSON.stringify(d && d.j).replace(new RegExp(env.DOKU_CLIENT_ID, 'g'), '[CID]').slice(0, 600));
if (out.invoice) { // validasi signature GET juga (Check Status) — paksa umur > 60 dtk
  await env.DB.prepare('UPDATE orders SET created_at = created_at - 120000 WHERE invoice = ?').bind(out.invoice).run();
  const s = await worker.fetch(new Request('https://local/orders/' + out.invoice, { headers: { Authorization: 'Bearer mock-token-uji-deka' } }), env);
  const cs = seen.find(x => x.path.startsWith('/orders/v1/status/'));
  console.log('check-status HTTP', cs && cs.status, 'txn status', JSON.stringify(cs && cs.j && (cs.j.transaction || cs.j.error || cs.j.message)).slice(0, 300), '→ order', (await s.json()).order.status);
}

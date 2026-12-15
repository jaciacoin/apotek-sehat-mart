// Kirim HTTP Notification DOKU SIMULASI (ditandatangani sendiri) ke Worker lokal/deploy.
// Pakai: SECRET=... CID=... node sim_notify.mjs <baseUrl> <invoice> <amount> [status]
import { createHmac, createHash, randomUUID } from 'node:crypto';
const [base, invoice, amount, status = 'SUCCESS'] = process.argv.slice(2);
const body = JSON.stringify({ service: { id: 'QRIS' }, acquirer: { id: 'DOKU' }, channel: { id: 'QRIS_DOKU' }, order: { invoice_number: invoice, amount: Number(amount) }, transaction: { status, date: new Date().toISOString().slice(0, 19) + 'Z' } });
const rid = randomUUID(), ts = new Date().toISOString().slice(0, 19) + 'Z', digest = createHash('sha256').update(body).digest('base64');
const sig = 'HMACSHA256=' + createHmac('sha256', process.env.SECRET).update('Client-Id:' + process.env.CID + '\nRequest-Id:' + rid + '\nRequest-Timestamp:' + ts + '\nRequest-Target:/doku/notify\nDigest:' + digest).digest('base64');
const r = await fetch(base + '/doku/notify', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Client-Id': process.env.CID, 'Request-Id': rid, 'Request-Timestamp': ts, Signature: process.env.BADSIG ? sig.slice(0, -4) + 'AAA=' : sig }, body });
console.log(r.status, await r.text());

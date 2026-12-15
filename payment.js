// ============================================================
// HOOK PEMBAYARAN v5.8 — DOKU Checkout lewat Cloudflare Worker (server/).
//  1. createOrder(pkg) → POST {endpoint}/orders (Firebase ID token). Harga ditentukan SERVER dari ID paket.
//  2. Pemain membayar di halaman DOKU (VA bank, minimarket, e-wallet… sesuai metode aktif).
//  3. DOKU memanggil webhook Worker (signature HMAC diverifikasi) → pesanan PAID.
//  4. Game memanggil claim(invoice, nonce) → server memberi 💎 SEKALI per pesanan.
// Tidak ada kunci DOKU di kode klien.
// ============================================================
(() => {
const cfg = window.PAYMENT_CONFIG || {};
let base = (cfg.endpoint || '').replace(/\/$/, '');
try { const q = new URLSearchParams(location.search).get('payapi'); if (q && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)) base = q.replace(/\/$/, ''); } catch (e) {} // uji lokal saja
const configured = !!base && (cfg.provider || 'doku') === 'doku';
async function call(path, BK, opt = {}) {
  const token = BK && BK.getIdToken ? await BK.getIdToken() : null;
  if (!token) throw new Error('Masuk dengan akun email dulu (sesi login habis?).');
  let r;
  try { r = await fetch(base + path, { method: opt.method || 'GET', headers: { Authorization: 'Bearer ' + token, ...(opt.body ? { 'Content-Type': 'application/json' } : {}) }, body: opt.body ? JSON.stringify(opt.body) : undefined }); }
  catch (e) { throw new Error('Tidak bisa menghubungi server pembayaran (cek internet).'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok && !opt.allow) { const er = new Error(j.error || ('server ' + r.status)); er.status = r.status; er.body = j; throw er; }
  return j;
}
window.Payment = {
  get configured() { return configured; },
  get UNAVAILABLE() { return !configured; },
  async createOrder(pkg, { BK }) { const j = await call('/orders', BK, { method: 'POST', body: { packageId: pkg.id } }); if (!j.paymentUrl) throw new Error(j.error || 'Gagal membuat pembayaran.'); return j; },
  async orders({ BK }) { return (await call('/orders', BK)).orders || []; },
  async status(invoice, { BK }) { return (await call('/orders/' + encodeURIComponent(invoice), BK)).order; },
  async claim(invoice, nonce, { BK }) { return call('/orders/' + encodeURIComponent(invoice) + '/claim', BK, { method: 'POST', body: { nonce }, allow: true }); },
  async api(path, opt, BK) { return call(path, BK, opt || {}); }, // v5.11: 💎 server (/dia, /gift)
  get base() { return base; },
  async purchase() { return { ok: false, unavailable: true }; } // API lama (Midtrans) — tidak dipakai lagi
};
})();

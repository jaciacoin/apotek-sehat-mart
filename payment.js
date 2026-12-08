// ============================================================
// HOOK PEMBAYARAN (satu-satunya titik integrasi pembayaran) — v5
// ------------------------------------------------------------
// v5.1: selama payment-config.js belum diisi (endpoint kosong) top-up = "Segera hadir": tombol nonaktif, purchase() tidak memberi apa pun (tidak ada permata gratis).
// MODE NYATA (setelah merchant terdaftar & Worker di-deploy, lihat server/SETUP.md):
//   1. purchase(pkg) → POST {endpoint}/create-transaction dengan Firebase ID token (server memverifikasi akun).
//      Server yang menentukan harga dari ID paket (klien TIDAK mengirim nominal).
//   2. Server membuat transaksi Midtrans Snap → klien membuka pop-up Snap: pilih QRIS / Virtual Account.
//   3. Midtrans memanggil webhook Worker → Worker memverifikasi signature + cek status ke Midtrans
//      → menambah players/{uid}.wallet di Firestore. Klien HANYA membaca wallet (game.js applyWallet).
//   Tidak ada server key / signature key / nomor rekening di kode klien.
// ============================================================
(() => {
const cfg = window.PAYMENT_CONFIG || {};
const configured = !!(cfg.endpoint && cfg.clientKey);
function loadSnap() {
  if (window.snap) return Promise.resolve(window.snap);
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = cfg.production ? 'https://app.midtrans.com/snap/snap.js' : 'https://app.sandbox.midtrans.com/snap/snap.js';
    s.setAttribute('data-client-key', cfg.clientKey);
    s.onload = () => res(window.snap); s.onerror = () => rej(new Error('Gagal memuat halaman pembayaran'));
    document.head.appendChild(s);
  });
}
window.Payment = {
  get configured() { return configured; },
  get UNAVAILABLE() { return !configured; },
  async purchase(pkg, ctx = {}) {
    if (!configured) return { ok: false, unavailable: true }; // v5.1: TIDAK ADA mode demo yang memberi permata. Belum dikonfigurasi = tidak memberi apa pun.
    const { session, BK } = ctx;
    if (!session || session.kind !== 'user' || !BK) throw new Error('Masuk dengan akun email dulu untuk top-up (agar permata tersimpan di akunmu).');
    const token = await BK.getIdToken();
    if (!token) throw new Error('Sesi login habis, silakan masuk lagi.');
    const r = await fetch(cfg.endpoint.replace(/\/$/, '') + '/create-transaction', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ packageId: pkg.id })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.snapToken) throw new Error(j.error || ('server ' + r.status));
    const snap = await loadSnap();
    return new Promise(resolve => {
      snap.pay(j.snapToken, {
        onSuccess: () => resolve({ ok: false, pending: true, orderId: j.orderId }), // tetap tunggu webhook (server) — jangan percaya klien
        onPending: () => resolve({ ok: false, pending: true, orderId: j.orderId }),
        onError: () => resolve({ ok: false, error: true }),
        onClose: () => resolve({ ok: false, pending: true, orderId: j.orderId })
      });
    });
  }
};
})();

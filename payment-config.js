// ================================================================
// KONFIGURASI TOP-UP (QRIS / Virtual Account) — JANGAN isi server key / rahasia di sini!
// endpoint  = URL Cloudflare Worker (lihat server/SETUP.md), mis. https://asm-pay.<akun>.workers.dev
// clientKey = Midtrans CLIENT key (publik). Server key HANYA di Worker secret.
// Selama endpoint kosong → Toko Permata tetap MODE DEMO.
// ================================================================
window.PAYMENT_CONFIG = {
  endpoint: '',
  provider: 'midtrans',
  clientKey: '',
  production: false
};

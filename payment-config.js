// ================================================================
// KONFIGURASI TOP-UP 💎 via DOKU Checkout — JANGAN isi Client ID / Secret Key di sini!
// endpoint = URL Cloudflare Worker (lihat server/SETUP.md), mis. https://asm-pay.<akun>.workers.dev
// Semua kunci DOKU HANYA disimpan sebagai Worker secret. Selama endpoint kosong → top-up "Segera hadir" (tidak memberi permata).
// ================================================================
window.PAYMENT_CONFIG = {
  endpoint: 'https://asm-pay.apoteksehatmart.workers.dev',
  provider: 'doku'
};

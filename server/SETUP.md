# Top Up 💎 via DOKU Checkout — Apotek Sehat Mart (v5.8.0)

Status: kode server + game SELESAI & teruji lokal. Worker **belum di-deploy** sampai Cloudflare login (langkah Deploy 1).
Selama payment-config.js → endpoint kosong, menu Top Up tampil "Segera hadir" dan **tidak memberi permata apa pun**.
Tidak ada Client ID / Secret Key DOKU di repo. Keduanya hanya Worker secret.

## Arsitektur (gratis)
- **Cloudflare Worker asm-pay + D1** (paket gratis).
- Game (login Firebase) → POST /orders {packageId} → Worker cek ID token Firebase, harga dari server (PACKAGES di doku.js),
  panggil **DOKU Checkout** POST /checkout/v1/payment (signature HMAC-SHA256: Client-Id, Request-Id, Request-Timestamp, Request-Target, Digest) → URL pembayaran.
- Pemain bayar di halaman DOKU → DOKU kirim **HTTP Notification** ke /doku/notify → Worker verifikasi Signature (HMAC dari header + path + Digest body mentah, Client-Id harus cocok), cek nominal = pesanan → PAID (UPDATE bersyarat → idempoten).
- Cadangan: bila notifikasi terlambat, GET /orders memanggil **Check Status** DOKU (/orders/v1/status/{invoice}, ≥60 dtk setelah dibuat).
- Game memanggil POST /orders/{invoice}/claim {nonce} → 💎 diberikan **sekali per pesanan** (nonce disimpan game sebelum klaim → aman diulang bila koneksi putus; nonce lain ditolak).
- players/{uid}.wallet Firestore lama **tidak dipercaya lagi** (bisa ditulis klien) — applyWallet dimatikan. Tidak perlu service account / ubah rules Firestore.

## Paket (server = sumber kebenaran; samakan dengan ../data58.js)
| ID | Harga | 💎 | Bonus |
|---|---|---|---|
| t10 | Rp10.000 | 40 | — |
| t25 | Rp25.000 | 110 | +10% |
| t50 | Rp50.000 | 230 | +15% |
| t100 | Rp100.000 | 500 | +25% |

## Deploy
1. **Login Cloudflare (sekali, akun Cloudflare gratis):** cd server && npx wrangler login (buka link di browser, Allow).
   Alternatif tanpa browser: buat API Token (template "Edit Cloudflare Workers" + izin D1 Edit), set env CLOUDFLARE_API_TOKEN & CLOUDFLARE_ACCOUNT_ID.
2. bash server/deploy.sh (membaca env DOKU_CLIENT_ID & DOKU_SECRET_KEY, membuat D1 + tabel, deploy, set secret, mengisi endpoint di payment-config.js).
3. DOKU Back Office → Notification URL = https://asm-pay.<subdomain>.workers.dev/doku/notify
   (Worker juga mengirim override_notification_url per transaksi, jadi ini cadangan).
4. Commit & push payment-config.js + server/wrangler.toml.

## Uji
- node server/test_worker.mjs — 35 uji (signature vs node:crypto & format docs DOKU, notifikasi palsu/diubah/ganda, nominal, klaim sekali, rekonsiliasi).
- node server/real_checkout_test.mjs — buat 1 sesi Checkout NYATA (tidak membayar).
- SECRET=.. CID=.. node server/sim_notify.mjs <url> <invoice> <amount> — notifikasi simulasi bertanda tangan.
- node server/dev_server.mjs — server lokal + DOKU tiruan untuk uji UI (index.html?mock=1&payapi=http://127.0.0.1:8788).

## Catatan
- Metode aktif di akun DOKU saat uji (15 Des 2026): VA BRI/BNI/Permata/CIMB/Danamon/BSI/Maybank/BTN/BJB/BNC/Sinarmas/DOKU, Alfamart, Indomaret, DOKU e-wallet, Akulaku.
  **QRIS, BCA VA, OVO/DANA/ShopeePay belum aktif** — aktifkan di DOKU Back Office bila ingin; muncul otomatis tanpa ubah kode.
- Batasan jujur: progres game (termasuk 💎) tetap disimpan klien (stateJson). Top up asli tidak bisa dipalsukan (harus lunas di DOKU), tapi anti-curang penuh butuh ekonomi berbasis server.

## v5.11 — 💎 server-authoritative (D1 = sumber kebenaran)
- Tabel baru: `balances` (CHECK diamonds >= 0), `ledger` (id = kunci idempoten), `gifts`. Dibuat otomatis oleh `deploy.sh` (schema.sql).
- Auth: Firebase ID token diverifikasi di Worker (RS256, kunci publik Google securetoken, aud/iss = `FIREBASE_PROJECT_ID`). Kode: `auth.js`.
- Endpoint (`dia.js`): GET /dia/balance, POST /dia/sync {local, ops[]}, POST /dia/spend, GET /dia/ledger, POST /gift/send, GET /gift/inbox, POST /gift/claim.
- Setiap mutasi = satu D1 batch (transaksi): buat baris saldo bila perlu → INSERT ledger (id unik) → UPDATE saldo. Saldo kurang → CHECK gagal → seluruh batch batal. Ulang op yang sama → PRIMARY KEY gagal → replay (tidak dobel).
- Kebijakan (POLICY di dia.js): impor saldo klien lama SEKALI, maks 5.000 💎 + total top-up DOKU lunas yang sudah diklaim klien lama (dikurangi top-up yang sudah dikredit server); 💎 hasil main maks 10/hari (WIB); hadiah juara bulanan maks 50, sekali per bulan; kirim hadiah: biaya 10%, email terverifikasi (token), akun ≥ 3 hari (Identity Toolkit createdAt), Lv ≥ 8 (dibaca dari players/{uid} di Firestore memakai token pemain), maks 50 kiriman/hari, jumlah tanpa batas (batas = saldo server).
- Top-up DOKU: notify/check-status terverifikasi langsung mengkredit D1 (ledger tu:<invoice>); klaim di game hanya menandai riwayat & mengembalikan saldo server.
- Hadiah DEV +1.000.000 💎: sekali per email (DEV_EMAIL), hanya bila token email_verified == true.
- Uji lokal: node test_dia.mjs (auth RS256 + D1 shim) dan node test_worker.mjs.

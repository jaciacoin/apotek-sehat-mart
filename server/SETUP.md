# Setup Top-up QRIS / Virtual Account — Apotek Sehat Mart

Status: **kode siap, BELUM di-deploy**. Sampai langkah 6 selesai, top-up tampil "Segera hadir" (nonaktif, TIDAK memberi permata — mode demo gratis sudah dihapus di v5.1).
Tidak ada server key, signature key, atau nomor rekening di repo. Semua rahasia disimpan sebagai *secret* Cloudflare Worker.

## Kenapa Midtrans
| | Midtrans | Xendit | Tripay | Duitku | iPaymu |
|---|---|---|---|---|---|
| Daftar perorangan | Ya, **cukup KTP** untuk QRIS, GoPay & transfer bank | Ya, KTP + NPWP | Ya (orang perseorangan), tetapi **pendaftaran pengguna baru ditutup sementara** (dilaporkan sejak Agu 2026) | Ya, KTP + NPWP + rekening (nama sama); **BCA VA hanya badan usaha** | Ya, akun personal langsung bisa VA & QRIS |
| QRIS | 0,7% (sudah PPN)* | 0,63% (sudah pajak) | Rp750 + 0,7% | 0,7% (sudah PPN) | 0,7% |
| Virtual Account | Rp4.000 + PPN (≈Rp4.440) | Rp4.000 + PPN | Rp4.250 (BCA Rp5.500) | Rp3.000 (BCA Rp5.000, Mandiri Rp4.000) | Rp3.500–Rp4.000 (BCA Rp4.000) |
| Biaya lain | Tarik dana Rp5.000 (menurut halaman pembanding) | **Rp25.000/bulan per akun aktif** | Tarik dana Rp7.500, min Rp30.000 | — | Tarik ke bank lain Rp7.500 |
| Pencairan ke rekening BCA | Ya (rekening terdaftar) | Ya | Ya (rekening pribadi atas nama akun) | Ya | Ya |

\* Halaman harga Midtrans menyebut perusahaan **game & produk digital** bisa dikenai tarif QRIS/e-wallet berbeda (angka tidak dipublikasikan) — **tanyakan saat aktivasi**.

**Rekomendasi: Midtrans** — satu-satunya yang resmi menyebut cukup KTP untuk QRIS + transfer bank, ada sandbox, pop-up Snap sudah menampilkan QRIS & VA (BCA VA termasuk), dan biaya QRIS termasuk termurah. Cadangan: Xendit (QRIS 0,63%) bila Deka sudah punya NPWP, tetapi ada biaya Rp25.000/bulan.

Sumber (dibaca 8 Des 2026):
- https://midtrans.com/ (syarat KTP, biaya per transaksi sukses) · https://docs.midtrans.com/docs/berapa-harga-midtrans-payment-service (PPN) · https://pay.kasera.id/banding/midtrans (tabel biaya Midtrans per metode, tarik dana Rp5.000, catatan tarif game) · https://beta.midtrans.com/passport (dokumen & langkah aktivasi)
- https://docs.midtrans.com/docs/access-keys (Server Key & Signature Secret Key sejak 28 Okt 2026)
- https://www.xendit.co/id/xendit-for-individual-and-micro-business/ · https://id.xendit.co/biaya/index.html · https://id.xendit.co/kalkulator-harga/index.html
- https://tripay.co.id/developer · https://tripay.co.id/page/terms-and-conditions · https://fintar.id/banding/tripay (status pendaftaran)
- https://www.duitku.com/harga/ · https://docs.duitku.com/en/account/ · https://www.duitku.com/frequently-asked-questions/
- https://ipaymu.com/id/pricing/ · https://ipaymu.com/en/contact-sales/ · https://ipaymu.com/id/faq-product-and-service/

## Yang perlu Deka siapkan
- KTP (wajib), NPWP (disarankan; wajib bila nanti ingin metode selain QRIS/GoPay/transfer bank).
- **Rekening BCA milik Deka** atas nama yang sama dengan KTP (diisi langsung di dashboard Midtrans — **jangan** taruh nomornya di kode/repo).
- Halaman info toko yang bisa diakses publik: kontak (email/telepon), deskripsi produk (permata dalam game), harga Rupiah,
  syarat & ketentuan + kebijakan refund. Bisa halaman sederhana di GitHub Pages.
- Akun Cloudflare gratis (untuk Worker) dan akses Firebase Console project `apotek-sehat-mart`.

## Langkah
### 1. Daftar Midtrans (sandbox dulu)
1. Buka https://midtrans.com/passport → Daftar → verifikasi email.
2. Login → otomatis masuk **Sandbox**. Pilih jenis bisnis **Individu**, isi data & unggah KTP untuk aktivasi production.
3. Di Sandbox: **Settings → Access Keys**:
   - catat **Client Key** (publik),
   - **Generate server key** dengan izin *Snap Checkout = Write* dan *Core API = Read* (salin sekali, simpan aman),
   - lihat **Signature Secret Key** (untuk verifikasi webhook).

### 2. Service account Firebase (agar Worker bisa menulis wallet)
1. Google Cloud Console project `apotek-sehat-mart` → IAM & Admin → Service Accounts → **Create** (mis. `asm-pay-worker`).
2. Beri peran **Cloud Datastore User** saja (prinsip izin minimum).
3. Keys → Add key → JSON → unduh. File ini RAHASIA: jangan kirim lewat chat, jangan commit.

### 3. Siapkan Worker (belum deploy)
```bash
cd server
npm i -g wrangler          # atau pakai: npx wrangler ...
wrangler login
# isi FIREBASE_WEB_API_KEY di wrangler.toml (= apiKey publik di web/firebase-config.js)
wrangler secret put MIDTRANS_SERVER_KEY        # tempel Server Key sandbox
wrangler secret put MIDTRANS_SIGNATURE_KEY     # tempel Signature Secret Key sandbox
wrangler secret put GCP_SERVICE_ACCOUNT        # tempel ISI file JSON service account
node test_worker.mjs                           # uji lokal (tanpa jaringan)
```

### 4. Deploy Worker (sandbox) — lakukan setelah langkah 1–3
```bash
wrangler deploy            # hasil: https://asm-pay.<akun>.workers.dev
curl https://asm-pay.<akun>.workers.dev/health
```

### 5. Hubungkan Midtrans → Worker
Midtrans Dashboard (Sandbox) → Settings → **Payment → Notification URL**: `https://asm-pay.<akun>.workers.dev/webhook`.

### 6. Hubungkan game → Worker
Isi `web/payment-config.js`:
```js
window.PAYMENT_CONFIG = { endpoint: 'https://asm-pay.<akun>.workers.dev', provider: 'midtrans', clientKey: '<CLIENT KEY sandbox>', production: false };
```
Commit & push. Tombol top-up otomatis aktif (hanya untuk pemain yang login email).

### 7. Kunci Firestore untuk fase pembayaran
Firebase Console → Firestore → Rules → tempel isi `server/firestore.rules.payments` → **Publish**.
Aturan ini mencegah klien menulis `players/{uid}.wallet` dan koleksi `purchases` (hanya Worker/service account).

### 8. Uji di sandbox
- Beli paket di game → pop-up Snap → pilih QRIS atau BCA VA → bayar pakai simulator: https://simulator.sandbox.midtrans.com/
- Cek: dokumen `purchases/<orderId>` berubah `paid`, `players/<uid>.wallet.diamonds` bertambah, game menampilkan "Top-up masuk".
- Kirim ulang notifikasi yang sama dari dashboard → tidak boleh menambah 💎 dua kali.

### 9. Go-live (production)
1. Aktivasi akun production disetujui Midtrans.
2. Ulangi langkah 1.3 di **Production** (kunci berbeda) → `wrangler secret put ...` lagi dengan kunci production.
3. `wrangler.toml`: `MIDTRANS_PRODUCTION = "true"` → `wrangler deploy`.
4. Notification URL production → `/webhook`.
5. `web/payment-config.js`: `clientKey` production, `production: true` → push.

## Keamanan
- Harga paket ditentukan di server (`PACKAGES` di worker.js); klien hanya mengirim ID paket.
- Webhook: SHA-512 signature (order_id + status_code + gross_amount + Signature Secret Key) **dan** cek status langsung ke API Midtrans, cek nominal, idempoten (precondition updateTime).
- Rotasi Signature Secret Key: sementara isi juga `MIDTRANS_SIGNATURE_KEY_OLD`, lalu hapus setelah tidak ada notifikasi lama.
- Batasan jujur: progres game (termasuk 💎 hasil main) masih disimpan klien; 💎 hasil beli terlindungi di `wallet`. Anti-curang penuh butuh ekonomi berbasis server.

APOTEK SEHAT MART v4.0.0 — Simulator Apotek (web, tanpa iklan)
Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.

Main: https://jaciacoin.github.io/apotek-sehat-mart/  (HP: putar landscape, tombol ⛶ / Tambahkan ke Layar Utama)

FILE
- index.html, style.css   : tampilan & skala layar (1280x720 landscape)
- data.js                 : produk, kategori, resep, kasus swamedikasi, tema, kendaraan
- data4.js                : v4 — SPG, merchandise, paket & kurs permata, teks ulasan, event mingguan, kuis, prestasi, hadiah login, filter kata kasar
- game.js                 : logika game (classic script)
- backend.js              : ES module — Firebase Auth (Email/Password) + Firestore; fallback mode tamu
- firebase-config.js      : firebaseConfig (web config publik; keamanan diatur Security Rules)
- firestore.rules         : contoh aturan keamanan yang LEBIH KETAT (opsional, lihat bawah)
- people.js, art.js       : karakter & ilustrasi produk (Canvas)
- payment.js              : SATU-SATUNYA hook pembayaran (MODE DEMO, tanpa SDK)
- manifest.json, sw.js, icons/ : PWA (offline + fullscreen). SW juga meng-cache SDK Firebase 10.14.1.

AKUN & PENYIMPANAN
- Login pertama: Masuk / Daftar (email + password), Lupa password (email reset dari Firebase), atau "Main sebagai tamu" (lokal saja).
- Akun baru: pemain bebas memberi nama apotek (3–24 karakter, filter kata kasar). Simpanan v1–v3 / tamu di perangkat bisa dipindahkan ke akun.
- Firestore: players/{uid} = { stateJson, apotekName, name, level, clientSavedAt, version, claimed, updatedAt }.
  Simpan otomatis tiap ±20 dtk, saat tutup toko, dan saat keluar. Cache lokal per akun: localStorage apotekSehatMart_v4_u_<uid>.
- Bila firebase-config.js berisi PASTE_..., offline saat pertama buka, atau SDK gagal dimuat → hanya mode tamu (ada banner).

PERINGKAT OMSET BULANAN
- leaderboard/{YYYY-MM}/entries/{uid} = { name, apotekName, omset, level, updatedAt }. Bulan = bulan kalender WIB.
- Klien menulis entri miliknya saat tutup toko / buka panel. Top 50 + peringkat sendiri (count query).
- Hadiah: saat login pertama di bulan baru, klien membaca 3 besar bulan lalu. Juara 1/2/3 = bonus kas 30%/20%/15% dari
  omset bulanannya + 5 💎, diklaim sekali (players/{uid}.claimed["YYYY-MM"]).
- JUJUR: peringkat yang ditulis dari klien BISA dicurangi (pemain bisa mengubah kode/permintaan).
  Batas dasar: omset yang dihitung maks Rp4 jt + Rp500 rb × level per hari game; firestore.rules contoh membatasi bentuk data,
  omset tidak boleh turun, dan hanya boleh menulis bulan berjalan (WIB). Anti-curang sungguhan butuh Cloud Functions
  (paket Blaze) yang menghitung/validasi omset di server dan membagikan hadiah dari server.

MATEMATIKA PERMATA (top-up masih DEMO)
- Paket: 60 💎 Rp15.000 (Rp250/💎) · 330 💎 Rp69.000 (Rp209/💎) · 700 💎 Rp139.000 (Rp199/💎) · 1.500 💎 Rp279.000 (Rp186/💎)
  · Paket Pemula 150 💎 + Rp500.000 modal Rp29.000 (sekali).
- Tukar 💎 → kas: 1 💎 = Rp25.000.  Bayar langsung pakai 💎: 1 💎 = Rp33.000 nilai barang → ±24% lebih hemat.
- Harga 💎 = pembulatan ke atas (harga Rupiah ÷ 33.000). Contoh: rak Rp750.000 = 23 💎 (≈Rp4.800 uang asli pada paket 330);
  SPG Vitamin Rp350.000 = 11 💎; Booth Vitamin Rp2,5 jt = 76 💎.
- Adil: semua item tetap bisa dibeli dengan kas dari omset. Saat kas kurang muncul tombol "Bayar pakai 💎".

FITUR v4 LAIN
- SPG (slot dibuka Lv 3/6/10/15) + Petugas Kebersihan; biaya rekrut + gaji harian dipotong saat tutup toko; ROI per SPG di laporan.
- Merchandise: standee, gondola ujung, booth vitamin, pojok anak, pojok cek tensi, chiller kasir.
- Ulasan Pelanggan (pin peta, 1–5★, teks dari kejadian nyata, balas dengan template). Rating rata-rata memengaruhi jumlah pengunjung.
- Event mingguan, inspeksi pengawas acak (ED, kebersihan, catatan suhu), kuis farmasi harian, hadiah login 7 hari (pasti, bukan gacha),
  prestasi, teaser Cabang ke-2. Tanpa iklan.

PENGUJIAN LOKAL (hanya di localhost): ?local=1 = paksa mode tamu, ?mock=1 = backend tiruan di localStorage.

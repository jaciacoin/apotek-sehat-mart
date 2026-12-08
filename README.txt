APOTEK SEHAT MART v5.3.0 — Simulator Apotek (web, tanpa iklan)
Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.

Main: https://jaciacoin.github.io/apotek-sehat-mart/  (HP: putar landscape, tombol ⛶ / Tambahkan ke Layar Utama)

FILE
- index.html, style.css   : tampilan & skala layar (1280x720 landscape)
- data.js                 : produk, kategori, resep, kasus swamedikasi, tema, kendaraan
- data4.js                : v4 — SPG, merchandise, paket permata, teks ulasan, event mingguan, kuis, prestasi, hadiah login, filter kata kasar
- data51.js               : v5.1 — kurs 💎 baru (tukar Rp12.500), Apoteker Pendamping, Prime Pass, Koleksi Premium, batas 💎 gratis
- data53.js               : v5.3 — gaya visual tiap lokasi, kru per cabang, interior 💎, album, musim, target cabang, kirim hadiah
- data54.js               : v5.3 — rak maks 12 & 191 produk, Aset Mewah, pesanan online (TokoHijau/TikTak Shop/Shoppa fiktif), IPO, multi-kasir, hadiah peringkat
- assets/luxury/          : foto aset mewah (WebP 800px, lisensi bebas — lihat CREDITS.txt)
- data5.js                : v5 — kurs permata baru, kenaikan biaya, 11 kategori + 50 produk baru, fitur khusus 💎, bingkai & logo, SPG premium, tema eksklusif
- game.js                 : logika game (classic script)
- backend.js              : ES module — Firebase Auth + Firestore (utama), antrean tulis lokal (WAL) + retry + failover ke Supabase / antrean HP
- supabase-config.js      : server cadangan Supabase (placeholder PASTE_ → failover hanya antrean lokal)
- supabase.sql            : tabel players & leaderboard_entries + RLS untuk server cadangan
- payment-config.js       : endpoint Worker + Midtrans CLIENT key (kosong = MODE DEMO). Tanpa server key/rahasia.
- firebase-config.js      : firebaseConfig (web config publik; keamanan diatur Security Rules)
- firestore.rules         : contoh aturan keamanan yang LEBIH KETAT (opsional, lihat bawah)
- people.js, art.js       : karakter & ilustrasi produk (Canvas)
- payment.js              : SATU-SATUNYA hook pembayaran (DEMO; mode nyata = Midtrans Snap via Worker, lihat server/SETUP.md)
- manifest.json, sw.js, icons/ : PWA (offline + fullscreen). SW juga meng-cache SDK Firebase 10.14.1.

AKUN & PENYIMPANAN
- Login pertama: Masuk / Daftar (email + password), Lupa password (email reset dari Firebase), atau "Main sebagai tamu" (lokal saja).
- Akun baru: pemain bebas memberi nama apotek (3–24 karakter, filter kata kasar). Simpanan v1–v3 / tamu di perangkat bisa dipindahkan ke akun.
- Firestore: players/{uid} = { stateJson, apotekName, name, level, clientSavedAt, version, claimed, devGrant1M, updatedAt, wallet* }.
  (*wallet hanya ditulis server pembayaran.) Cache lokal per akun: localStorage apotekSehatMart_v4_u_<uid> (state v5 di dalamnya).
- v5 hemat tulis: autosave tiap 60 dtk (+ saat tutup toko, beli pakai 💎, hadiah DEV, keluar); backend menggabungkan tulisan
  (maks 1 tulis pemain / 20 dtk) dan papan peringkat maks 1 tulis / 5 menit. Panel peringkat di-cache 60 dtk.
- Migrasi: simpanan v4 (v:4) otomatis jadi v5 (rak dapat kategori default, field baru diisi), ada pemberitahuan sekali.
- Bila firebase-config.js berisi PASTE_..., offline saat pertama buka, atau SDK gagal dimuat → hanya mode tamu (ada banner).

PERINGKAT OMSET BULANAN
- leaderboard/{YYYY-MM}/entries/{uid} = { name, apotekName, omset, level, frameId, logoId, dev, updatedAt }. Bulan = bulan kalender WIB.
- Klien menulis entri miliknya saat tutup toko / buka panel. Top 50 + peringkat sendiri (count query).
- Hadiah: saat login pertama di bulan baru, klien membaca 3 besar bulan lalu. Juara 1/2/3 = bonus kas 30%/20%/15% dari
  omset bulanannya + 5 💎, diklaim sekali (players/{uid}.claimed["YYYY-MM"]).
- JUJUR: peringkat yang ditulis dari klien BISA dicurangi (pemain bisa mengubah kode/permintaan).
  Batas dasar: omset yang dihitung maks Rp4 jt + Rp500 rb × level per hari game; firestore.rules contoh membatasi bentuk data,
  omset tidak boleh turun, dan hanya boleh menulis bulan berjalan (WIB). Anti-curang sungguhan butuh Cloud Functions
  (paket Blaze) yang menghitung/validasi omset di server dan membagikan hadiah dari server.

MATEMATIKA PERMATA v5 (top-up masih DEMO)
- Paket: 60 💎 Rp15.000 (Rp250/💎) · 330 💎 Rp69.000 (Rp209/💎) · 700 💎 Rp139.000 (Rp199/💎) · 1.500 💎 Rp279.000 (Rp186/💎)
  · Paket Pemula 150 💎 + Rp500.000 modal Rp29.000 (sekali).
- Tukar 💎 → kas: 1 💎 = Rp25.000 (sengaja kurang menarik).
- Bayar LANGSUNG pakai 💎: 1 💎 = Rp37.500 nilai barang (v4: Rp33.000) → +50% dibanding tukar (v4: +32%).
  Contoh rak ke-5 Rp1.100.000: bayar langsung 30 💎 vs tukar dulu 44 💎. 30 💎 ≈ Rp6.300 uang asli (kurs paket 330).
  Lain-lain: rak ke-10 Rp4,1 jt = 110 💎 · SPG Vitamin Rp460rb = 13 💎 · Booth Vitamin Rp3,5 jt = 94 💎 · Tema Ocean Rp11,2 jt = 299 💎.
- Harga 💎 = pembulatan ke atas (harga Rupiah ÷ 37.500).
- KHUSUS 💎 (tidak bisa dibeli kas): Booster ×2 XP & kas 1 jam (25), Auto-Kasir 1 hari (12), Percepat hari ×2 (4),
  Lewati ke tutup toko (6), Asuransi Reputasi maks 3 (8/buah), Slot awal Cabang ke-2 (400), restock INSTAN (harga barang ÷ 37.500),
  SPG Premium (180) & Legendaris (450) tanpa gaji, tema eksklusif Zamrud/Neon/Batik/Sakura (260–340),
  10 bingkai (120–350) & 10 logo (80–180) yang tampil di profil, papan nama toko & papan peringkat.
- Booster ×2 menggandakan KAS dari penjualan, tetapi omset PERINGKAT tetap dihitung normal (pemain 💎 tidak otomatis juara).
- TETAP BISA MENANG TANPA BAYAR: semua rak, kategori, renovasi standar, merchandise, SPG biasa, kendaraan bisa dibeli kas.
  Fitur khusus 💎 hanya kenyamanan/kosmetik/percepatan; 💎 gratis tetap mengalir dari naik level (+5), misi, login 7 hari,
  prestasi, hari sempurna (+3) dan juara bulanan (+5).

KENAIKAN BIAYA v5 (+30–60%, progres tetap jalan)
- Rak: Rp1,1 jt + Rp600 rb per rak berikutnya (total rak 5–10: Rp15,6 jt; v4 Rp10,5 jt → +49%).
- Renovasi ×1,4 (Mint 2,1 jt · Kayu 4,9 jt · Ocean 11,2 jt · Royal 21 jt) · Merchandise ×1,4 (650 rb–4,2 jt)
  · Kendaraan ×1,3 (1,55 / 5,85 / 19,5 jt) · Rekrut SPG ×1,3. Harga stok barang tidak naik.
- Restock tunai kini DIKIRIM supplier ±15 detik game (tiba otomatis; bila hari berakhir, tiba saat buka besok). Bayar 💎 = instan.

FITUR BARU v5
- Keranjang per pelanggan: jumlah barang tampil di atas kepala. Kasir: daftar isi keranjang, tarik/ketuk ke SCANNER, struk berjalan,
  "Terapkan diskon promo" (lupa = pelanggan protes, reputasi -2), "Scan kartu member" (lupa = poin hilang), tukar barang ED
  dengan batch baru, upsell produk impulsif di kasir, lalu Tagih. Auto-Kasir (💎) melayani otomatis & sempurna.
- 11 kategori baru (buka per level): Herbal & Jamu (Lv2), Perawatan Wajah (3), Gigi & Mulut (4), Kesehatan Mata (5),
  Diabetes Care (6), Sport & Fitness (7), Alat Medis Rumah (8), Kebersihan & Sanitasi (9), Susu & Nutrisi Dewasa (10),
  Produk Lansia (11), Mainan Edukasi Anak (12). 50 produk merek fiktif, ikon digambar Canvas. Kategori tiap rak diatur di
  Upgrade → Tambah Rak → "Atur kategori rak" (gratis).
- Profil pemain (Menu → Profil): bingkai/logo, status verifikasi email, tombol kirim ulang verifikasi.
- Akun DEV (dekasaputra1197@gmail.com): +1.000.000 💎 SEKALI bila email cocok DAN sudah terverifikasi (flag devGrant1M di
  dokumen pemain; badge DEV di profil & peringkat). Belum terverifikasi → muncul alasan + tombol kirim ulang. Email
  verifikasi otomatis dikirim saat daftar.

FITUR v4 LAIN
- SPG (slot dibuka Lv 3/6/10/15) + Petugas Kebersihan; biaya rekrut + gaji harian dipotong saat tutup toko; ROI per SPG di laporan.
- Merchandise: standee, gondola ujung, booth vitamin, pojok anak, pojok cek tensi, chiller kasir.
- Ulasan Pelanggan (pin peta, 1–5★, teks dari kejadian nyata, balas dengan template). Rating rata-rata memengaruhi jumlah pengunjung.
- Event mingguan, inspeksi pengawas acak (ED, kebersihan, catatan suhu), kuis farmasi harian, hadiah login 7 hari (pasti, bukan gacha),
  prestasi, teaser Cabang ke-2. Tanpa iklan.

SERVER GRATIS & FAILOVER OTOMATIS
- Utama: Firebase paket Spark (gratis). Kuota harian Firestore: 50.000 baca, 20.000 tulis, 20.000 hapus (reset tiap hari
  waktu Pasifik ≈ 14:00/15:00 WIB).
- Perkiraan pemain harian (asumsi 1 sesi ±30 menit/hari):
    tulis/pemain ≈ 30 autosave (60 dtk) + ±6 papan peringkat (maks 1/5 mnt) + beberapa event ≈ 40 → 20.000 ÷ 40 ≈ 500 pemain/hari
    baca/pemain  ≈ 1 muat progres + ±3 buka peringkat × (50 baris + 1 count) + klaim hadiah ≈ 160 → 50.000 ÷ 160 ≈ 310 pemain/hari
  → Spark kira-kira cukup untuk ±300 pemain aktif/hari (lebih sedikit bila sesi lebih lama / sering buka peringkat).
  Ini perkiraan hitungan, bukan hasil uji beban.
- Bila kuota habis / server sibuk (resource-exhausted, unavailable, timeout): semua tulisan sudah ada di ANTREAN LOKAL
  (localStorage asm_wal_v5), dicoba ulang dengan jeda eksponensial (5 dtk → maks 5 menit). Backend otomatis beralih ke
  SERVER CADANGAN Supabase (bila supabase-config.js diisi) atau ke mode "antrean HP saja" dengan banner
  "server sibuk, progres disimpan di HP & akan disinkron". Saat server utama pulih, antrean dikirim ulang ke Firebase.
  Saat memuat progres, data di antrean yang lebih baru dipakai lebih dulu. Login tetap lewat Firebase Auth (kuota terpisah).
- Menyiapkan Supabase (gratis): buat project di supabase.com → SQL Editor → jalankan supabase.sql → Authentication →
  Third-Party Auth → tambah Firebase (Project ID apotek-sehat-mart) → salin Project URL & anon/publishable key ke
  supabase-config.js. CATATAN: Supabase menyarankan klaim role:'authenticated' di token Firebase (butuh Cloud Functions/
  Admin SDK); tanpa itu token berjalan sebagai peran anon, sehingga kebijakan RLS di supabase.sql mengizinkan "anon,
  authenticated" tetapi selalu mewajibkan token Firebase project kita (iss/aud) dan sub = uid. Uji dulu setelah dibuat.
  Sumber: https://supabase.com/docs/guides/auth/third-party/firebase-auth
- Supabase paket gratis: project di-pause bila tidak aktif ±1 minggu (buka dashboard untuk mengaktifkan lagi).

TOP-UP QRIS / VIRTUAL ACCOUNT (disiapkan, BELUM aktif)
- Rekomendasi: Midtrans (daftar individu cukup KTP untuk QRIS & transfer bank/VA). Alur: Payment.purchase(paket) →
  Cloudflare Worker /create-transaction (cek token Firebase, harga dari server) → pop-up Midtrans Snap (QRIS / VA) →
  webhook Worker (verifikasi signature + cek status ke Midtrans) → tambah players/{uid}.wallet di Firestore →
  game membaca wallet & menambah 💎. Kode: server/worker.js. Panduan: server/SETUP.md.
- Selama payment-config.js kosong, Toko Permata tetap MODE DEMO (tanpa SDK pembayaran di klien).

PENGUJIAN LOKAL (hanya di localhost): ?local=1 = paksa mode tamu, ?mock=1 = backend tiruan di localStorage
  (localStorage asm_mock_fail = 'quota' untuk simulasi kuota habis).


========================================================================
v5.2.0 — CABANG, KANTOR PUSAT (KELOLA OMSET), EVENT & TENDER
- Tombol 🏛️ HQ: peta & cabang (Bandung, Surabaya, Dekat RS, Mall; PREMIUM 💎: Jakarta 520, Bali 420), slot 2 (+1 Paket Pionir, +3 slot 💎 240/360/520), manajer, upgrade, gedung.
- Cabang jalan otomatis tiap hari game (laba = omset x36% - sewa - gaji manajer) dan saat offline (1 hari / 10 menit, maks 6). Bisa "Main di sini" (stok/rak/staf per cabang).
- Kelola omset: investasi fiktif (deposito/obligasi/saham/koin), bisnis sampingan (klinik, lab, jamu, armada, private label, Klinik VIP 💎), marketing, CSR, karyawan, R&D produk inovasi, pinjaman, gedung, gaya hidup, kekayaan bersih & laba-rugi bulanan.
- Event acak berpilihan (flu, BPOM, pesaing, supplier, viral, libur, pajak, pasar saham), tender RS/perusahaan, tujuan mingguan. Hadiah = kas/XP/reputasi (TIDAK ada 💎 gratis).
- Detail lengkap: design_doc.md bagian 16. File baru: data52.js.

v5.1.0 — APOTEKER PENDAMPING, TANPA 💎 GRATIS, 💎 JAUH LEBIH BERNILAI
- Top-up: sebelum payment-config.js diisi → "Segera hadir" (tombol nonaktif, TIDAK memberi permata; mode demo dihapus).
- 💎 gratis berulang (naik level +2, misi +1, hari sempurna +1, login) maks 6/hari. Awal akun baru 5 💎.
- Bayar langsung 1 💎 = Rp37.500 · tukar ke kas 1 💎 = Rp12.500 (3×). Harga kas item progres ×1,15. Bonus +8 XP per 💎, restock 💎 +20% stok.
- Apoteker Pendamping (👥 Tim): Magang (omset), Senior 150 💎, Ahli 380 💎 (melayani resep/keluhan), Lv1–5, sewa 1 hari 12 💎, seragam 💎.
- 👑 Prime Pass 7 hari 90 💎 / 30 hari 280 💎 · Koleksi Premium (rak 180 💎) · Diskon Supplier 18 💎.
- Detail lengkap: design_doc.md bagian 15.

v5.3.0 — CABANG UNIK, ONLINE, IPO, MULTI-KASIR, TEMAN & CHAT
- Tiap lokasi punya tampilan, lingkungan luar (lalu-lalang, kendaraan), palet, kru & pelanggan lokal sendiri; upacara pembukaan + tur.
- Nama cabang "<nama apotek> <lokasi>" (bisa diganti). Pindah cabang kapan saja (bug lama diperbaiki), pemilih cabang dengan cari & gulir.
- Omset per toko di HUD (toko ini hari/bulan, lalu Σ semua). Cabang tanpa batas (harga kas naik), premium tetap 💎.
- Rak maks 12, 191 produk, kulkas & jamu, rak impuls. Interior khusus 💎 + album. "Perbaiki langsung" inspeksi/event (kas atau 💎).
- 🏎️ Toko Aset Mewah (kas + 💎 sekaligus), garasi, parkir di depan toko pusat. Foto: assets/luxury/CREDITS.txt.
- 🛒 Pesanan Online: kemas & kirim pakai armada toko; rating per platform; obat keras/resep tidak dijual online.
- 📈 IPO & saham fiktif (HQ → IPO & Saham). 🛒 Multi-kasir s/d 4 per toko (butuh petugas).
- 👫 Teman lewat kode pemain, chat 1:1, 👁️ Intip apotek (profil publik), 🎁 kirim hadiah.
- PENTING: firestore.rules v5.3 harus dipublikasikan di Firebase Console agar fitur online (hadiah, teman, chat, intip) jalan.

v5.4.0 — SERU-SERUAN: MEME COIN LAB (SIMULASI FIKSI), MASKOT, CUACA, RACIK OBAT, SELEBRITI, RIVAL
- Tombol 🎪 Seru (hub 7 kartu). Semua FIKSI & lokal; imbalan hanya kas/XP, TIDAK pernah 💎 gratis.
- 🪙 Meme Coin Lab: buat koin fiktif (nama, ticker, logo, deskripsi) lalu luncurkan di "PumpPasar" (20 💎 + opsi booster). Kurva harga AMM, trader NPC,
  lulus ke "PasarSwap" di market cap Rp600 jt, bisa pumping/bleed/RUGPULL. Posting feed (meme/edukasi/giveaway/influencer), sinergi tema kesehatan & reputasi apotek.
  Jual saham dev jadi kas, portofolio, grafik, holder, arus transaksi, beli koin NPC. Batas 3 peluncuran/hari (WIB), maks 4 koin aktif.
  Disclaimer: "Simulasi fiksi, bukan aset kripto nyata." Tidak ada blockchain/dompet/uang sungguhan. Nama aset nyata diblokir.
- 🐦 Maskot Punai (Lv 1–10, kostum, makan, elus, bonus kecil), 🌦️ Cuaca & Musim (prakiraan 5 hari, efek pengunjung/keluhan/online),
  🧪 Racik Obat (mini-game waktu), 🌿 Ramuan Langka (6 bab quest), 📸 VIP misterius & album selebriti (12 kartu), 🥊 Rival Mingguan (3 bos).
- Cabang pasif kini dapat pendapatan online kecil (+4% omset per platform terbuka) — tampil di laporan harian.
- firestore.rules TIDAK diubah di v5.4 (tidak ada yang perlu dipublikasikan). Koin teman tidak ada (butuh rules baru) → Meme Coin Lab lokal.
- Detail lengkap: design_doc.md bagian 18. File baru: data55.js.

APOTEK SEHAT MART — Simulator Apotek (MVP web)
Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.

Cara main lokal: buka index.html di browser (Chrome/Edge/Firefox). Tidak perlu internet / build.
Main di HP: upload folder ini ke hosting statis gratis (GitHub Pages, Netlify Drop, Cloudflare Pages, atau itch.io sebagai "HTML game"), buka link di HP, putar landscape.

File:
- index.html, style.css  : tampilan & skala layar (1280x720, landscape)
- data.js                : produk, kategori, resep, kasus swamedikasi, tema, kendaraan, paket permata
- game.js                : logika game
- people.js              : karakter manusia (digambar Canvas)
- art.js                 : ilustrasi produk 2.5D (Canvas)
- manifest.json, sw.js   : PWA (Tambahkan ke Layar Utama, fullscreen landscape, offline)
- icons/                 : ikon aplikasi 192/512/180 px
- version.json           : versi build
- payment.js             : SATU-SATUNYA hook pembayaran (sekarang MODE DEMO, tanpa SDK). Nanti diisi Midtrans/Xendit lewat backend.
Progres disimpan di localStorage browser.
Layar penuh: tombol ⛶ di HUD (Android/PC). iPhone: Safari > Bagikan > Tambahkan ke Layar Utama.

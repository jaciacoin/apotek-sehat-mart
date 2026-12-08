APOTEK SEHAT MART — Simulator Apotek (MVP web)
Game ini hiburan/edukasi, bukan acuan medis. Semua merek fiktif.

Cara main lokal: buka index.html di browser (Chrome/Edge/Firefox). Tidak perlu internet / build.
Main di HP: upload folder ini ke hosting statis gratis (GitHub Pages, Netlify Drop, Cloudflare Pages, atau itch.io sebagai "HTML game"), buka link di HP, putar landscape.

File:
- index.html, style.css  : tampilan & skala layar (1280x720, landscape)
- data.js                : produk, kategori, resep, kasus swamedikasi, tema, kendaraan, paket permata
- game.js                : logika game
- people.js              : karakter manusia (digambar Canvas)
- version.json           : versi build
- payment.js             : SATU-SATUNYA hook pembayaran (sekarang MODE DEMO, tanpa SDK). Nanti diisi Midtrans/Xendit lewat backend.
Progres disimpan di localStorage browser.

// Data v5.1: permata LEBIH BERNILAI dari kas, Apoteker Pendamping (kasir otomatis), Prime Pass, Koleksi Premium eksklusif 💎.
// Game ini hiburan/edukasi, bukan acuan medis. Semua merek & nama FIKTIF. Harga Rupiah perkiraan untuk game.
(() => {
const D = window.GAME_DATA;

// ---------- MATEMATIKA PERMATA v5.1 ----------
// Bayar LANGSUNG pakai 💎 : 1 💎 = Rp37.500 nilai barang   (tetap)
// Tukar 💎 → kas         : 1 💎 = Rp12.500  (v5.0: Rp25.000)  → bayar langsung = 3× lebih bernilai (+200%)
// Harga kas semua item progres naik ×1,15 (harga 💎 tidak naik) → progres kas lebih lambat, tetap mungkin.
// Bonus bayar 💎: +8 XP per 💎, restock instan +20% stok, Prime Pass −10% harga 💎.
D.diamond = { exchangeValue: 12500, directValue: 37500, bonusXpPerDia: 8, stockBonus: 0.2, primeDiscount: 0.1 };
D.cashSurcharge = 1.15;

// ---------- TIDAK ADA PERMATA GRATIS BERLEBIHAN ----------
// Sumber berulang (naik level, misi, hari sempurna, login) dibatasi total 6 💎 per hari (WIB). Prestasi (sekali) & juara bulanan tetap.
D.freeDiaDailyCap = 6;
D.loginRewards = [{ cash: 100000 }, { diamonds: 1 }, { cash: 200000 }, { diamonds: 1 }, { cash: 300000 }, { diamonds: 2 }, { cash: 500000, diamonds: 3 }];
D.achievements.forEach(a => { a.dia = Math.max(1, Math.round(a.dia * 0.6)); });
D.startDiamonds = 5;

// ---------- APOTEKER PENDAMPING ----------
// Satu pendamping aktif sekaligus. Kecepatan kasir = base − step×(Lv−1) detik per pelanggan (≈ 2,5 barang).
// Tier 1 dibayar dari omset (lambat, terbatas). Tier 2 & 3 HANYA 💎 (lebih cepat, lebih pintar, tanpa gaji).
D.companions = [
  { id: 'magang', tier: 1, name: 'Asisten Apoteker Magang', person: 'Dina', uniform: '#26a69a', trim: '#b2dfdb', hire: 1800000, minLevel: 4, salary: 120000, maxLv: 5,
    base: 9.0, step: 0.9, member: 0.55, memberStep: 0.05, upsell: 0, upStep: 0, edCheck: false, counter: false,
    up: [{ cash: 450000 }, { cash: 850000 }, { cash: 1400000 }, { cash: 2200000 }],
    desc: 'Mahasiswa farmasi magang. Memindai & menagih sendiri, promo selalu benar. Lambat, kadang lupa kartu member, tidak menawarkan upsell, dan tidak mengecek barang kedaluwarsa. Digaji harian dari kas.' },
  { id: 'senior', tier: 2, name: 'Apoteker Pendamping Senior', person: 'Apt. Rini', uniform: '#1565c0', trim: '#90caf9', dia: 150, salary: 0, maxLv: 5,
    base: 4.2, step: 0.35, member: 1, memberStep: 0, upsell: 0.28, upStep: 0.03, edCheck: true, counter: false,
    up: [{ dia: 20 }, { dia: 35 }, { dia: 55 }, { dia: 80 }],
    desc: 'Kasir ±2× lebih cepat dari Magang. Promo & kartu member selalu benar, menawarkan upsell otomatis, menukar barang kedaluwarsa dengan stok baru. Tanpa gaji.' },
  { id: 'ahli', tier: 3, name: 'Apoteker Ahli Konsultan', person: 'Apt. Arga', uniform: '#c9a227', trim: '#fff59d', dia: 380, salary: 0, maxLv: 5,
    base: 2.4, step: 0.2, member: 1, memberStep: 0, upsell: 0.40, upStep: 0.03, edCheck: true, counter: true, acc: 0.78, accStep: 0.04, cBase: 7, cStep: 0.7,
    up: [{ dia: 35 }, { dia: 60 }, { dia: 95 }, { dia: 140 }],
    desc: 'Tercepat. Selain kasir, ia melayani RESEP & KELUHAN di meja apoteker sendiri (kasus berbahaya dirujuk, kasus ragu diserahkan ke kamu tanpa penalti). Upsell terbaik. Tanpa gaji.' }
];
D.compRental = { id: 'autokasir', days: 1 }; // Auto-Kasir 12💎 lama = SEWA Apoteker Senior Lv1 1 hari
D.compSkins = [
  { id: 'emas', name: 'Jas Emas', dia: 70, uniform: '#b8860b', trim: '#ffd54f' },
  { id: 'neon', name: 'Jas Neon', dia: 90, uniform: '#6a1b9a', trim: '#00e5ff' },
  { id: 'batik', name: 'Jas Batik', dia: 80, uniform: '#6d3b12', trim: '#ffca28' }
];
// Auto-Kasir lama → Sewa Senior
const ak = D.premium.find(x => x.id === 'autokasir');
if (ak) Object.assign(ak, { icon: '🧑‍⚕️', name: 'Sewa Apoteker Senior (1 hari)', dia: 12, desc: 'Apoteker Senior Lv1 menangani kasir seharian ini (promo & member benar, upsell otomatis). Beli Senior permanen di menu 👥 Tim.' });

// ---------- PRIME PASS (VIP, hanya 💎) ----------
D.vip = {
  name: 'Apotek Prime Pass', plans: [{ id: 'w', label: '7 hari', days: 7, dia: 90 }, { id: 'm', label: '30 hari', days: 30, dia: 280 }],
  dailyCash: 1000000, sales: 0.12, traffic: 0.08, patience: 0.10, wages: 0.2, comp: 0.10, sultan: 0.07, sultanMult: 1.35,
  perks: ['💰 Bonus harian Rp1.000.000 (klaim 1×/hari)', '📈 Kas penjualan +12% (omset peringkat tetap normal)', '🚶 Pengunjung +8%, antre lebih sabar +10%', '👑 Pelanggan Sultan eksklusif (belanja ±1,35×, banyak barang)', '💎 Harga semua item 💎 −10%', '👥 Gaji SPG & staf −20% · Apoteker pendamping +10% lebih cepat']
};

// ---------- KATEGORI & PRODUK PREMIUM (rak dibuka dengan 💎) ----------
D.premiumShelf = { dia: 180 };
D.categories.push({ id: 'premium', name: 'Koleksi Premium 💎', emoji: '💎', color: '#6a1b9a', box: ['#ce93d8', '#ffd54f', '#ffffff', '#b39ddb'], exclusive: true });
const PP = (id, name, gen, unit, sell, buy, shape, color) => ({ id, cat: 'premium', name, gen, unit, emoji: '📦', sell, buy });
[
  [PP('premkolagen', 'KolaGold Marine Collagen', 'Suplemen kolagen', 'kotak 30 sachet', 389000, 260000), 'box', '#ffd54f'],
  [PP('premomega', 'OmegaPure Ultra 1000', 'Minyak ikan murni', 'botol 60 softgel', 249000, 165000), 'bottle', '#ff8f00'],
  [PP('premginseng', 'Ginseng Merah Reserva', 'Ekstrak ginseng', 'kotak 20 ampul', 459000, 310000), 'box', '#c62828'],
  [PP('prembiotik', 'ProBio Platinum 50M', 'Probiotik premium', 'kotak 14 sachet', 299000, 200000), 'sachet', '#7e57c2'],
  [PP('premserum', 'Serum Vitamin C Klinik', 'Serum wajah', 'botol 30 ml', 329000, 215000), 'bottle', '#ffb74d'],
  [PP('premoksi', 'OksiCek Pro', 'Oksimeter jari', 'pcs', 499000, 330000), 'device', '#546e7a'],
  [PP('premtensi', 'TensiPro Digital Lengan', 'Tensimeter digital', 'pcs', 799000, 540000), 'device', '#26a69a'],
  [PP('premhampers', 'Hampers Sehat Eksklusif', 'Paket hadiah', 'kotak', 650000, 430000), 'box', '#ad1457']
].forEach(([p, shape, color]) => { D.looks[p.id] = [shape, color]; D.products.push(p); });

// premium: fitur khusus tambahan (💎)
D.premium.push(
  { id: 'premshelf', icon: '💎', name: 'Rak Koleksi Premium', dia: D.premiumShelf.dia, desc: 'Membuka kategori EKSKLUSIF "Koleksi Premium" (8 produk laba tinggi, Rp249rb–799rb) yang bisa dipasang di rak mana pun (Upgrade → Atur Rak). Sekali beli, permanen.' },
  { id: 'supplier', icon: '🏷️', name: 'Diskon Supplier 20% (1 hari)', dia: 18, desc: 'Semua pembelian stok tunai hari ini 20% lebih murah.' }
);

// ---------- ULASAN ----------
D.reviewText.comp_ok = ['Kasirnya apoteker ramah & cepat banget, antre nggak lama 👍', 'Dilayani apoteker langsung di kasir, praktis!'];
D.achievements.push({ id: 'comp1', icon: '🧑‍⚕️', name: 'Punya Pendamping', desc: 'Pekerjakan apoteker pendamping', test: s => Object.values((s.comp && s.comp.own) || {}).some(v => v > 0), dia: 1 });
})();

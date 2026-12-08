// Data v5.2: ekspansi cabang, Kantor Pusat (kelola omset), investasi, bisnis sampingan, R&D, event & tender.
// Game ini hiburan/edukasi, bukan acuan medis & bukan saran keuangan. Semua nama, merek, saham & lokasi bisnis FIKTIF.
(() => {
const D = window.GAME_DATA;

// ---------- LOKASI CABANG ----------
// rent = sewa/hari · foot = pejalan kaki/hari (dasar) · basket = belanja rata-rata/pelanggan · mix.rx/sw = tambahan porsi resep/keluhan
// cost (kas) naik ×(1+0,6×jumlah cabang kas yang sudah dibuka) · dia = lokasi PREMIUM hanya 💎
D.locations = [
  { id: 'pusat', short: 'Pusat', name: 'Apotek Pusat', city: 'Kotamu', icon: '🏪', rent: 120000, foot: 55, basket: 70000, demand: [], mix: { rx: 0, sw: 0 }, x: 330, y: 92, desc: 'Apotek utama kamu.' },
  { id: 'bdg', short: 'Bandung', name: 'Bandung — Distrik Kampus', city: 'Bandung', icon: '🎓', rent: 350000, foot: 46, basket: 58000, demand: ['vitamin', 'minuman', 'perawatan', 'skincare'], mix: { rx: -0.02, sw: 0.05 }, cost: 28000000, minLevel: 10, x: 238, y: 118, desc: 'Mahasiswa: vitamin, minuman & skincare. Sewa murah, belanja kecil.' },
  { id: 'sby', short: 'Surabaya', name: 'Surabaya — Pasar & Pemukiman', city: 'Surabaya', icon: '🏘️', rent: 420000, foot: 60, basket: 52000, demand: ['obat', 'bayi', 'lansia', 'herbal'], mix: { rx: 0.04, sw: 0 }, cost: 36000000, minLevel: 11, x: 470, y: 112, desc: 'Keluarga & lansia: obat, bayi, jamu. Ramai tapi belanja kecil.' },
  { id: 'rs', short: 'Dekat RS', name: 'Dekat Rumah Sakit', city: 'Pusat kota', icon: '🏥', rent: 520000, foot: 44, basket: 100000, demand: ['obat', 'diabetes', 'alkes', 'alkesrumah'], mix: { rx: 0.16, sw: 0 }, cost: 48000000, minLevel: 12, x: 380, y: 60, desc: 'Banyak resep & alat kesehatan. Belanja besar, pelanggan sabar.' },
  { id: 'mall', short: 'Mall', name: 'Mall Kota', city: 'Pusat kota', icon: '🛍️', rent: 1100000, foot: 95, basket: 78000, demand: ['perawatan', 'skincare', 'minuman', 'makanan', 'mainan'], mix: { rx: -0.05, sw: -0.03 }, cost: 70000000, minLevel: 14, x: 290, y: 56, desc: 'Pejalan kaki terbanyak, sewa termahal. Kecantikan & jajan sehat.' },
  { id: 'jkt', short: 'Jakarta', name: 'Jakarta — Pusat Bisnis', city: 'Jakarta', icon: '🏙️', rent: 900000, foot: 62, basket: 100000, demand: ['premium', 'vitamin', 'skincare', 'nutrisi'], mix: { rx: 0.06, sw: 0 }, dia: 520, minLevel: 16, premium: true, x: 190, y: 82, desc: 'PREMIUM 💎: eksekutif berkantong tebal, belanja terbesar, produk Koleksi Premium laris.' },
  { id: 'bali', short: 'Bali', name: 'Bali — Kawasan Wisata', city: 'Bali', icon: '🏝️', rent: 800000, foot: 55, basket: 105000, demand: ['perawatan', 'skincare', 'minuman', 'herbal'], mix: { rx: -0.03, sw: 0.08 }, dia: 420, minLevel: 16, premium: true, season: { months: [6, 7, 8, 12], mult: 1.35 }, x: 580, y: 126, desc: 'PREMIUM 💎: turis, sunscreen & jamu. Musim liburan (Jun–Agu, Des) ×1,35.' }
];
D.branchRules = { unlockLevel: 10, passLevelDiscount: 4, baseSlots: 2, slotDia: [240, 360, 520], costStep: 0.6, buyoutMonths: 220 /* harga gedung = sewa×220 */, marginAuto: 0.36, sellBuilding: 0.9 };
D.managers = [
  { id: 'junior', name: 'Apoteker Manajer Junior', skill: 0.85, salary: 150000, hire: 1500000, desc: 'Cukup andal. Gaji Rp150rb/hari.' },
  { id: 'senior', name: 'Apoteker Manajer Senior', skill: 1.0, salary: 260000, hire: 3600000, desc: 'Berpengalaman. Gaji Rp260rb/hari.' },
  { id: 'elite', name: 'Apoteker Manajer Elite', skill: 1.25, salary: 0, dia: 220, desc: 'EKSKLUSIF 💎: tanpa gaji, +25% performa.' }
];
D.mgrNames = ['Apt. Bayu', 'Apt. Citra', 'Apt. Dimas', 'Apt. Eka', 'Apt. Fajar', 'Apt. Gita', 'Apt. Hendra', 'Apt. Indah', 'Apt. Joko', 'Apt. Kirana', 'Apt. Lukman', 'Apt. Maya'];
// 3 jalur upgrade per cabang (Lv 0–5): biaya = base × (1 + 0,9×Lv)
D.brUpgrades = [
  { id: 'fas', name: 'Fasilitas & Dekorasi', icon: '🏗️', base: 4000000, desc: 'Pengunjung +8% per level (juga saat kamu main di sana).' },
  { id: 'stok', name: 'Stok & Katalog', icon: '📦', base: 3500000, desc: 'Belanja per pelanggan +8% per level; biaya restock −4% per level saat kamu main.' },
  { id: 'tim', name: 'Tim & Pelayanan', icon: '🤝', base: 3000000, desc: 'Efisiensi +5% per level; pelanggan +5% lebih sabar per level.' }
];
D.brMaxLv = 5;

// ---------- INVESTASI (fiktif, bukan saran keuangan) ----------
D.invest = [
  { id: 'depo', name: 'Deposito Bank Sehat', icon: '🏦', risk: 'Rendah', riskN: 1, mu: 0.0012, sd: 0.0002, start: 1000, desc: 'Nyaris tanpa fluktuasi, imbal hasil kecil.' },
  { id: 'obl', name: 'Obligasi Farmasi Nusantara', icon: '📜', risk: 'Rendah–Sedang', riskN: 2, mu: 0.0018, sd: 0.006, start: 1000, desc: 'Stabil, naik-turun tipis.' },
  { id: 'mdkj', name: 'Saham PT Medika Jaya (MDKJ)', icon: '📈', risk: 'Sedang', riskN: 3, mu: 0.0024, sd: 0.025, start: 1200, desc: 'Saham distributor obat. Fluktuasi harian ±2,5%.' },
  { id: 'hbls', name: 'Saham PT Herba Lestari (HBLS)', icon: '🌿', risk: 'Tinggi', riskN: 4, mu: 0.0032, sd: 0.045, start: 640, desc: 'Saham jamu. Bisa melonjak atau anjlok ±4,5%/hari.' },
  { id: 'aptk', name: 'Koin Apoteka (APTK)', icon: '🪙', risk: 'Sangat tinggi', riskN: 5, mu: 0.0, sd: 0.10, start: 85, desc: 'Aset spekulatif fiktif. Bisa habis 50% dalam sepekan.' }
];
D.investRules = { fee: 0.01, capBase: 10000000, capPerLevel: 3000000, depoCap: 120000000 };

// ---------- BISNIS SAMPINGAN ----------
// Pendapatan harian = inc × mult[Lv−1] × acak(0,75–1,25) (klinik/lab ikut reputasi) − upkeep. Risiko insiden/hari → rugi 4× upkeep.
D.biz = [
  { id: 'klinik', name: 'Klinik Pratama', icon: '🩺', cost: 42000000, upkeep: 140000, inc: 520000, risk: 0.05, minLevel: 10, rep: true, desc: 'Konsultasi & pemeriksaan umum. Makin tinggi reputasi, makin ramai.' },
  { id: 'lab', name: 'Laboratorium Klinik', icon: '🧪', cost: 58000000, upkeep: 190000, inc: 700000, risk: 0.06, minLevel: 12, rep: true, desc: 'Cek darah & gula. Juga mempercepat riset R&D 35%.' },
  { id: 'jamu', name: 'Pabrik Jamu Tradisional', icon: '🌿', cost: 30000000, upkeep: 90000, inc: 340000, risk: 0.04, minLevel: 8, desc: 'Produksi jamu kemasan, dijual ke toko-toko.' },
  { id: 'armada', name: 'Armada Antar (Rute Kota)', icon: '🚚', cost: 26000000, upkeep: 110000, inc: 420000, risk: 0.07, minLevel: 9, desc: 'Rute antar obat ke komplek & klinik. Risiko macet/kecelakaan.' },
  { id: 'label', name: 'Lini Produk Sendiri (Private Label)', icon: '🏷️', cost: 20000000, upkeep: 45000, inc: 0, risk: 0, minLevel: 7, sales: 0.03, desc: 'Merek sendiri: kas semua penjualan toko +3% per level (omset peringkat tetap normal).' },
  { id: 'vip', name: 'Klinik Wellness & Estetika VIP', icon: '💎', dia: 260, upkeep: 0, inc: 1200000, risk: 0, minLevel: 10, exclusive: true, desc: 'EKSKLUSIF 💎: pendapatan tertinggi, tanpa biaya operasional.' }
];
D.bizMult = [1, 1.7, 2.5]; D.bizUpMult = 0.8; D.bizSellBack = 0.7;

// ---------- MARKETING, CSR, KARYAWAN ----------
D.marketing = [
  { id: 'brosur', name: 'Brosur & Spanduk', icon: '📰', cost: 1200000, days: 3, traffic: 0.05, desc: 'Pengunjung +5% selama 3 hari.' },
  { id: 'medsos', name: 'Iklan Media Sosial', icon: '📱', cost: 3500000, days: 5, traffic: 0.10, desc: 'Pengunjung +10% selama 5 hari.' },
  { id: 'event', name: 'Sponsori Fun Run Sehat', icon: '🏃', cost: 7000000, days: 4, traffic: 0.12, rep: 3, desc: 'Pengunjung +12% selama 4 hari dan reputasi +3.' },
  { id: 'influ', name: 'Endorse Influencer Kesehatan', icon: '🌟', cost: 14000000, days: 7, traffic: 0.18, risk: 0.15, desc: 'Pengunjung +18% selama 7 hari. Risiko 15% kontroversi (reputasi −5).' }
];
D.marketingCap = 0.30;
D.csr = [
  { id: 'cekgula', name: 'Cek Gula & Tensi Gratis', icon: '🩸', cost: 2500000, rep: 3, xp: 60, cd: 3 },
  { id: 'sekolah', name: 'Edukasi Cuci Tangan di Sekolah', icon: '🧼', cost: 3500000, rep: 4, xp: 80, cd: 3 },
  { id: 'posyandu', name: 'Donasi Obat untuk Posyandu', icon: '👶', cost: 6000000, rep: 7, xp: 120, cd: 5 },
  { id: 'baksos', name: 'Bakti Sosial Pengobatan Gratis', icon: '🤲', cost: 12000000, rep: 12, xp: 220, cd: 7 }
];
D.staffProg = [
  { id: 'bonus', name: 'Bonus Karyawan', icon: '💵', cost: 2500000, morale: 25, desc: 'Moral +25.' },
  { id: 'gathering', name: 'Gathering & Makan Bersama Tim', icon: '🍲', cost: 4000000, morale: 35, desc: 'Moral +35.' },
  { id: 'training', name: 'Pelatihan Pelayanan Prima', icon: '🎓', cost: 6000000, morale: 10, train: 1, desc: 'Moral +10 dan penjualan kas +2% permanen (maks 5×).' }
];

// ---------- R&D (membuka produk eksklusif kategori "Inovasi") ----------
D.categories.push({ id: 'inovasi', name: 'Produk Inovasi (R&D)', emoji: '🔬', color: '#00695c', box: ['#80cbc4', '#ffffff', '#b2dfdb', '#ffd54f'], exclusive: 'rnd' });
D.rnd = [
  { id: 'antisep', name: 'Formula Antiseptik Herbal', cost: 9000000, days: 3, products: ['rdsirih'], lab: false },
  { id: 'imun', name: 'Suplemen Imun Nusantara', cost: 14000000, days: 4, products: ['rdimun', 'rdimunkids'], lab: false },
  { id: 'skin', name: 'Lini Skincare Lokal', cost: 20000000, days: 5, products: ['rdserum', 'rdsunscr'], lab: false },
  { id: 'gluko', name: 'Alat Cek Mandiri Pro', cost: 28000000, days: 6, products: ['rdgluko'], lab: true },
  { id: 'fito', name: 'Obat Herbal Terstandar', cost: 34000000, days: 7, products: ['rdfito', 'rdfitoplus'], lab: true },
  { id: 'brand', name: 'Hampers Kesehatan Brand Sendiri', cost: 45000000, days: 8, products: ['rdhampers'], lab: true }
];
D.rndFast = { dia: 8 /* per hari tersisa */, labCut: 0.35 };
D.rndProducts = [
  { id: 'rdsirih', cat: 'inovasi', name: 'SirihPlus Antiseptik', gen: 'Antiseptik herbal', unit: 'botol 100 ml', emoji: '📦', sell: 48000, buy: 27000, look: ['bottle', '#43a047'], rnd: 'antisep' },
  { id: 'rdimun', cat: 'inovasi', name: 'ImunNusa Plus', gen: 'Suplemen imun', unit: 'botol 30 kapsul', emoji: '📦', sell: 98000, buy: 56000, look: ['bottle', '#ef6c00'], rnd: 'imun' },
  { id: 'rdimunkids', cat: 'inovasi', name: 'ImunNusa Kids Gummy', gen: 'Suplemen imun anak', unit: 'botol 40 gummy', emoji: '📦', sell: 89000, buy: 51000, look: ['jar', '#ff7043'], rnd: 'imun' },
  { id: 'rdserum', cat: 'inovasi', name: 'Lokal Glow Serum', gen: 'Serum wajah', unit: 'botol 30 ml', emoji: '📦', sell: 135000, buy: 74000, look: ['bottle', '#ec407a'], rnd: 'skin' },
  { id: 'rdsunscr', cat: 'inovasi', name: 'Lokal Glow Sunscreen SPF50', gen: 'Tabir surya', unit: 'tube 50 ml', emoji: '📦', sell: 99000, buy: 55000, look: ['tube', '#ffca28'], rnd: 'skin' },
  { id: 'rdgluko', cat: 'inovasi', name: 'CekMandiri Glukometer Pro', gen: 'Alat cek gula darah', unit: 'set', emoji: '📦', sell: 420000, buy: 245000, look: ['device', '#00897b'], rnd: 'gluko' },
  { id: 'rdfito', cat: 'inovasi', name: 'FitoStandar Lambung', gen: 'Herbal terstandar', unit: 'kotak 30 kapsul', emoji: '📦', sell: 160000, buy: 86000, look: ['box', '#6d4c41'], rnd: 'fito' },
  { id: 'rdfitoplus', cat: 'inovasi', name: 'FitoStandar Sendi', gen: 'Herbal terstandar', unit: 'kotak 30 kapsul', emoji: '📦', sell: 175000, buy: 94000, look: ['box', '#8d6e63'], rnd: 'fito' },
  { id: 'rdhampers', cat: 'inovasi', name: 'Hampers Sehat Brand Kita', gen: 'Paket hadiah brand sendiri', unit: 'kotak', emoji: '📦', sell: 520000, buy: 285000, look: ['box', '#00695c'], rnd: 'brand' }
];

// ---------- PINJAMAN ----------
D.loans = [
  { id: 'kur', name: 'KUR Bank Sehat', icon: '🏦', rate: 0.0009, max: 40000000, minLevel: 8, desc: 'Bunga 0,09%/hari (±2,7%/bulan game). Murah, plafon kecil.' },
  { id: 'koperasi', name: 'Koperasi Pelaku Usaha', icon: '🤝', rate: 0.0018, max: 90000000, minLevel: 12, desc: 'Bunga 0,18%/hari (±5,4%/bulan). Plafon besar.' },
  { id: 'kilat', name: 'Pinjaman Kilat "KilatCair"', icon: '⚡', rate: 0.0050, max: 30000000, minLevel: 5, desc: 'Bunga 0,5%/hari (±15%/bulan!). Tanpa syarat, sangat mahal.' }
];
D.loanRules = { negDaysLimit: 3, penaltyRep: 6, primeDiscount: 0.25 };

// ---------- ASET & GAYA HIDUP ----------
D.assetRules = { appreciation: 0.0004 };
D.lifestyle = [
  { id: 'jam', name: 'Jam Tangan Klasik', icon: '⌚', price: 15000000, pres: 5 },
  { id: 'motor', name: 'Motor Gede Koleksi', icon: '🏍️', price: 45000000, pres: 12 },
  { id: 'lukisan', name: 'Lukisan Maestro Nusantara', icon: '🖼️', price: 120000000, pres: 30 },
  { id: 'mobil', name: 'Mobil Keluarga Mewah', icon: '🚗', price: 250000000, pres: 55 },
  { id: 'rumah', name: 'Rumah Pribadi Berkolam', icon: '🏡', price: 400000000, pres: 90 },
  { id: 'yacht', name: 'Kapal Pesiar Mini', icon: '🛥️', dia: 800, price: 0, pres: 260 },
  { id: 'jet', name: 'Jet Pribadi', icon: '🛩️', dia: 1400, price: 0, pres: 520 }
];
D.lifeValue = 0.6; // nilai jual / net worth: barang gaya hidup menyusut 40%
D.prestigeTitles = [[0, 'Pemilik Apotek'], [20, 'Pengusaha Lokal'], [60, 'Juragan Farmasi'], [150, 'Konglomerat Sehat'], [400, 'Taipan Nusantara']];

// ---------- EVENT & TENDER ----------
D.tenderClients = ['RS Harapan Sehat', 'Puskesmas Kecamatan Melati', 'PT Nusantara Logistik (klinik karyawan)', 'Hotel Bintang 4', 'Universitas Kota (poliklinik)', 'Panti Wreda Kasih Ibu'];
D.tenderRules = { markup: 1.4, repWin: 3, repFail: 3, daysLimit: 5, maxActive: 2 };
D.weeklyPool = [
  { key: 'omset', text: n => `Raih omset toko ${rpMoney(n)}`, n: lvl => Math.round((14e6 + lvl * 2.5e6) / 1e6) * 1e6, reward: n => ({ cash: Math.round(n * 0.08 / 1e5) * 1e5, xp: 200 }) },
  { key: 'served', text: n => `Layani ${n} pelanggan`, n: lvl => 50 + lvl * 3, reward: n => ({ cash: n * 20000, xp: 150 }) },
  { key: 'rxOk', text: n => `Resep tepat ${n}×`, n: () => 8, reward: () => ({ cash: 1500000, xp: 200 }) },
  { key: 'upRel', text: n => `Upsell relevan diterima ${n}×`, n: () => 8, reward: () => ({ cash: 1200000, xp: 150 }) },
  { key: 'tender', text: n => `Selesaikan ${n} tender`, n: () => 1, reward: () => ({ cash: 4000000, xp: 300 }) },
  { key: 'csr', text: n => `Jalankan ${n} program CSR`, n: () => 1, reward: () => ({ cash: 2000000, xp: 150, rep: 2 }) },
  { key: 'branchDay', text: n => `Hari cabang untung ${n}×`, n: () => 3, reward: () => ({ cash: 3000000, xp: 200 }), needBranch: true }
];
function rpMoney(n) { return 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

// Slot awal Cabang 400💎 (v5) → terintegrasi: buka cabang mulai Lv 6 (bukan Lv 10) + 1 slot tambahan gratis
const br = D.premium.find(x => x.id === 'branch');
if (br) Object.assign(br, { icon: '🏬', name: 'Paket Pionir Cabang', desc: 'Buka cabang mulai Level 6 (normal Lv 10), +1 slot cabang gratis, syarat level semua lokasi −4. Permanen. (Slot yang sudah dipesan v5.0 otomatis berlaku.)' });
D.vip.perks.push('🏬 Pendapatan pasif cabang +10% · bunga pinjaman −25%');
D.vip.branchBonus = 0.10;
D.reviewText.viral_pos = ['Videonya viral! Apotek ini ramah banget 😍'];
})();

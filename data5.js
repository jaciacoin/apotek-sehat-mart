// Data tambahan v5: kategori baru, ekonomi permata premium, bingkai & logo eksklusif, fitur khusus 💎.
// Game ini hiburan/edukasi, bukan acuan medis. Semua merek & nama FIKTIF. Harga Rupiah perkiraan untuk game.
(() => {
const D = window.GAME_DATA;

// ---------- MATEMATIKA PERMATA v5 (lihat README) ----------
// Harga top-up: Rp15.000 / 60 💎 = Rp250 per 💎 (paket kecil) … Rp279.000 / 1.500 💎 = Rp186 per 💎 (paket besar).
// Tukar 💎 → kas      : 1 💎 = Rp25.000  (sengaja "rugi")
// Bayar LANGSUNG pakai 💎: 1 💎 = Rp37.500 nilai barang  → +50% dibanding tukar.
// Ditambah fitur yang HANYA bisa dibeli dengan 💎 (D.premium, D.frames, D.logos, tema eksklusif, SPG premium).
D.diamond = { exchangeValue: 25000, directValue: 37500 };

// ---------- KENAIKAN BIAYA UPGRADE v5 (+30–60%) ----------
// Rak: Rp1,1 jt + Rp600rb per rak tambahan (v4: Rp750rb + Rp400rb → ±+47–50%).
D.shelfCost = n => 1100000 + (n - 4) * 600000;
D.costMult = { theme: 1.4, merch: 1.4, vehicle: 1.3, spg: 1.3 };
D.themes.forEach(t => { if (t.price) t.price = Math.round(t.price * D.costMult.theme / 50000) * 50000; });
D.merch.forEach(m => { m.price = Math.round(m.price * D.costMult.merch / 50000) * 50000; });
D.vehicles.forEach(v => { v.price = Math.round(v.price * D.costMult.vehicle / 50000) * 50000; });
D.spgRoles.forEach(r => { r.hire = Math.round(r.hire * D.costMult.spg / 10000) * 10000; });
D.restockDelay = 15; // detik game: restock tunai dikirim supplier; 💎 = instan

// ---------- TEMA RENOVASI EKSKLUSIF (hanya 💎) ----------
D.themes.push(
  { id: 'zamrud', name: 'Zamrud Mewah', floor1: '#e8f7ef', floor2: '#cdebdc', wall: '#7fcfa8', accent: '#00695c', dia: 260, premium: true, deco: 'emerald' },
  { id: 'neon', name: 'Neon Malam', floor1: '#2a2f45', floor2: '#232839', wall: '#3b2f66', accent: '#d500f9', dia: 300, premium: true, deco: 'neon' },
  { id: 'batik', name: 'Batik Nusantara', floor1: '#f6ead8', floor2: '#ead6b8', wall: '#c98b4a', accent: '#6d3b12', dia: 340, premium: true, deco: 'batik' },
  { id: 'sakura', name: 'Sakura Pastel', floor1: '#fff3f7', floor2: '#fde4ec', wall: '#f8bbd0', accent: '#c2185b', dia: 280, premium: true, deco: 'sakura' }
);

// ---------- SPG PREMIUM (hanya 💎, tanpa gaji, tidak memakai slot) ----------
D.premiumSpg = [
  { id: 'premium', name: 'SPG Premium "Bintang"', dia: 180, uniform: '#1565c0', traffic: 0.06, upsell: 0.10, impulse: 0.20, desc: 'Pengunjung +6%, upsell +10%, 20% pembeli tambah 1 item. Tanpa gaji harian.' },
  { id: 'legend', name: 'SPG Legendaris "Primadona"', dia: 450, uniform: '#c9a227', traffic: 0.12, upsell: 0.15, impulse: 0.35, patience: 0.15, desc: 'Pengunjung +12%, upsell +15%, 35% tambah item, antre lebih sabar +15%. Tanpa gaji.' }
];

// ---------- FITUR KHUSUS 💎 ----------
D.premium = [
  { id: 'x2', icon: '⚡', name: 'Booster ×2 XP & Kas (1 jam)', dia: 25, desc: 'XP dan pemasukan kas dari penjualan ×2 selama 60 menit waktu nyata. Omset peringkat tetap dihitung normal (adil).' },
  { id: 'autokasir', icon: '🤖', name: 'Auto-Kasir 1 hari', dia: 12, desc: 'Kasir otomatis memindai & menagih pelanggan sepanjang hari ini (promo & member selalu benar).' },
  { id: 'fast', icon: '⏩', name: 'Percepat hari ×2', dia: 4, desc: 'Sisa hari ini berjalan 2× lebih cepat.' },
  { id: 'skip', icon: '⏭️', name: 'Lewati ke tutup toko', dia: 6, desc: 'Langsung ke jam tutup; pelanggan yang sudah di dalam tetap dilayani.' },
  { id: 'shield', icon: '🛡️', name: 'Asuransi Reputasi', dia: 8, desc: 'Menahan 1× penurunan reputasi / ulasan buruk berikutnya. Bisa ditumpuk sampai 3.' },
  { id: 'branch', icon: '🏬', name: 'Slot Awal Cabang ke-2', dia: 400, desc: 'Pesan slot cabang lebih awal: syarat Level 20 → 12 saat fitur cabang rilis. 💎 dikembalikan bila fitur batal.' }
];
// restock instan memakai 💎 dari harga barang (bayar langsung) — lihat openStock

// ---------- BINGKAI & LOGO EKSKLUSIF (hanya 💎) — digambar di art.js ----------
D.frames = [
  { id: 'emas', name: 'Bingkai Emas', dia: 120, c1: '#ffd54f', c2: '#b8860b', style: 'ring' },
  { id: 'zamrud', name: 'Bingkai Zamrud', dia: 150, c1: '#69f0ae', c2: '#00695c', style: 'gem' },
  { id: 'neon', name: 'Bingkai Neon', dia: 180, c1: '#ff4dff', c2: '#00e5ff', style: 'neon' },
  { id: 'batik', name: 'Bingkai Batik', dia: 200, c1: '#c98b4a', c2: '#5d2e0c', style: 'batik' },
  { id: 'mahkota', name: 'Bingkai Mahkota', dia: 250, c1: '#ffca28', c2: '#8d6e00', style: 'crown' },
  { id: 'sakura', name: 'Bingkai Sakura', dia: 160, c1: '#f8bbd0', c2: '#c2185b', style: 'petal' },
  { id: 'berlian', name: 'Bingkai Berlian', dia: 300, c1: '#e1f5fe', c2: '#4fc3f7', style: 'gem' },
  { id: 'api', name: 'Bingkai Api', dia: 220, c1: '#ffab40', c2: '#d50000', style: 'flame' },
  { id: 'pelangi', name: 'Bingkai Pelangi', dia: 200, c1: '#ff5252', c2: '#7c4dff', style: 'rainbow' },
  { id: 'galaksi', name: 'Bingkai Galaksi', dia: 350, c1: '#7c4dff', c2: '#1a237e', style: 'galaxy' }
];
D.logos = [
  { id: 'kapsul', name: 'Kapsul Emas', dia: 80, color: '#ffb300' },
  { id: 'daun', name: 'Daun Herbal', dia: 80, color: '#43a047' },
  { id: 'hati', name: 'Hati Sehat', dia: 90, color: '#e53935' },
  { id: 'bintang', name: 'Bintang', dia: 100, color: '#fdd835' },
  { id: 'mahkota', name: 'Mahkota', dia: 160, color: '#ffca28' },
  { id: 'petir', name: 'Petir Kilat', dia: 120, color: '#ffea00' },
  { id: 'kupu', name: 'Kupu-kupu', dia: 110, color: '#ab47bc' },
  { id: 'perisai', name: 'Perisai Palang', dia: 140, color: '#1e88e5' },
  { id: 'lumpang', name: 'Lumpang & Alu', dia: 130, color: '#8d6e63' },
  { id: 'roket', name: 'Roket', dia: 180, color: '#ff7043' }
];

// ---------- KATEGORI PRODUK BARU (buka per level, dipasang di rak lewat Upgrade → Atur Rak) ----------
const C = (id, name, emoji, color, box, lvl) => ({ id, name, emoji, color, box, lvl });
D.categories.push(
  C('herbal', 'Herbal & Jamu', '🌿', '#558b2f', ['#9ccc65', '#ffca28', '#8d6e63', '#dce775'], 2),
  C('skincare', 'Perawatan Wajah', '🧴', '#ad1457', ['#f8bbd0', '#ce93d8', '#ffffff', '#80deea'], 3),
  C('gigi', 'Gigi & Mulut', '🦷', '#0097a7', ['#80deea', '#ffffff', '#4dd0e1', '#b2ebf2'], 4),
  C('mata', 'Kesehatan Mata', '👁️', '#1565c0', ['#90caf9', '#e3f2fd', '#64b5f6', '#ffffff'], 5),
  C('diabetes', 'Diabetes Care', '🩸', '#c62828', ['#ef9a9a', '#ffffff', '#ffcdd2', '#b0bec5'], 6),
  C('sport', 'Sport & Fitness', '🏋️', '#283593', ['#7986cb', '#212121', '#ff7043', '#c5cae9'], 7),
  C('alkesrumah', 'Alat Medis Rumah', '🩺', '#455a64', ['#b0bec5', '#ffffff', '#90a4ae', '#4fc3f7'], 8),
  C('sanitasi', 'Kebersihan & Sanitasi', '🧽', '#00838f', ['#b2ebf2', '#ffffff', '#80cbc4', '#e0f7fa'], 9),
  C('nutrisi', 'Susu & Nutrisi Dewasa', '🥛', '#6d4c41', ['#ffe0b2', '#ffffff', '#d7ccc8', '#ffcc80'], 10),
  C('lansia', 'Produk Lansia', '🧓', '#5d4037', ['#d7ccc8', '#bcaaa4', '#ffffff', '#a1887f'], 11),
  C('mainan', 'Mainan Edukasi Anak', '🧸', '#f57c00', ['#ffcc80', '#81d4fa', '#a5d6a7', '#fff59d'], 12)
);
const P = (id, cat, name, gen, unit, sell, buy, shape, color) => ({ id, cat, name, gen, unit, emoji: '📦', sell, buy, _look: [shape, color] });
const NEW = [
  P('kunyitasam', 'herbal', 'Kunyit Asam Segar', 'Minuman jamu', 'botol 250 ml', 9000, 6000, 'pet', '#ffb300'),
  P('temulawak', 'herbal', 'Temulawak Prima', 'Ekstrak temulawak', 'botol 30 kapsul', 35000, 24000, 'bottle', '#f9a825'),
  P('anginreda', 'herbal', 'AnginReda Herbal Cair', 'Jamu masuk angin', 'kotak 5 sachet', 18000, 12500, 'sachet', '#6d4c41'),
  P('jahemerah', 'herbal', 'Jahe Merah Instan', 'Serbuk jahe', 'pak 10 sachet', 25000, 17000, 'pack', '#d84315'),
  P('meniran', 'herbal', 'Meniran Herbal', 'Ekstrak meniran', 'botol 30 kapsul', 42000, 29000, 'bottle', '#7cb342'),
  P('glowwash', 'skincare', 'GlowWash Facial Foam', 'Sabun wajah', 'tube 100 g', 32000, 22000, 'tube', '#f48fb1'),
  P('aquadew', 'skincare', 'AquaDew Moisturizer', 'Pelembap wajah', 'jar 50 g', 45000, 31000, 'jar', '#80deea'),
  P('niaglow', 'skincare', 'NiaGlow Serum', 'Serum niacinamide', 'botol 20 ml', 65000, 45000, 'bottle', '#ce93d8'),
  P('micella', 'skincare', 'Micella Bersih', 'Micellar water', 'botol 100 ml', 38000, 26000, 'bottle', '#e1bee7'),
  P('lipcare', 'skincare', 'LipCare Balm', 'Pelembap bibir', 'tube 4 g', 15000, 10000, 'tube', '#ef9a9a'),
  P('dentisoft', 'gigi', 'DentiSoft Sikat Gigi', 'Bulu halus', 'pcs', 12000, 8000, 'brush', '#26c6da'),
  P('freshkumur', 'gigi', 'FreshKumur Mouthwash', 'Obat kumur', 'botol 250 ml', 28000, 19500, 'bottle', '#00acc1'),
  P('flosspro', 'gigi', 'FlossPro Benang Gigi', 'Benang gigi', 'kotak 50 m', 22000, 15000, 'box', '#b2ebf2'),
  P('sensident', 'gigi', 'SensiDent Pasta Gigi', 'Gigi sensitif', 'tube 100 g', 30000, 21000, 'tube', '#4dd0e1'),
  P('cleareye', 'mata', 'ClearEye Tetes Mata', 'Lubrikan mata', 'botol 15 ml', 25000, 17500, 'bottle', '#64b5f6'),
  P('aqualens', 'mata', 'AquaLens Cairan Lensa', 'Perawatan lensa kontak', 'botol 120 ml', 45000, 31000, 'bottle', '#90caf9'),
  P('bacaplus', 'mata', 'BacaPlus Kacamata Baca', 'Kacamata baca +1,5', 'kotak', 40000, 26000, 'box', '#1565c0'),
  P('luteinx', 'mata', 'LuteinX', 'Suplemen lutein', 'botol 30 kapsul', 89000, 62000, 'bottle', '#ffd54f'),
  P('glukocek', 'diabetes', 'GlukoCek Meter', 'Alat cek gula darah', 'set', 185000, 130000, 'device', '#e53935'),
  P('glukostrip', 'diabetes', 'GlukoCek Strip', 'Strip tes gula', 'kotak isi 25', 120000, 85000, 'box', '#ef9a9a'),
  P('lanset', 'diabetes', 'SafePrick Lanset', 'Jarum lanset', 'kotak isi 25', 35000, 24000, 'box', '#ffcdd2'),
  P('steviol', 'diabetes', 'NolGula Stevia', 'Pemanis rendah kalori', 'kotak 50 sachet', 32000, 22000, 'sachet', '#81c784'),
  P('diabalance', 'diabetes', 'DiaBalance Susu', 'Nutrisi khusus diabetes', 'kaleng 400 g', 98000, 69000, 'jar', '#90caf9'),
  P('wheykuat', 'sport', 'WheyKuat Protein', 'Whey protein', 'jar 450 g', 275000, 195000, 'jar', '#212121'),
  P('aminofit', 'sport', 'AminoFit BCAA', 'Asam amino', 'kotak 20 sachet', 120000, 84000, 'box', '#3949ab'),
  P('shakerpro', 'sport', 'ShakerPro Botol', 'Botol shaker 600 ml', 'pcs', 35000, 23000, 'pet', '#ff7043'),
  P('koyohangat', 'sport', 'KoyoHangat Otot', 'Koyo pereda pegal', 'kotak isi 10', 15000, 10000, 'box', '#ffab91'),
  P('dekerlutut', 'sport', 'FlexiDeker Lutut', 'Deker elastis', 'pcs', 65000, 45000, 'box', '#5c6bc0'),
  P('tensidigi', 'alkesrumah', 'TensiDigi Tensimeter', 'Tensimeter digital lengan', 'set', 320000, 225000, 'device', '#eceff1'),
  P('nebukids', 'alkesrumah', 'NebuKids Nebulizer', 'Nebulizer rumah', 'set', 450000, 315000, 'device', '#4fc3f7'),
  P('oksijari', 'alkesrumah', 'OksiJari Oksimeter', 'Oksimeter jari', 'pcs', 150000, 105000, 'device', '#263238'),
  P('termogun', 'alkesrumah', 'TermoGun Inframerah', 'Termometer dahi', 'pcs', 175000, 122000, 'device', '#ffffff'),
  P('desinfek', 'sanitasi', 'BersihPro Desinfektan', 'Cairan desinfektan', 'botol 500 ml', 28000, 19000, 'bottle', '#26a69a'),
  P('tisuanti', 'sanitasi', 'Tisu Basah Antiseptik', 'Tisu basah', 'pak isi 50', 15000, 10000, 'pack', '#b2ebf2'),
  P('sarungmed', 'sanitasi', 'Sarung Tangan Medis', 'Sarung tangan nitril', 'kotak isi 50', 45000, 31000, 'box', '#81d4fa'),
  P('sabunrefill', 'sanitasi', 'Sabun Cuci Tangan Refill', 'Sabun cair', 'pouch 400 ml', 22000, 15000, 'pack', '#80cbc4'),
  P('alkohol70', 'sanitasi', 'Alkohol 70%', 'Antiseptik kulit', 'botol 100 ml', 12000, 8000, 'bottle', '#e0f7fa'),
  P('kalsitinggi', 'nutrisi', 'Susu KalsiTinggi', 'Susu tinggi kalsium', 'kotak 400 g', 85000, 60000, 'box', '#ffe0b2'),
  P('nutrigold', 'nutrisi', 'NutriGold Lengkap', 'Nutrisi dewasa lengkap', 'kaleng 400 g', 120000, 84000, 'jar', '#ffd54f'),
  P('oatmilk', 'nutrisi', 'OatMilk Siap Minum', 'Susu oat', 'kotak 200 ml', 18000, 12500, 'box', '#d7ccc8'),
  P('probar', 'nutrisi', 'ProBar Cokelat', 'Bar protein', 'pak isi 3', 22000, 15000, 'pack', '#6d4c41'),
  P('popokdewasa', 'lansia', 'NyamanPlus Popok Dewasa', 'Popok dewasa M', 'pak isi 8', 65000, 45000, 'pack', '#bcaaa4'),
  P('tongkatlipat', 'lansia', 'Tongkat Jalan Lipat', 'Alat bantu jalan', 'pcs', 145000, 100000, 'cane', '#5d4037'),
  P('kotakpil', 'lansia', 'Kotak Obat Mingguan', 'Pengatur jadwal', 'pcs', 25000, 17000, 'box', '#a1887f'),
  P('minyakurut', 'lansia', 'Minyak Urut Hangat', 'Minyak gosok', 'botol 60 ml', 22000, 15000, 'bottle', '#8d6e63'),
  P('puzzleorgan', 'mainan', 'Puzzle Organ Tubuh', 'Mainan edukasi 5+ th', 'kotak', 55000, 38000, 'toy', '#ffb74d'),
  P('dokterkit', 'mainan', 'Set Dokter Cilik', 'Mainan peran 3+ th', 'kotak', 89000, 62000, 'toy', '#e53935'),
  P('botolanak', 'mainan', 'Botol Minum Anak', 'Botol 350 ml', 'pcs', 45000, 31000, 'pet', '#f06292'),
  P('plesterlucu', 'mainan', 'Plester Motif Lucu', 'Plester anak', 'kotak isi 20', 18000, 12000, 'box', '#fff59d'),
  P('bukucuci', 'mainan', 'Buku "Ayo Cuci Tangan"', 'Buku cerita anak', 'pcs', 35000, 24000, 'box', '#81d4fa')
];
NEW.forEach(p => { D.looks[p.id] = p._look; delete p._look; D.products.push(p); });

// upsell di kasir (produk impulsif dekat kasir)
D.kasirUpsell = ['air', 'isotonik', 'masker', 'sanitizer', 'vitace', 'tisuanti', 'lipcare', 'kunyitasam'];
D.generalUpsell.push('alkohol70', 'tisuanti');

// ulasan tambahan v5
D.reviewText.promo_lupa = ['Kasirnya lupa kasih diskon promo, harus protes dulu.', 'Harga promo di rak beda sama di kasir 😒'];
D.reviewText.member_lupa = ['Kartu member saya nggak discan, poinnya hilang.'];
D.reviewText.scan_cepat = ['Kasirnya cepat & teliti scan barangnya 👍', 'Antre kasir lancar, struk jelas.'];

D.devEmail = 'dekasaputra1197@gmail.com'; // akun DEV (hadiah 1 jt 💎 sekali, hanya bila email TERVERIFIKASI)
})();

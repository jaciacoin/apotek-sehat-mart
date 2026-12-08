// Data v5.3 (bagian 2): rak & kategori baru + ±70 produk tambahan (merek FIKTIF, harga perkiraan Rupiah untuk game).
// Semua produk baru adalah produk bebas / non-obat (tanpa resep). Obat keras tetap hanya lewat resep di Meja Apoteker.
(() => {
const D = window.GAME_DATA;
const C = (id, name, emoji, color, box, lvl, extra) => Object.assign({ id, name, emoji, color, box, lvl }, extra || {});
D.maxShelves = 12;
D.shelfOrder = [...D.shelfOrder.slice(0, 10), 'kulkas', 'jamu'];
D.categories.push(
  C('kulkas', 'Kulkas Produk Dingin', '🧊', '#0277bd', ['#81d4fa', '#ffffff', '#b3e5fc', '#4fc3f7'], 0, { chiller: true }),
  C('jamu', 'Pojok Jamu Nusantara', '🍵', '#6d4c41', ['#ffcc80', '#a1887f', '#dce775', '#ffe0b2'], 0),
  C('ibu', 'Ibu Hamil & Menyusui', '🤰', '#c2185b', ['#f8bbd0', '#ffffff', '#f48fb1', '#e1bee7'], 4),
  C('kosmetik', 'Kecantikan & Kosmetik', '💄', '#d81b60', ['#f48fb1', '#fce4ec', '#ce93d8', '#ffccbc'], 5),
  C('sportnut', 'Nutrisi Olahraga', '💪', '#1a237e', ['#5c6bc0', '#ff7043', '#212121', '#ffd54f'], 8),
  C('hewan', 'Kesehatan Hewan Peliharaan', '🐾', '#5d4037', ['#ffcc80', '#a5d6a7', '#90caf9', '#d7ccc8'], 9),
  // asortimen LOKAL: hanya bisa dipasang di cabang tertentu
  C('suncare', 'Tabir Surya & Pantai', '🏖️', '#ff8f00', ['#ffe082', '#4dd0e1', '#ffffff', '#ffab91'], 0, { loc: ['bali', 'mall'], local: 'Khusus Bali & Mall' }),
  C('beauty', 'Beauty Counter Mal', '✨', '#8e24aa', ['#e1bee7', '#ffd54f', '#ffffff', '#f8bbd0'], 0, { loc: ['mall', 'jkt'], local: 'Khusus Mall & Jakarta' }),
  C('alkespro', 'Alat Medis Profesional', '🩻', '#00695c', ['#80cbc4', '#ffffff', '#b0bec5', '#4db6ac'], 0, { loc: ['rs'], local: 'Khusus cabang RS' }),
  // rak impuls di samping kasir (fixture terpisah, bukan rak lantai)
  C('impuls', 'Rak Impuls Kasir', '🍬', '#ef6c00', ['#ffab91', '#fff59d', '#80deea', '#f48fb1'], 0, { fixture: true })
);
D.impulseRack = { cost: 2500000, chance: 0.35, desc: 'Rak kecil di samping kasir: 35% pembeli belanja mengambil 1 item impuls saat antre.' };
const P = (id, cat, name, gen, unit, sell, buy, shape, color) => ({ id, cat, name, gen, unit, emoji: '📦', sell, buy, _look: [shape, color] });
const NEW = [
  // --- Kulkas produk dingin ---
  P('yogprob', 'kulkas', 'YoguSehat Probiotik', 'Minuman yoghurt probiotik', 'botol 200 ml', 12000, 8200, 'pet', '#f48fb1'),
  P('susudingin', 'kulkas', 'SusuSegar UHT Dingin', 'Susu UHT full cream', 'kotak 250 ml', 8500, 5800, 'pack', '#ffffff'),
  P('kompresgel', 'kulkas', 'DinginKu Kompres Gel', 'Kompres gel dingin serbaguna', 'pak isi 1', 35000, 23000, 'sachet', '#4fc3f7'),
  P('teadingin', 'kulkas', 'TehHijau Tanpa Gula', 'Teh hijau dingin tanpa gula', 'botol 350 ml', 9000, 6000, 'pet', '#aed581'),
  P('kelapamuda', 'kulkas', 'KelapaMuda Murni', 'Air kelapa kemasan', 'botol 330 ml', 15000, 10000, 'pet', '#fff9c4'),
  P('jellyvit', 'kulkas', 'JellyVit C Dingin', 'Jeli minum vitamin C', 'pouch 150 g', 7500, 5000, 'sachet', '#ffb74d'),
  // --- Pojok jamu ---
  P('beraskencur', 'jamu', 'Beras Kencur Mbok Sari', 'Minuman jamu beras kencur', 'botol 250 ml', 10000, 6500, 'pet', '#fff3e0'),
  P('wedang', 'jamu', 'Wedang Uwuh Instan', 'Rempah wedang uwuh', 'kotak isi 5', 22000, 14000, 'box', '#a1887f'),
  P('sereh', 'jamu', 'Teh Sereh Jahe', 'Teh celup sereh & jahe', 'kotak isi 20', 18000, 11500, 'box', '#dce775'),
  P('kunyitmadu', 'jamu', 'Kunyit Madu Kapsul', 'Ekstrak kunyit & madu', 'botol isi 30', 45000, 29000, 'bottle', '#ffb300'),
  P('daunsirsak', 'jamu', 'Teh Daun Sirsak', 'Teh herbal daun sirsak', 'kotak isi 20', 25000, 16000, 'box', '#689f38'),
  P('madumurni', 'jamu', 'Madu Hutan Murni', 'Madu hutan', 'botol 250 g', 65000, 43000, 'jar', '#ffa000'),
  // --- Ibu hamil & menyusui ---
  P('susuhamil', 'ibu', 'MamaNutri Susu Hamil Cokelat', 'Susu ibu hamil rasa cokelat', 'kotak 400 g', 95000, 66000, 'box', '#8d6e63'),
  P('susuhamilvan', 'ibu', 'MamaNutri Susu Hamil Vanila', 'Susu ibu hamil rasa vanila', 'kotak 400 g', 95000, 66000, 'box', '#fff59d'),
  P('folatbumil', 'ibu', 'FolaMama Asam Folat', 'Asam folat 400 mcg', 'botol isi 30', 38000, 25000, 'bottle', '#f48fb1'),
  P('pelancarasi', 'ibu', 'ASIlancar Kapsul Daun Katuk', 'Ekstrak daun katuk', 'botol isi 30', 55000, 36000, 'bottle', '#81c784'),
  P('padmenyusui', 'ibu', 'Breast Pad Lembut', 'Bantalan menyusui sekali pakai', 'kotak isi 30', 42000, 27000, 'box', '#ffffff'),
  P('krimstretch', 'ibu', 'StretchCare Krim Perut', 'Krim pelembap kulit perut', 'tube 100 g', 69000, 45000, 'tube', '#e1bee7'),
  // --- Kecantikan & kosmetik ---
  P('lipmatte', 'kosmetik', 'Lip Cream Matte Rose', 'Pewarna bibir matte', 'tube 4 ml', 45000, 28000, 'tube', '#d81b60'),
  P('cushion', 'kosmetik', 'GlowCushion SPF 30', 'Cushion foundation', 'kotak 15 g', 89000, 58000, 'jar', '#ffccbc'),
  P('maskara', 'kosmetik', 'LashUp Maskara', 'Maskara tahan air', 'tube 8 ml', 55000, 35000, 'tube', '#212121'),
  P('micellar', 'kosmetik', 'Micellar Water Rose', 'Pembersih riasan', 'botol 200 ml', 48000, 31000, 'bottle', '#f8bbd0'),
  P('sheetmask', 'kosmetik', 'Sheet Mask Aloe', 'Masker wajah lembar', 'sachet 20 ml', 12000, 7000, 'sachet', '#a5d6a7'),
  P('cottonpad', 'kosmetik', 'Kapas Wajah Lembut', 'Kapas kosmetik', 'pak isi 100', 15000, 9500, 'pack', '#ffffff'),
  P('parfumbody', 'kosmetik', 'Body Mist Vanilla', 'Pewangi tubuh', 'botol 100 ml', 39000, 25000, 'bottle', '#fff59d'),
  // --- Nutrisi olahraga ---
  P('wheycoklat', 'sportnut', 'WheyKuat Cokelat 2 lb', 'Whey protein rasa cokelat', 'pouch 907 g', 450000, 310000, 'jar', '#5d4037'),
  P('wheyvanila', 'sportnut', 'WheyKuat Vanila 2 lb', 'Whey protein rasa vanila', 'pouch 907 g', 450000, 310000, 'jar', '#fff8e1'),
  P('proteinbar', 'sportnut', 'ProBar Kacang', 'Batang protein 20 g', 'batang 60 g', 25000, 16000, 'sachet', '#ffb74d'),
  P('kreatin', 'sportnut', 'KreaFit Kreatin', 'Kreatin monohidrat', 'jar 300 g', 285000, 195000, 'jar', '#90caf9'),
  P('energygel', 'sportnut', 'LariGel Energi', 'Gel karbohidrat untuk lari', 'sachet 40 g', 22000, 14000, 'sachet', '#ff7043'),
  P('elektrolit', 'sportnut', 'Elektro+ Tablet Effervescent', 'Elektrolit larut air', 'tube isi 10', 35000, 22000, 'tube', '#26c6da'),
  P('massgainer', 'sportnut', 'MassGain Pisang 3 lb', 'Susu penambah massa', 'pouch 1,36 kg', 380000, 260000, 'jar', '#fff176'),
  // --- Kesehatan hewan ---
  P('obatcacingpet', 'hewan', 'PetWorm Obat Cacing Kucing', 'Obat cacing hewan (bebas)', 'strip isi 2', 30000, 19000, 'blister', '#a5d6a7'),
  P('antikutu', 'hewan', 'KutuStop Tetes Anjing & Kucing', 'Tetes anti kutu', 'pipet 1 ml', 65000, 42000, 'tube', '#ef5350'),
  P('vitpet', 'hewan', 'PetVit Multivitamin', 'Vitamin hewan peliharaan', 'botol 60 ml', 55000, 35000, 'bottle', '#ffca28'),
  P('shampoopet', 'hewan', 'Shampo Kucing Lembut', 'Sampo hewan', 'botol 250 ml', 45000, 28000, 'bottle', '#90caf9'),
  P('snackpet', 'hewan', 'Camilan Kucing Tuna', 'Camilan hewan', 'pouch 60 g', 18000, 11000, 'sachet', '#4fc3f7'),
  P('pasirkucing', 'hewan', 'Pasir Kucing Wangi', 'Pasir gumpal', 'pak 5 L', 48000, 31000, 'pack', '#d7ccc8'),
  // --- LOKAL: tabir surya & pantai (Bali & Mall) ---
  P('sunspf50', 'suncare', 'SunGuard SPF 50 PA++++', 'Tabir surya wajah & tubuh', 'tube 50 ml', 79000, 50000, 'tube', '#ffe082'),
  P('sunspray', 'suncare', 'SunGuard Spray SPF 50', 'Semprot tabir surya', 'botol 150 ml', 125000, 82000, 'bottle', '#ffb300'),
  P('aftersun', 'suncare', 'AloeCool After Sun Gel', 'Gel lidah buaya pasca-berjemur', 'tube 100 ml', 55000, 35000, 'tube', '#a5d6a7'),
  P('lipspf', 'suncare', 'LipSun SPF 15', 'Pelembap bibir dengan SPF', 'stik 4 g', 25000, 15000, 'tube', '#f48fb1'),
  P('antinyamuk', 'suncare', 'NoMos Lotion Antinyamuk', 'Losion penolak nyamuk', 'tube 50 ml', 18000, 11000, 'tube', '#81c784'),
  P('kacamatarenang', 'suncare', 'Kacamata Renang Anti-Embun', 'Kacamata renang', 'buah', 65000, 40000, 'device', '#4dd0e1'),
  // --- LOKAL: beauty counter mal (Mall & Jakarta) ---
  P('serumretinol', 'beauty', 'Lumière Serum Retinol 0,2%', 'Serum malam (kosmetik)', 'botol 30 ml', 189000, 125000, 'bottle', '#ce93d8'),
  P('essence', 'beauty', 'Hikari First Essence', 'Esens wajah', 'botol 100 ml', 245000, 160000, 'bottle', '#e1f5fe'),
  P('eyecream', 'beauty', 'Lumière Eye Cream', 'Krim area mata', 'jar 15 ml', 210000, 138000, 'jar', '#ffd54f'),
  P('giftset', 'beauty', 'Glow Gift Set', 'Paket hadiah perawatan wajah', 'kotak isi 4', 350000, 230000, 'box', '#f8bbd0'),
  P('parfumedp', 'beauty', 'Aroma Kota EDP', 'Parfum eau de parfum', 'botol 50 ml', 299000, 195000, 'bottle', '#b39ddb'),
  // --- LOKAL: alat medis profesional (RS) ---
  P('kursiroda', 'alkespro', 'Kursi Roda Lipat Standar', 'Kursi roda baja', 'unit', 1250000, 900000, 'device', '#607d8b'),
  P('tongkatkruk', 'alkespro', 'Kruk Aluminium (Sepasang)', 'Alat bantu jalan', 'pasang', 350000, 240000, 'cane', '#90a4ae'),
  P('glukometer', 'alkespro', 'GlukoPro Set + 25 Strip', 'Alat cek gula darah', 'set', 295000, 200000, 'device', '#ef9a9a'),
  P('perbanelastis', 'alkespro', 'Perban Elastis 10 cm', 'Perban elastis', 'rol', 25000, 15000, 'pack', '#ffe0b2'),
  P('urinbag', 'alkespro', 'Kantong Urin 2 L', 'Kantong urin steril', 'buah', 15000, 9000, 'sachet', '#e0f7fa'),
  // --- Rak impuls kasir ---
  P('permenmint', 'impuls', 'MintSegar Permen', 'Permen mint bebas gula', 'kotak 15 g', 9000, 5500, 'box', '#80deea'),
  P('permenjahe', 'impuls', 'Permen Jahe Hangat', 'Permen jahe', 'pak isi 10', 6000, 3500, 'pack', '#ffb74d'),
  P('tisusaku', 'impuls', 'Tisu Saku', 'Tisu wajah saku', 'pak isi 10', 4000, 2300, 'pack', '#ffffff'),
  P('handsanmini', 'impuls', 'Hand Sanitizer Mini', 'Gel pembersih tangan', 'botol 30 ml', 9500, 5800, 'bottle', '#4dd0e1'),
  P('lipbalmmini', 'impuls', 'LipCare Mini', 'Pelembap bibir mini', 'stik 2 g', 12000, 7500, 'tube', '#f48fb1'),
  P('plesterimp', 'impuls', 'Plester Mini Saku', 'Plester luka mini', 'kotak isi 10', 10000, 6000, 'box', '#fff59d'),
  P('cokelatsehat', 'impuls', 'Cokelat Hitam 70%', 'Cokelat batang', 'batang 35 g', 15000, 9500, 'sachet', '#5d4037'),
  P('maskerkain', 'impuls', 'Masker Kain Motif', 'Masker kain dapat dicuci', 'buah', 10000, 6000, 'sachet', '#9575cd'),
  // --- varian produk lama (ukuran / rasa) ---
  P('paracelsirup', 'obat', 'Paracel Sirup Anak', 'Parasetamol 120 mg/5 ml', 'botol 60 ml', 18000, 12000, 'bottle', '#ef5350'),
  P('paracelforte', 'obat', 'Paracel Forte 650', 'Parasetamol 650 mg', 'strip isi 10', 12000, 8000, 'blister', '#e53935'),
  P('obatbatukanak', 'obat', 'BatukReda Anak Stroberi', 'Sirup batuk anak (OBH)', 'botol 60 ml', 19000, 12500, 'bottle', '#f06292'),
  P('antasidasirup', 'obat', 'MagReda Suspensi', 'Antasida doen', 'botol 100 ml', 22000, 14500, 'bottle', '#80cbc4'),
  P('vitc1000', 'vitamin', 'VitaCe 1000 Effervescent Jeruk', 'Vitamin C 1000 mg', 'tube isi 10', 45000, 29000, 'tube', '#ffa726'),
  P('vitclemon', 'vitamin', 'VitaCe 1000 Effervescent Lemon', 'Vitamin C 1000 mg', 'tube isi 10', 45000, 29000, 'tube', '#fff176'),
  P('vitd1000', 'vitamin', 'SunVit D3 1000 IU', 'Vitamin D3', 'botol isi 30', 85000, 56000, 'bottle', '#ffd54f'),
  P('isotoniklemon', 'minuman', 'Isotonik Segar Lemon', 'Minuman isotonik', 'botol 500 ml', 8000, 5300, 'pet', '#fff59d'),
  P('airmineral1500', 'minuman', 'Air Mineral Jernih 1,5 L', 'Air mineral', 'botol 1,5 L', 7000, 4500, 'pet', '#b3e5fc'),
  P('popokl', 'bayi', 'Popok Lembut L', 'Popok bayi ukuran L', 'pak isi 30', 92000, 64000, 'pack', '#90caf9'),
  P('popokxl', 'bayi', 'Popok Lembut XL', 'Popok bayi ukuran XL', 'pak isi 26', 98000, 68000, 'pack', '#ce93d8'),
  P('serumvitc', 'skincare', 'NiaGlow Serum Vitamin C', 'Serum wajah', 'botol 20 ml', 75000, 49000, 'bottle', '#ffb74d'),
  P('moistgel', 'skincare', 'AquaDew Gel Moisturizer', 'Pelembap gel', 'jar 50 g', 52000, 34000, 'jar', '#80deea')
];
NEW.forEach(p => { D.looks[p.id] = p._look; delete p._look; D.products.push(p); });
// ---------- TOKO ASET MEWAH (nama generik, tanpa merek; foto: assets/luxury/CREDITS.txt) ----------
// harga = kas + 💎 (dua-duanya wajib). Nilai kekayaan = 70% harga kas. park = tampil parkir di depan toko pusat.
D.luxValue = 0.7;
D.luxury = [
  { id: 'watch2', cat: 'Jam', name: 'Jam Selam Otomatis 300 m', cash: 180000000, dia: 10, pres: 12, bonus: { patience: 0.01 }, desc: 'Jam selam baja tahan karat.' },
  { id: 'tourbillon', cat: 'Jam', name: 'Jam Tangan Tourbillon', cash: 850000000, dia: 25, pres: 35, bonus: { sales: 0.005 }, desc: 'Mesin tourbillon terlihat dari dial.' },
  { id: 'sportbike', cat: 'Motor', name: 'Sport Bike 1000cc', cash: 450000000, dia: 40, pres: 25, bonus: { traffic: 0.01 }, park: 'moto', color: '#fdd835', desc: 'Motor sport 4 silinder, 200 dk.' },
  { id: 'cruiser', cat: 'Motor', name: 'Moge Cruiser V-Twin', cash: 600000000, dia: 60, pres: 30, bonus: { traffic: 0.01 }, park: 'cruiser', color: '#37474f', desc: 'Motor gede cruiser bermesin V-Twin.' },
  { id: 'classic', cat: 'Mobil', name: 'Mobil Klasik Restorasi 1960-an', cash: 1800000000, dia: 80, pres: 50, bonus: { repDay: 0.2 }, park: 'classic', color: '#4dd0e1', desc: 'Konvertibel klasik, restorasi penuh.' },
  { id: 'sedan', cat: 'Mobil', name: 'Sedan Mewah Eksekutif', cash: 2500000000, dia: 100, pres: 55, bonus: { patience: 0.02 }, park: 'sedan', color: '#37474f', desc: 'Sedan sport mewah dengan kabin kulit.' },
  { id: 'suv', cat: 'Mobil', name: 'SUV Listrik Mewah', cash: 3000000000, dia: 120, pres: 60, bonus: { traffic: 0.015 }, park: 'suv', color: '#eceff1', desc: 'SUV listrik premium, senyap & cepat.' },
  { id: 'supercar', cat: 'Mobil', name: 'Supercar Italia V10', cash: 12000000000, dia: 250, pres: 120, bonus: { traffic: 0.03 }, park: 'super', color: '#b0bec5', desc: 'Supercar mesin tengah V10 dengan sayap belakang.' },
  { id: 'villa', cat: 'Properti', name: 'Villa Tebing Tropis', cash: 25000000000, dia: 300, pres: 160, bonus: { repDay: 0.3 }, desc: 'Villa dengan kolam infinity menghadap laut.' },
  { id: 'yacht', cat: 'Kapal', name: 'Kapal Pesiar 30 m', cash: 45000000000, dia: 450, pres: 200, bonus: { repDay: 0.3, patience: 0.01 }, desc: 'Kapal pesiar tiga dek untuk jamuan bisnis.' },
  { id: 'jet', cat: 'Pesawat', name: 'Jet Pribadi 8 Kursi', cash: 120000000000, dia: 600, pres: 350, bonus: { traffic: 0.03, sales: 0.005 }, desc: 'Jet bisnis ringan untuk keliling cabang.' }
];
D.prestigeTitles.push([800, '💎 Taipan Global'], [1200, '👑 Raja Farmasi Nusantara']);
// ---------- PESANAN ONLINE (marketplace fiktif — bukan merek asli) ----------
D.market = {
  plats: [
    { id: 'th', name: 'TokoHijau', short: 'TH', color: '#2fae4a', accent: '#e8f7ec', fg: '#fff', comm: 0.06, lvl: 3, w: 1.0, tag: 'Belanja hijau, kirim cepat' },
    { id: 'tt', name: 'TikTak Shop', short: 'TT', color: '#141414', accent: '#ff3d7f', fg: '#fff', comm: 0.08, lvl: 5, w: 1.15, tag: 'Live jualan, banyak flash sale' },
    { id: 'sp', name: 'Shoppa', short: 'Sp', color: '#f25a22', accent: '#fff0e8', fg: '#fff', comm: 0.07, lvl: 7, w: 1.2, tag: 'Gratis ongkir & voucher' }
  ],
  baseRate: 0.05, perLevel: 0.0015, sla: 55, cancelAfter: 95, courierFee: 9000, courierTime: 32, startRating: 4.6, locBoost: { mall: 1.3, jkt: 1.35, bali: 1.15, sby: 1.1 },
  extraUnit: { motor: 3800000, van: 13000000 }, maxExtra: 6, noCats: ['keras'],
  buyers: ['Rina_S', 'bayu.88', 'Mamah Kenzo', 'dewi_ayu', 'Kak Sinta', 'arif.p', 'Pak Joko', 'NadiaShop', 'yoga_r', 'Bu Wati', 'fikri99', 'Lusi M', 'tante.mer', 'Rahmat', 'cindyy', 'Om Benny', 'putri.k', 'Gilang', 'Ayu Lestari', 'dimas_77']
};
// ---------- IPO SAHAM (fiktif) ----------
D.ipo = {
  req: { branches: 3, omset: 1000000000, rating: 4.2, level: 15 }, shares: 1000000000, pe: 10, fee: 0.05, pcts: [0.1, 0.15, 0.25], minOwn: 0.51,
  buyPrem: 0.03, sellDisc: 0.03, noise: 0.025, divOpts: [0, 0.2, 0.4, 0.6], minValue: 1000000000,
  rivals: [
    { t: 'SHTS', n: 'PT Sehat Sentosa Tbk', p: 1850 }, { t: 'FNRA', n: 'PT Farma Nusantara Raya Tbk', p: 4200 }, { t: 'AMJY', n: 'PT Apotek Mega Jaya Tbk', p: 960 }
  ],
  lateRivals: [{ t: 'KLIN', n: 'PT Klinik Prima Sejahtera Tbk', p: 500 }, { t: 'OBTK', n: 'PT Obat Kita Digital Tbk', p: 320 }]
};
D.leaderboardRewards = [{ rank: 1, pct: 0.30, diamonds: 50 }, { rank: 2, pct: 0.20, diamonds: 30 }, { rank: 3, pct: 0.15, diamonds: 20 }];
// ---------- MULTI-KASIR ----------
D.kasir = { max: 4, price: [{ cash: 50000000, dia: 100 }, { cash: 150000000, dia: 250 }, { cash: 400000000, dia: 500 }], wage: 150000, base: 3.0, perItem: 0.6,
  locScale: { pusat: 1, bdg: 1.1, sby: 1.15, rs: 1.25, mall: 1.35, bali: 1.5, jkt: 1.6 } };
})();

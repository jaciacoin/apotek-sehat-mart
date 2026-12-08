// Data game "Apotek Sehat Mart" v2 — semua merek FIKTIF. Harga dalam Rupiah (perkiraan, untuk game).
// Game ini hiburan/edukasi, bukan acuan medis.
window.GAME_DATA = {
  categories: [
    { id: 'obat', name: 'Obat Bebas', emoji: '💊', color: '#2e7d32', box: ['#e53935', '#43a047', '#1e88e5', '#fb8c00'] },
    { id: 'vitamin', name: 'Vitamin', emoji: '🍊', color: '#ef6c00', box: ['#ffa726', '#ffca28', '#ff7043', '#ab47bc'] },
    { id: 'minuman', name: 'Minuman', emoji: '🥤', color: '#0277bd', box: ['#29b6f6', '#81d4fa', '#ffffff', '#a5d6a7'], chiller: true },
    { id: 'makanan', name: 'Makanan Sehat', emoji: '🥣', color: '#8d6e63', box: ['#d7a86e', '#a1887f', '#ffcc80', '#c5e1a5'] },
    { id: 'alkes', name: 'Alkes', emoji: '🩺', color: '#3949ab', box: ['#5c6bc0', '#90caf9', '#eceff1', '#26a69a'] },
    { id: 'perawatan', name: 'Perawatan Tubuh', emoji: '🧼', color: '#00897b', box: ['#4db6ac', '#f48fb1', '#fff176', '#80cbc4'] },
    { id: 'bayi', name: 'Ibu & Bayi', emoji: '🍼', color: '#d81b60', box: ['#f8bbd0', '#b3e5fc', '#fff9c4', '#f48fb1'] },
    { id: 'merch', name: 'Aksesoris & Gantungan', emoji: '🔑', color: '#7b1fa2', box: ['#ce93d8', '#ffab91', '#80deea', '#fff59d'] },
    { id: 'keras', name: 'Obat Resep (Keras)', emoji: '℞', color: '#b71c1c', box: ['#ef9a9a', '#e0e0e0', '#90caf9', '#ffcc80'], backShelf: true }
  ],
  shelfOrder: ['obat', 'vitamin', 'minuman', 'makanan', 'alkes', 'perawatan', 'bayi', 'merch', 'obat', 'vitamin'],
  // sell/buy dalam Rupiah. unit = satuan jual.
  products: [
    { id: 'paracel', cat: 'obat', name: 'Paracel Tablet', gen: 'Parasetamol 500 mg', unit: 'strip isi 10', emoji: '💊', sell: 8000, buy: 5500 },
    { id: 'paracelsyr', cat: 'obat', name: 'Paracel Sirup Anak', gen: 'Parasetamol sirup', unit: 'botol 60 ml', emoji: '🧴', sell: 22000, buy: 15500 },
    { id: 'maggel', cat: 'obat', name: 'MagGel Suspensi', gen: 'Antasida', unit: 'botol 100 ml', emoji: '🧴', sell: 18000, buy: 12500 },
    { id: 'orasol', cat: 'obat', name: 'OraSol Oralit', gen: 'Garam oralit', unit: 'kotak 5 sachet', emoji: '🧂', sell: 6000, buy: 4000 },
    { id: 'ekspekto', cat: 'obat', name: 'Ekspekto Sirup', gen: 'Pengencer dahak', unit: 'botol 60 ml', emoji: '🍯', sell: 28000, buy: 19500 },
    { id: 'flubat', cat: 'obat', name: 'FluBat Tablet', gen: 'Obat flu kombinasi', unit: 'strip isi 4', emoji: '💊', sell: 12000, buy: 8500 },
    { id: 'povidin', cat: 'obat', name: 'Povidin Antiseptik', gen: 'Povidon iodin', unit: 'botol 30 ml', emoji: '🧪', sell: 15000, buy: 10500 },
    { id: 'oralin', cat: 'obat', name: 'Oralin Gel Sariawan', gen: 'Gel sariawan', unit: 'tube 10 g', emoji: '👄', sell: 25000, buy: 17500 },
    { id: 'vitace', cat: 'vitamin', name: 'VitaCe 1000', gen: 'Vitamin C', unit: 'tube 10 tablet', emoji: '🍊', sell: 35000, buy: 25000 },
    { id: 'zinko', cat: 'vitamin', name: 'ZinkoPlus', gen: 'Zinc + Vit C', unit: 'botol 30 tablet', emoji: '💠', sell: 45000, buy: 32000 },
    { id: 'multikids', cat: 'vitamin', name: 'Multivita Kids', gen: 'Multivitamin anak', unit: 'botol 60 ml', emoji: '🍬', sell: 55000, buy: 39000 },
    { id: 'omegol', cat: 'vitamin', name: 'Omegol Minyak Ikan', gen: 'Omega-3', unit: 'botol 60 kapsul', emoji: '🐟', sell: 125000, buy: 88000 },
    { id: 'air', cat: 'minuman', name: 'Air Mineral Jernih', gen: '600 ml', unit: 'botol', emoji: '💧', sell: 4000, buy: 2600 },
    { id: 'isotonik', cat: 'minuman', name: 'Isotonik Segar', gen: '500 ml', unit: 'botol', emoji: '🥤', sell: 8000, buy: 5500 },
    { id: 'kedelai', cat: 'minuman', name: 'Susu Kedelai', gen: '250 ml', unit: 'kotak', emoji: '🥛', sell: 9500, buy: 6500 },
    { id: 'jahe', cat: 'minuman', name: 'Jahe Hangat', gen: '350 ml', unit: 'botol', emoji: '🍵', sell: 12000, buy: 8000 },
    { id: 'granola', cat: 'makanan', name: 'Granola Sehat', gen: '250 g', unit: 'pak', emoji: '🥣', sell: 45000, buy: 32000 },
    { id: 'oat', cat: 'makanan', name: 'Oat Kilat', gen: '500 g', unit: 'kotak', emoji: '🌾', sell: 38000, buy: 27000 },
    { id: 'almond', cat: 'makanan', name: 'Kacang Almond', gen: '200 g', unit: 'pak', emoji: '🥜', sell: 55000, buy: 39000 },
    { id: 'roti', cat: 'makanan', name: 'Roti Gandum', gen: '400 g', unit: 'bungkus', emoji: '🍞', sell: 18000, buy: 12500 },
    { id: 'termo', cat: 'alkes', name: 'Termometer Digital', gen: 'Termometer', unit: 'pcs', emoji: '🌡️', sell: 45000, buy: 31000 },
    { id: 'masker', cat: 'alkes', name: 'Masker Medis', gen: '3 ply', unit: 'kotak 50', emoji: '😷', sell: 25000, buy: 17000 },
    { id: 'plester', cat: 'alkes', name: 'Plester Luka', gen: 'Plester', unit: 'kotak 10', emoji: '🩹', sell: 12000, buy: 8000 },
    { id: 'tensi', cat: 'alkes', name: 'Tensimeter Digital', gen: 'Alat ukur tensi', unit: 'unit', emoji: '🩺', sell: 350000, buy: 250000 },
    { id: 'sabun', cat: 'perawatan', name: 'Sabun Antiseptik', gen: '85 g', unit: 'batang', emoji: '🧼', sell: 9000, buy: 6000 },
    { id: 'sanitizer', cat: 'perawatan', name: 'Hand Sanitizer', gen: '100 ml', unit: 'botol', emoji: '🫧', sell: 22000, buy: 15000 },
    { id: 'sunscreen', cat: 'perawatan', name: 'Sunscreen SPF50', gen: '50 ml', unit: 'tube', emoji: '☀️', sell: 65000, buy: 46000 },
    { id: 'pasta', cat: 'perawatan', name: 'Pasta Gigi Herbal', gen: '120 g', unit: 'tube', emoji: '🪥', sell: 15000, buy: 10000 },
    { id: 'popok', cat: 'bayi', name: 'Popok Lembut M', gen: 'isi 30', unit: 'pak', emoji: '👶', sell: 85000, buy: 62000 },
    { id: 'telon', cat: 'bayi', name: 'Minyak Telon Hangat', gen: '60 ml', unit: 'botol', emoji: '🫙', sell: 28000, buy: 19500 },
    { id: 'bedak', cat: 'bayi', name: 'Bedak Bayi', gen: '100 g', unit: 'botol', emoji: '🍼', sell: 18000, buy: 12500 },
    { id: 'tisu', cat: 'bayi', name: 'Tisu Basah Bayi', gen: 'isi 50', unit: 'pak', emoji: '🧻', sell: 15000, buy: 10000 },
    { id: 'gkapsul', cat: 'merch', name: 'Gantungan Kapsul', gen: 'akrilik', unit: 'pcs', emoji: '🔑', sell: 15000, buy: 7000 },
    { id: 'ggigi', cat: 'merch', name: 'Gantungan Gigi Lucu', gen: 'karet', unit: 'pcs', emoji: '🦷', sell: 12000, buy: 5500 },
    { id: 'gsteto', cat: 'merch', name: 'Gantungan Stetoskop Mini', gen: 'logam', unit: 'pcs', emoji: '📿', sell: 20000, buy: 9000 },
    { id: 'botol', cat: 'merch', name: 'Botol Minum Sehat', gen: '500 ml', unit: 'pcs', emoji: '🍶', sell: 25000, buy: 14000 },
    // Obat resep (rak belakang meja apoteker) — tidak dijual bebas
    { id: 'gastrafil', cat: 'keras', name: 'Gastrafil Suspensi', gen: 'Sukralfat', unit: 'botol 100 ml', emoji: '🧴', sell: 85000, buy: 60000 },
    { id: 'g_sukral', cat: 'keras', name: 'Sukralfat Suspensi (Generik)', gen: 'Sukralfat', unit: 'botol 100 ml', emoji: '🧴', sell: 45000, buy: 30000 },
    { id: 'gastrolax', cat: 'keras', name: 'Gastrolax Sirup', gen: 'Laktulosa', unit: 'botol 60 ml', emoji: '🧴', sell: 70000, buy: 50000 },
    { id: 'amoxa', cat: 'keras', name: 'Amoxa 500', gen: 'Amoksisilin 500 mg', unit: 'strip isi 10', emoji: '💊', sell: 25000, buy: 17000 },
    { id: 'g_amox', cat: 'keras', name: 'Amoksisilin 500 (Generik)', gen: 'Amoksisilin 500 mg', unit: 'strip isi 10', emoji: '💊', sell: 8000, buy: 5000 },
    { id: 'amoxin', cat: 'keras', name: 'Amoxin Sirup Kering', gen: 'Amoksisilin 125 mg/5 ml', unit: 'botol', emoji: '🧴', sell: 30000, buy: 20000 },
    { id: 'tensiva', cat: 'keras', name: 'Tensiva 5', gen: 'Amlodipin 5 mg', unit: 'strip isi 10', emoji: '💊', sell: 35000, buy: 24000 },
    { id: 'g_amlo', cat: 'keras', name: 'Amlodipin 5 (Generik)', gen: 'Amlodipin 5 mg', unit: 'strip isi 10', emoji: '💊', sell: 6000, buy: 3500 },
    { id: 'tenzym', cat: 'keras', name: 'Tenzym Tablet', gen: 'Enzim pencernaan', unit: 'strip isi 10', emoji: '💊', sell: 30000, buy: 20000 },
    { id: 'glukomin', cat: 'keras', name: 'Glukomin 500', gen: 'Metformin 500 mg', unit: 'strip isi 10', emoji: '💊', sell: 20000, buy: 13000 },
    { id: 'g_metf', cat: 'keras', name: 'Metformin 500 (Generik)', gen: 'Metformin 500 mg', unit: 'strip isi 10', emoji: '💊', sell: 6000, buy: 3500 },
    { id: 'omezol', cat: 'keras', name: 'Omezol 20', gen: 'Omeprazol 20 mg', unit: 'strip isi 10', emoji: '💊', sell: 45000, buy: 31000 },
    { id: 'g_omep', cat: 'keras', name: 'Omeprazol 20 (Generik)', gen: 'Omeprazol 20 mg', unit: 'strip isi 10', emoji: '💊', sell: 12000, buy: 7500 },
    { id: 'dermakor', cat: 'keras', name: 'Dermakor Krim', gen: 'Hidrokortison krim', unit: 'tube 5 g', emoji: '🧴', sell: 35000, buy: 24000 },
    { id: 'dermalax', cat: 'keras', name: 'Dermalax Tablet', gen: 'Bisakodil (fiktif)', unit: 'strip isi 10', emoji: '💊', sell: 15000, buy: 10000 },
    { id: 'inhafresh', cat: 'keras', name: 'Inhafresh Inhaler', gen: 'Salbutamol inhaler', unit: 'pcs', emoji: '🌬️', sell: 95000, buy: 68000 },
    { id: 'alerdin', cat: 'keras', name: 'Alerdin 10', gen: 'Setirizin 10 mg', unit: 'strip isi 10', emoji: '💊', sell: 18000, buy: 12000 }
  ],

  // RESEP. ok = produk yang benar (merek atau generiknya). qty = jumlah satuan jual (strip/botol).
  prescriptions: [
    { r: 'Gastrafil susp. fl I', s: 'S 3 dd 1 cth a.c.', ok: ['gastrafil', 'g_sukral'], qty: 1, lasa: 'gastrolax', rule: '3x sehari 1 sendok teh, SEBELUM makan, kocok dahulu', wrong: ['3x sehari 1 sendok teh, SESUDAH makan', '1x sehari 3 sendok teh, sebelum tidur'] },
    { r: 'Amoxa 500 mg No. XX', s: 'S 3 dd 1 caps p.c. (habiskan)', ok: ['amoxa', 'g_amox'], qty: 2, lasa: 'amoxin', rule: '3x sehari 1 kapsul SESUDAH makan, DIHABISKAN', wrong: ['3x sehari 1 kapsul, berhenti jika sudah enak', '1x sehari 3 kapsul sekaligus'] },
    { r: 'Paracel syr. fl I', s: 'S 3 dd 1 cth p.r.n. (demam)', ok: ['paracelsyr'], qty: 1, lasa: 'paracel', rule: '3x sehari 1 sendok teh, BILA PERLU saat demam', wrong: ['3x sehari 1 sendok makan, rutin terus', '1x sehari 1 sendok teh pagi'] },
    { r: 'Tensiva 5 mg No. XXX', s: 'S 1 dd 1 tab', ok: ['tensiva', 'g_amlo'], qty: 3, lasa: 'tenzym', rule: '1x sehari 1 tablet, rutin di jam yang sama', wrong: ['3x sehari 1 tablet sesudah makan', '1 tablet hanya bila pusing'] },
    { r: 'Glukomin 500 mg No. XXX', s: 'S 2 dd 1 tab p.c.', ok: ['glukomin', 'g_metf'], qty: 3, lasa: 'gastrolax', rule: '2x sehari 1 tablet SESUDAH makan', wrong: ['2x sehari 1 tablet saat perut kosong', '1x sehari 2 tablet malam'] },
    { r: 'Alerdin 10 mg No. X', s: 'S 1 dd 1 tab h.s.', ok: ['alerdin'], qty: 1, lasa: 'amoxa', rule: '1x sehari 1 tablet MALAM sebelum tidur', wrong: ['3x sehari 1 tablet sebelum makan', '1x sehari 1 tablet pagi hari'] },
    { r: 'Omezol 20 mg No. X', s: 'S 1 dd 1 caps a.c. (pagi)', ok: ['omezol', 'g_omep'], qty: 1, lasa: 'omegol', rule: '1x sehari 1 kapsul SEBELUM makan pagi', wrong: ['1x sehari 1 kapsul sesudah makan malam', '3x sehari 1 kapsul'] },
    { r: 'Dermakor cream tube I', s: 'S u.e. 2 dd (oles tipis)', ok: ['dermakor'], qty: 1, lasa: 'dermalax', rule: 'Oles tipis 2x sehari — PEMAKAIAN LUAR', wrong: ['Diminum 2x sehari 1 sendok', 'Oles tebal tiap jam'] },
    { r: 'Inhafresh inhaler I', s: 'S p.r.n. 1–2 puff (sesak)', ok: ['inhafresh'], qty: 1, lasa: 'alerdin', rule: '1–2 semprot BILA SESAK, sesuai petunjuk dokter', wrong: ['Disemprot ke hidung 3x sehari', 'Ditelan 2 tablet bila sesak'] }
  ],
  abbreviations: [
    ['R/', 'Recipe = ambillah'], ['S', 'Signa = aturan pakai'], ['dd', 'kali sehari (3 dd 1 = 3x sehari 1)'],
    ['a.c.', 'sebelum makan'], ['p.c.', 'sesudah makan'], ['h.s.', 'sebelum tidur'], ['p.r.n.', 'bila perlu'],
    ['cth', 'sendok teh (5 ml)'], ['u.e.', 'pemakaian luar'], ['fl', 'botol'],
    ['No. X', '10 → 1 strip isi 10'], ['No. XX', '20 → 2 strip'], ['No. XXX', '30 → 3 strip']
  ],

  // SWAMEDIKASI. need = daftar slot; tiap slot boleh salah satu id. need null = harus RUJUK.
  complaints: [
    { who: 'Mas Dimas, 28 th', look: 'mahasiswa', text: 'Kak, aku demam ringan sama pusing sejak tadi pagi. Nggak ada keluhan lain.', need: [['paracel', 'flubat']], tag: 'flu', explain: 'Demam ringan & pusing pada dewasa tanpa tanda bahaya: penurun panas bebas + istirahat & minum cukup. Ke dokter bila >3 hari.' },
    { who: 'Bu Rina, 40 th', look: 'ibu_hijab', text: 'Lambungku perih, kembung, tadi telat makan siang.', need: [['maggel']], explain: 'Maag ringan karena telat makan: antasida, makan teratur. Rujuk bila BAB hitam atau muntah darah.' },
    { who: 'Pak Joko, 45 th', look: 'bapak_kantor', text: 'Saya mencret 3x hari ini, masih bisa makan minum.', need: [['orasol']], explain: 'Diare ringan dewasa: utamakan cairan (oralit) agar tidak dehidrasi. Rujuk bila berdarah, demam tinggi, atau lemas berat.' },
    { who: 'Kak Sari, 30 th', look: 'ibu_hijab', text: 'Batuk berdahak 2 hari, nggak sesak, nggak demam.', need: [['ekspekto']], tag: 'flu', explain: 'Batuk berdahak ringan: pengencer dahak + banyak minum air hangat. Rujuk bila >2 minggu, sesak, atau batuk darah.' },
    { who: 'Mas Bayu, 25 th', look: 'pemuda', text: 'Kehujanan kemarin, sekarang pilek bersin-bersin, badan agak meriang.', need: [['flubat']], tag: 'flu', explain: 'Flu ringan dewasa: obat flu bebas, istirahat, minum hangat. Perhatikan peringatan kantuk pada kemasan.' },
    { who: 'Pak Andi, 33 th', look: 'bapak_kantor', text: 'Jari saya kegores pisau pas masak, lecet kecil aja. Perlu apa ya?', need: [['povidin'], ['plester']], explain: 'Luka lecet kecil: bersihkan, beri antiseptik, lalu tutup plester. Rujuk bila luka dalam/kotor berat.' },
    { who: 'Kak Tia, 22 th', look: 'mahasiswa', text: 'Sariawan di bibir dalam, perih buat makan.', need: [['oralin', 'vitace']], explain: 'Sariawan ringan: gel sariawan atau vitamin C, jaga kebersihan mulut. Rujuk bila >2 minggu.' },
    { who: 'Bu Endang, 38 th', look: 'ibu_hijab', text: 'Musim hujan gini anak-anak gampang sakit, mau vitamin buat jaga daya tahan sekeluarga.', need: [['vitace', 'zinko']], tag: 'flu', explain: 'Vitamin C/zinc boleh untuk menjaga daya tahan; tetap utamakan makan bergizi & tidur cukup.' },
    { who: 'Mas Raka, 27 th', look: 'pemuda', text: 'Habis futsal, haus banget & lemes dikit, keringetan.', need: [['isotonik', 'air']], tag: 'panas', explain: 'Setelah olahraga: ganti cairan dengan air/isotonik. Rujuk bila pingsan atau kram berat.' },
    { who: 'Bu Wulan (anak 7 th)', look: 'ibu_hijab', text: 'Anakku demam ringan baru tadi siang, masih aktif main dan mau makan.', need: [['paracelsyr']], tag: 'flu', explain: 'Demam ringan anak yang masih aktif: penurun panas sirup anak sesuai takaran pada kemasan/umur. Rujuk bila >3 hari atau ada tanda bahaya.' },
    { who: 'Bu Yuni, 26 th', look: 'ibu_bayi', text: 'Bayiku umur 3 minggu pilek, hidungnya mampet. Ada obat pilek buat dia?', need: null, redflag: true, tag: 'flu', explain: 'Bayi baru lahir TIDAK boleh diberi obat pilek/flu tanpa dokter. Sarankan periksa ke dokter.' },
    { who: 'Bu Lestari, hamil 7 bln', look: 'hamil', text: 'Aku mual muntah terus dari kemarin, nggak bisa makan minum, lemes banget.', need: null, redflag: true, explain: 'Ibu hamil dengan muntah terus & lemas berisiko dehidrasi. Harus segera ke dokter/bidan.' },
    { who: 'Bu Maya, hamil 3 bln', look: 'hamil', text: 'Mau beli obat jerawat yang paling ampuh dong, yang diminum.', need: null, redflag: true, explain: 'Beberapa obat jerawat minum berbahaya bagi janin. Ibu hamil harus konsultasi dokter dulu.' },
    { who: 'Pak Hendra, 58 th', look: 'kakek', text: 'Dada saya nyeri kayak ditekan, menjalar ke lengan kiri, keringat dingin…', need: null, redflag: true, explain: 'TANDA BAHAYA: nyeri dada menjalar + keringat dingin bisa serangan jantung. Segera ke IGD.' },
    { who: 'Mbak Nita, 35 th', look: 'ibu_hijab', text: 'Kepalaku tiba-tiba sakit hebat banget, paling parah seumur hidup, sampai muntah.', need: null, redflag: true, explain: 'TANDA BAHAYA: sakit kepala hebat mendadak + muntah perlu pemeriksaan dokter segera (IGD).' },
    { who: 'Bu Wati (anak 6 th)', look: 'ibu_hijab', text: 'Anakku demam tinggi sudah 4 hari, muncul bintik merah di kulit.', need: null, redflag: true, tag: 'flu', explain: 'Demam tinggi beberapa hari + bintik merah pada anak perlu diperiksa dokter (cek kemungkinan DBD).' },
    { who: 'Pak Budi, 50 th', look: 'bapak_kantor', text: 'Saya BAB hitam kayak aspal sejak kemarin, badan lemas.', need: null, redflag: true, explain: 'TANDA BAHAYA: BAB hitam bisa tanda perdarahan saluran cerna. Segera ke dokter/IGD.' },
    { who: 'Mas Rudi, 24 th', look: 'pemuda', text: 'Kak, minta antibiotik dong buat flu, biar cepet sembuh.', need: null, redflag: false, tag: 'flu', explain: 'Antibiotik obat keras, wajib resep dokter, dan tidak untuk flu biasa (virus). Tolak sopan & sarankan ke dokter.' }
  ],

  themes: [
    { id: 'standar', name: 'Standar Putih', floor1: '#f7fafa', floor2: '#eef3f3', wall: '#d9efe7', accent: '#0b7a5a', price: 0 },
    { id: 'mint', name: 'Mint Segar', floor1: '#f0faf5', floor2: '#e0f3ea', wall: '#a8e0ca', accent: '#088a63', price: 1500000 },
    { id: 'kayu', name: 'Kayu Hangat', floor1: '#f1dfc4', floor2: '#e6cfae', wall: '#f6ead7', accent: '#8a5a2b', price: 3500000 },
    { id: 'ocean', name: 'Ocean Biru', floor1: '#eaf4fe', floor2: '#d7e9fb', wall: '#9ccbf3', accent: '#1565c0', price: 8000000, diamonds: 60 },
    { id: 'royal', name: 'Royal Emas', floor1: '#fdf7e6', floor2: '#f5e8c2', wall: '#ecd081', accent: '#8d6e00', price: 15000000, diamonds: 120 }
  ],
  vehicles: [
    { id: 'sepeda', name: 'Sepeda Kurir', emoji: '🚲', price: 1200000, orders: 1, time: 20, bonus: 1.10, fee: 5000 },
    { id: 'motor', name: 'Motor Antar', emoji: '🛵', price: 4500000, diamonds: 50, orders: 2, time: 14, bonus: 1.15, fee: 10000 },
    { id: 'van', name: 'Van Apotek', emoji: '🚐', price: 15000000, diamonds: 150, orders: 4, time: 10, bonus: 1.20, fee: 15000 }
  ],
  diamondPackages: [
    { id: 'p60', diamonds: 60, price: 'Rp15.000', label: 'Kantong Permata' },
    { id: 'p330', diamonds: 330, price: 'Rp69.000', label: 'Kotak Permata', tag: '+10% bonus' },
    { id: 'p700', diamonds: 700, price: 'Rp139.000', label: 'Peti Permata', tag: '+17% bonus' },
    { id: 'starter', diamonds: 150, price: 'Rp29.000', label: 'Paket Pemula', tag: '+Rp500.000 modal', cash: 500000, once: true }
  ],
  reviews: {
    5: ['Pelayanannya cepat & ramah!', 'Apotekernya teliti jelasin aturan pakai 👍', 'Lengkap, kayak supermarket!', 'Tokonya bersih dan terang.'],
    4: ['Lumayan cepat, harga oke.', 'Produknya lengkap.', 'Mantap, nanti balik lagi.'],
    3: ['Agak antre, tapi oke.', 'Biasa aja.'],
    2: ['Antre lama banget.', 'Barang yang dicari habis.'],
    1: ['Dapat barang KEDALUWARSA! 😡', 'Obatnya salah, bahaya!', 'Ditinggal nunggu lama, kecewa.']
  }
};

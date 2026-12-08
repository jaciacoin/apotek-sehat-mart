// Data game "Apotek Sehat Mart" — semua merek FIKTIF. Bukan acuan medis.
window.GAME_DATA = {
  categories: [
    { id: 'obat', name: 'Obat Bebas', emoji: '💊', color: '#e8f6ef' },
    { id: 'vitamin', name: 'Vitamin & Suplemen', emoji: '🍊', color: '#fff3dc' },
    { id: 'minuman', name: 'Minuman Sehat', emoji: '🥤', color: '#e3f1ff' },
    { id: 'makanan', name: 'Makanan Sehat', emoji: '🥣', color: '#fdeee4' },
    { id: 'alkes', name: 'Alat Kesehatan', emoji: '🩺', color: '#eef0ff' },
    { id: 'perawatan', name: 'Perawatan Tubuh', emoji: '🧼', color: '#f2fbe6' },
    { id: 'bayi', name: 'Ibu & Bayi', emoji: '🍼', color: '#ffeef5' },
    { id: 'merch', name: 'Pernak-pernik Sehat', emoji: '🔑', color: '#f5ecff' }
  ],
  // Urutan kategori yang terbuka saat rak bertambah (rak 1..10)
  shelfOrder: ['obat', 'vitamin', 'minuman', 'makanan', 'alkes', 'perawatan', 'bayi', 'merch', 'obat', 'vitamin'],
  products: [
    { id: 'paracel', cat: 'obat', name: 'Paracel Tablet', emoji: '💊', buy: 5, sell: 8 },
    { id: 'maggel', cat: 'obat', name: 'MagGel Suspensi', emoji: '🧴', buy: 8, sell: 13 },
    { id: 'orasol', cat: 'obat', name: 'OraSol Oralit', emoji: '🧂', buy: 3, sell: 5 },
    { id: 'ekspekto', cat: 'obat', name: 'Ekspekto Sirup', emoji: '🍯', buy: 10, sell: 16 },
    { id: 'vitace', cat: 'vitamin', name: 'VitaCe 1000', emoji: '🍊', buy: 8, sell: 14 },
    { id: 'zinko', cat: 'vitamin', name: 'ZinkoPlus', emoji: '💠', buy: 9, sell: 15 },
    { id: 'multikids', cat: 'vitamin', name: 'Multivita Kids', emoji: '🍬', buy: 12, sell: 19 },
    { id: 'omega', cat: 'vitamin', name: 'Omega Ikan', emoji: '🐟', buy: 20, sell: 32 },
    { id: 'air', cat: 'minuman', name: 'Air Mineral Jernih', emoji: '💧', buy: 2, sell: 4 },
    { id: 'isotonik', cat: 'minuman', name: 'Isotonik Segar', emoji: '🥤', buy: 5, sell: 8 },
    { id: 'kedelai', cat: 'minuman', name: 'Susu Kedelai', emoji: '🥛', buy: 6, sell: 10 },
    { id: 'tehherbal', cat: 'minuman', name: 'Teh Herbal', emoji: '🍵', buy: 7, sell: 12 },
    { id: 'granola', cat: 'makanan', name: 'Granola Sehat', emoji: '🥣', buy: 15, sell: 24 },
    { id: 'oat', cat: 'makanan', name: 'Oat Kilat', emoji: '🌾', buy: 12, sell: 19 },
    { id: 'almond', cat: 'makanan', name: 'Kacang Almond', emoji: '🥜', buy: 18, sell: 28 },
    { id: 'roti', cat: 'makanan', name: 'Roti Gandum', emoji: '🍞', buy: 10, sell: 16 },
    { id: 'termo', cat: 'alkes', name: 'Termometer Digital', emoji: '🌡️', buy: 25, sell: 40 },
    { id: 'masker', cat: 'alkes', name: 'Masker Medis', emoji: '😷', buy: 8, sell: 13 },
    { id: 'plester', cat: 'alkes', name: 'Plester Luka', emoji: '🩹', buy: 4, sell: 7 },
    { id: 'tensi', cat: 'alkes', name: 'Tensimeter Mini', emoji: '🩺', buy: 120, sell: 180 },
    { id: 'sabun', cat: 'perawatan', name: 'Sabun Antiseptik', emoji: '🧼', buy: 6, sell: 10 },
    { id: 'sanitizer', cat: 'perawatan', name: 'Hand Sanitizer', emoji: '🫧', buy: 9, sell: 15 },
    { id: 'sunscreen', cat: 'perawatan', name: 'Sunscreen SPF50', emoji: '☀️', buy: 30, sell: 48 },
    { id: 'pasta', cat: 'perawatan', name: 'Pasta Gigi Herbal', emoji: '🪥', buy: 8, sell: 13 },
    { id: 'popok', cat: 'bayi', name: 'Popok Lembut', emoji: '👶', buy: 30, sell: 45 },
    { id: 'telon', cat: 'bayi', name: 'Minyak Telon Hangat', emoji: '🫙', buy: 12, sell: 19 },
    { id: 'bedak', cat: 'bayi', name: 'Bedak Bayi', emoji: '🍼', buy: 10, sell: 16 },
    { id: 'tisu', cat: 'bayi', name: 'Tisu Basah', emoji: '🧻', buy: 8, sell: 13 },
    { id: 'gkapsul', cat: 'merch', name: 'Gantungan Kapsul', emoji: '🔑', buy: 5, sell: 12 },
    { id: 'ggigi', cat: 'merch', name: 'Gantungan Gigi Lucu', emoji: '🦷', buy: 5, sell: 12 },
    { id: 'stiker', cat: 'merch', name: 'Stiker Hidup Sehat', emoji: '⭐', buy: 2, sell: 5 },
    { id: 'botol', cat: 'merch', name: 'Botol Minum Sehat', emoji: '🍶', buy: 20, sell: 35 }
  ],

  // RESEP: pilih obat yang benar + etiket aturan pakai yang benar.
  // generic = padanan generik (boleh diganti dengan persetujuan pasien/dokter).
  // lasa = obat "mirip nama" pengecoh (Look-Alike Sound-Alike).
  prescriptions: [
    { brand: 'Gastrafil Suspensi', generic: 'Sukralfat Suspensi', lasa: 'Gastrolax Sirup (Laktulosa)', r: 'Gastrafil susp. fl I', s: 'S 3 dd 1 cth a.c.', rule: '3x sehari 1 sendok teh, SEBELUM makan, kocok dahulu', wrong: ['3x sehari 1 sendok teh, SESUDAH makan', '1x sehari 3 sendok teh, sebelum tidur'], price: 45 },
    { brand: 'Amoxa 500 Kapsul', generic: 'Amoksisilin 500 mg Kapsul', lasa: 'Amoxan Krim (Fiktif)', r: 'Amoxa 500 No. XV', s: 'S 3 dd 1 caps p.c. (habiskan)', rule: '3x sehari 1 kapsul SESUDAH makan, DIHABISKAN', wrong: ['3x sehari 1 kapsul, berhenti jika sudah enak', '1x sehari 3 kapsul sekaligus'], price: 40 },
    { brand: 'Paracel Sirup', generic: 'Parasetamol Sirup', lasa: 'Paraxin Tetes Telinga', r: 'Paracel syr. fl I', s: 'S 3 dd 1 cth p.r.n. (demam)', rule: '3x sehari 1 sendok teh, BILA PERLU saat demam', wrong: ['3x sehari 1 sendok makan, rutin terus', '1x sehari 1 sendok teh pagi'], price: 30 },
    { brand: 'Tensiva 5 Tablet', generic: 'Amlodipin 5 mg Tablet', lasa: 'Tenzyme Tablet (Enzim)', r: 'Tensiva 5 mg No. XXX', s: 'S 1 dd 1 tab', rule: '1x sehari 1 tablet, rutin di jam yang sama', wrong: ['3x sehari 1 tablet sesudah makan', '1 tablet hanya bila pusing'], price: 50 },
    { brand: 'Glukomin 500 Tablet', generic: 'Metformin 500 mg Tablet', lasa: 'Glukosaid Serbuk (Fiktif)', r: 'Glukomin 500 No. LX', s: 'S 2 dd 1 tab p.c.', rule: '2x sehari 1 tablet SESUDAH makan', wrong: ['2x sehari 1 tablet saat perut kosong', '1x sehari 2 tablet malam'], price: 48 },
    { brand: 'Alerdin 10 Tablet', generic: 'Setirizin 10 mg Tablet', lasa: 'Alergol Salep Mata (Fiktif)', r: 'Alerdin 10 mg No. X', s: 'S 1 dd 1 tab h.s.', rule: '1x sehari 1 tablet MALAM sebelum tidur', wrong: ['3x sehari 1 tablet sebelum makan', '1x sehari 1 tablet pagi hari'], price: 28 },
    { brand: 'Omezol 20 Kapsul', generic: 'Omeprazol 20 mg Kapsul', lasa: 'Omegol Kapsul (Minyak Ikan)', r: 'Omezol 20 mg No. XIV', s: 'S 1 dd 1 caps a.c. (pagi)', rule: '1x sehari 1 kapsul SEBELUM makan pagi', wrong: ['1x sehari 1 kapsul sesudah makan malam', '3x sehari 1 kapsul'], price: 42 },
    { brand: 'Dermakor Krim', generic: 'Hidrokortison Krim', lasa: 'Dermalax Tablet (Fiktif)', r: 'Dermakor cream tube I', s: 'S u.e. 2 dd (oles tipis)', rule: 'Oles tipis 2x sehari — PEMAKAIAN LUAR', wrong: ['Diminum 2x sehari 1 sendok', 'Oles tebal tiap jam'], price: 35 },
    { brand: 'Inhafresh Inhaler', generic: 'Salbutamol Inhaler', lasa: 'Inhamint Permen Pelega', r: 'Inhafresh inhaler I', s: 'S p.r.n. 1–2 puff (sesak)', rule: '1–2 semprot BILA SESAK, sesuai petunjuk dokter', wrong: ['Disemprot ke hidung 3x sehari', 'Ditelan 2 tablet bila sesak'], price: 60 }
  ],
  abbreviations: [
    ['R/', 'Recipe = ambillah'], ['S', 'Signa = tandai / aturan pakai'], ['dd', 'kali sehari (3 dd 1 = 3x sehari 1)'],
    ['a.c.', 'sebelum makan'], ['p.c.', 'sesudah makan'], ['h.s.', 'sebelum tidur'], ['p.r.n.', 'bila perlu'],
    ['cth', 'sendok teh (5 ml)'], ['C', 'sendok makan (15 ml)'], ['u.e.', 'pemakaian luar'], ['fl', 'botol'], ['No. XV', 'jumlah 15']
  ],

  // SWAMEDIKASI: pilih produk bebas yang tepat, atau "Rujuk ke dokter" untuk kasus berisiko.
  complaints: [
    { who: 'Mas Dimas, 28 th', face: '🧑', text: 'Kak, aku demam ringan sama pusing sejak tadi pagi. Nggak ada keluhan lain.', options: ['Paracel Tablet (parasetamol)', 'MagGel Suspensi (antasida)', 'Teh Herbal'], answer: 0, price: 18, explain: 'Demam ringan & pusing pada dewasa tanpa tanda bahaya: penurun panas bebas + istirahat & minum cukup. Ke dokter bila >3 hari.' },
    { who: 'Bu Rina, 40 th', face: '👩', text: 'Lambungku perih, kembung, tadi telat makan siang.', options: ['MagGel Suspensi (antasida)', 'Paracel Tablet', 'Isotonik Segar'], answer: 0, price: 20, explain: 'Maag ringan karena telat makan: antasida, makan teratur. Rujuk bila BAB hitam atau muntah darah.' },
    { who: 'Pak Joko, 45 th', face: '👨', text: 'Saya mencret 3x hari ini, masih bisa makan minum.', options: ['OraSol Oralit', 'Ekspekto Sirup', 'Granola Sehat'], answer: 0, price: 15, explain: 'Diare ringan dewasa: utamakan cairan (oralit) agar tidak dehidrasi. Rujuk bila berdarah, demam tinggi, atau lemas berat.' },
    { who: 'Kak Sari, 30 th', face: '👩', text: 'Batuk berdahak 2 hari, nggak sesak, nggak demam.', options: ['Ekspekto Sirup (pengencer dahak)', 'Alerdin Tablet', 'Sunscreen SPF50'], answer: 0, price: 22, explain: 'Batuk berdahak ringan: pengencer dahak + banyak minum air hangat. Rujuk bila >2 minggu, sesak, atau batuk darah.' },
    { who: 'Pak Andi, 33 th', face: '👨', text: 'Jari saya kegores pisau dikit pas masak, lecet kecil aja.', options: ['Plester Luka + Sabun Antiseptik', 'Paracel Tablet', 'Minyak Telon'], answer: 0, price: 17, explain: 'Luka lecet kecil: cuci bersih, lalu tutup plester. Rujuk bila luka dalam, kotor berat, atau perdarahan tidak berhenti.' },
    { who: 'Bu Yuni, 26 th', face: '👩‍🍼', text: 'Bayiku umur 3 minggu pilek, hidungnya mampet. Ada obat pilek tetes buat dia?', options: ['Obat pilek dekongestan tetes', 'Ekspekto Sirup', 'Minyak Telon diminum'], answer: -1, redflag: true, explain: 'Bayi baru lahir (neonatus) TIDAK boleh diberi obat pilek/dekongestan tanpa dokter. Sarankan periksa ke dokter; bersihkan hidung pelan dengan salin sesuai arahan tenaga kesehatan.' },
    { who: 'Bu Lestari, hamil 7 bln', face: '🤰', text: 'Aku mual muntah terus dari kemarin, nggak bisa makan minum, lemes banget.', options: ['Isotonik Segar', 'MagGel Suspensi', 'Teh Herbal'], answer: -1, redflag: true, explain: 'Ibu hamil dengan muntah terus, tidak bisa makan/minum dan lemas berisiko dehidrasi. Harus segera ke dokter/bidan.' },
    { who: 'Bu Maya, hamil 3 bln', face: '🤰', text: 'Mau beli obat jerawat yang paling ampuh dong, yang diminum.', options: ['Obat jerawat minum paling kuat', 'VitaCe 1000', 'Sabun Antiseptik'], answer: -1, redflag: true, explain: 'Beberapa obat jerawat minum berbahaya bagi janin. Ibu hamil sebaiknya konsultasi ke dokter dulu, jangan pilih sendiri.' },
    { who: 'Pak Hendra, 55 th', face: '👴', text: 'Dada saya nyeri kayak ditekan, menjalar ke lengan kiri, keringat dingin…', options: ['MagGel Suspensi (kira maag)', 'Paracel Tablet', 'Minyak Telon'], answer: -1, redflag: true, explain: 'TANDA BAHAYA: nyeri dada menjalar + keringat dingin bisa serangan jantung. Segera ke IGD, jangan ditunda dengan obat bebas.' },
    { who: 'Mbak Nita, 35 th', face: '👩', text: 'Kepalaku tiba-tiba sakit hebat banget, paling parah seumur hidup, sampai muntah.', options: ['Paracel Tablet', 'Teh Herbal', 'Masker Medis'], answer: -1, redflag: true, explain: 'TANDA BAHAYA: sakit kepala hebat mendadak disertai muntah perlu pemeriksaan dokter segera (IGD).' },
    { who: 'Bu Wati (anak 6 th)', face: '👩', text: 'Anakku demam tinggi sudah 4 hari, muncul bintik merah di kulit.', options: ['Paracel Sirup saja', 'Multivita Kids', 'Isotonik Segar'], answer: -1, redflag: true, explain: 'Demam tinggi beberapa hari + bintik merah pada anak perlu diperiksa dokter (cek kemungkinan DBD, dll).' },
    { who: 'Mas Rudi, 24 th', face: '🧑', text: 'Kak, minta antibiotik dong buat flu, biar cepet sembuh.', options: ['Amoxa 500 Kapsul', 'VitaCe 1000', 'Ekspekto Sirup'], answer: -1, redflag: false, explain: 'Antibiotik adalah obat keras, wajib resep dokter, dan tidak untuk flu biasa (virus). Tolak dengan sopan dan sarankan ke dokter bila perlu.' },
    { who: 'Kak Tia, 22 th', face: '👩', text: 'Sariawan di bibir dalam, perih buat makan.', options: ['VitaCe 1000 + banyak minum air', 'Amoxa 500 Kapsul', 'Tensimeter Mini'], answer: 0, price: 16, explain: 'Sariawan ringan: jaga kebersihan mulut, cukup cairan & vitamin C. Rujuk bila >2 minggu atau sangat banyak.' },
    { who: 'Pak Budi, 50 th', face: '👨', text: 'Saya BAB hitam kayak aspal sejak kemarin, badan lemas.', options: ['MagGel Suspensi', 'OraSol Oralit', 'Roti Gandum'], answer: -1, redflag: true, explain: 'TANDA BAHAYA: BAB hitam bisa tanda perdarahan saluran cerna. Segera ke dokter/IGD.' }
  ],

  themes: [
    { id: 'standar', name: 'Standar Putih', floor1: '#eef2f3', floor2: '#e2e8ea', wall: '#cfe9e0', accent: '#0b7a5a', coins: 0 },
    { id: 'mint', name: 'Mint Segar', floor1: '#e4f7ef', floor2: '#d2efe2', wall: '#9fdcc4', accent: '#088a63', coins: 800 },
    { id: 'kayu', name: 'Kayu Hangat', floor1: '#e9d3b4', floor2: '#dcc19c', wall: '#f3e4cc', accent: '#8a5a2b', coins: 1500 },
    { id: 'ocean', name: 'Ocean Biru', floor1: '#dceefe', floor2: '#c7e2fb', wall: '#8fc4f0', accent: '#1565c0', diamonds: 60, coins: 4000 },
    { id: 'royal', name: 'Royal Emas', floor1: '#fbf3dc', floor2: '#f1e2b5', wall: '#e7c56a', accent: '#8d6e00', diamonds: 120, coins: 8000 }
  ],
  vehicles: [
    { id: 'sepeda', name: 'Sepeda Kurir', emoji: '🚲', coins: 600, orders: 1, time: 20, bonus: 1.15 },
    { id: 'motor', name: 'Motor Antar', emoji: '🛵', coins: 2000, diamonds: 50, orders: 2, time: 14, bonus: 1.25 },
    { id: 'van', name: 'Van Apotek', emoji: '🚐', coins: 6000, diamonds: 150, orders: 4, time: 10, bonus: 1.4 }
  ],
  diamondPackages: [
    { id: 'p60', diamonds: 60, price: 'Rp15.000', label: 'Kantong Permata' },
    { id: 'p330', diamonds: 330, price: 'Rp69.000', label: 'Kotak Permata', tag: '+10% bonus' },
    { id: 'p700', diamonds: 700, price: 'Rp139.000', label: 'Peti Permata', tag: '+17% bonus' },
    { id: 'starter', diamonds: 150, price: 'Rp29.000', label: 'Paket Pemula', tag: '+1000 koin', coins: 1000, once: true }
  ]
};

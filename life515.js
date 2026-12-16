// Apotek Sehat Mart v5.15 — KARIER BOS APOTEK + Gaya Hidup v2 (Kebun, Mancing, Liburan, Dekor).
// Hiburan/edukasi, bukan acuan medis. Semua merek fiktif. Kas & XP saja (tanpa 💎). Butuh window.J515 dari game.js.
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const J = () => window.J515;
const rnd = (a, b) => a + Math.random() * (b - a), pickW = arr => { let x = Math.random() * arr.reduce((a, o) => a + o.w, 0); for (const o of arr) { x -= o.w; if (x <= 0) return o; } return arr[arr.length - 1]; };
const RAR = [{ n: 'Biasa', c: '#78909c' }, { n: 'Langka', c: '#1e88e5' }, { n: 'Epik', c: '#8e24aa' }, { n: 'Legenda', c: '#ff8f00' }];
// ===================== DATA =====================
const CAST = { // tokoh berulang
  ratna: { n: 'Bu Ratna', r: 'Mentor apoteker senior', ic: '👩‍⚕️', c: '#00897b' },
  darto: { n: 'Pak Darto', r: 'Pemancing kawakan', ic: '🎣', c: '#1565c0' },
  sari: { n: 'Mbak Sari', r: 'Petani rempah', ic: '🌿', c: '#558b2f' },
  rani: { n: 'Rani', r: 'Travel vlogger', ic: '📸', c: '#d81b60' },
  hendra: { n: 'Koh Hendra', r: 'Pengusaha & sahabat', ic: '💼', c: '#5d4037' }
};
const CH = [ // bab karier: tujuan memakai toko + aktivitas
  { id: 1, t: 'Apotek Kecil, Mimpi Besar', who: 'ratna', ic: '🏪',
    intro: ['Selamat datang, Bos! Apotek ini masih kecil, tapi pelanggan setia lahir dari pelayanan yang ramah.', 'Oh iya, di belakang ada lahan kosong. Mbak Sari mau bantu kita tanam rempah. Nanti hasilnya bisa diracik jadi jamu rumahan!'],
    done: 'Hebat! Toko mulai ramai, kebun mulai hijau. Pak Darto titip salam, katanya kolam dekat rumahmu banyak ikannya…',
    goals: [['served', 20], ['harvest', 2], ['level', 2]], cash: 500000, xp: 40, unlock: ['mancing'], ul: '🎣 Memancing (Kolam)' },
  { id: 2, t: 'Langganan Pertama', who: 'darto', ic: '🎣',
    intro: ['Heh, Bos muda! Mancing itu soal sabar, sama kayak melayani pelanggan.', 'Tangkap 5 ikan, terus coba racik jamu dari kebunmu. Jamu buatan sendiri bisa dijual di rak Herbal & Jamu, lho!'],
    done: 'Mantap! Rani si travel vlogger dengar soal jamumu. Katanya mau ajak kamu jalan-jalan sambil bikin konten!',
    goals: [['served', 80], ['fish', 5], ['craft', 1]], cash: 1500000, xp: 80, unlock: ['liburan', 'sungai'], ul: '🏖️ Liburan + 🏞️ Spot Sungai' },
  { id: 3, t: 'Nama Mulai Dikenal', who: 'rani', ic: '📸',
    intro: ['Haii Bos! Followers-ku penasaran sama apotek yang jual jamu kebun sendiri 😍', 'Yuk liburan bareng! Sambil itu, naikkan level toko dan jaga rating, biar videoku makin viral.'],
    done: 'Videonya meledak! Koh Hendra langsung telepon, katanya mau ngobrol soal bisnis…',
    goals: [['level', 5], ['rating', 4.2], ['trip', 1], ['jamu', 12]], cash: 4000000, xp: 150, unlock: ['dekor', 'rumahkaca'], ul: '🛋️ Dekor Kantor & Rumah + 🏡 Rumah Kaca' },
  { id: 4, t: 'Cabang Pertama', who: 'hendra', ic: '🏬',
    intro: ['Bos, saya lihat potensimu. Satu toko itu awal, bukan akhir.', 'Buka cabang, rapikan kantor biar tamu bisnis betah, dan ikut turnamen mancing mingguan. Relasi itu penting!'],
    done: 'Cabang jalan, kantor keren, nama di turnamen pun dikenal. Pak Darto bilang ada spot laut yang menantang…',
    goals: [['stores', 2], ['decor', 4], ['tourney', 5]], cash: 10000000, xp: 300, unlock: ['laut'], ul: '🌊 Spot Laut' },
  { id: 5, t: 'Juragan Regional', who: 'darto', ic: '🌊',
    intro: ['Laut itu luas, Bos. Ikan langkanya juga galak!', 'Tunjukkan kamu juragan sejati: 3 toko, 3 ikan langka, dan satu set dekor lengkap.'],
    done: 'Luar biasa! Mbak Sari menemukan danau di pegunungan. Konon ada ikan legenda yang muncul saat kabut…',
    goals: [['level', 10], ['stores', 3], ['rare', 3], ['set', 1]], cash: 25000000, xp: 500, unlock: ['danau'], ul: '🏔️ Spot Danau Gunung' },
  { id: 6, t: 'Rantai Apotek Nasional', who: 'ratna', ic: '👑',
    intro: ['Dulu kamu cuma punya satu rak obat. Sekarang? Lihat dirimu!', 'Langkah terakhir: jaringan 5 toko, level 15, satu ikan legenda, dan keliling 4 destinasi. Ayo jadi Bos Apotek Nasional!'],
    done: 'Kamu resmi jadi BOS APOTEK NASIONAL! Terima kasih sudah melayani dengan hati. Perjalanan belum selesai, terus kembangkan tokomu ya! 💚',
    goals: [['level', 15], ['stores', 5], ['legend', 1], ['dests', 4]], cash: 80000000, xp: 1000, unlock: ['gelar'], ul: '👑 Gelar "Bos Apotek Nasional"' }
];
const GOALN = { served: n => 'Layani ' + n + ' pelanggan (total)', harvest: n => 'Panen ' + n + '× di kebun', level: n => 'Capai level ' + n, fish: n => 'Tangkap ' + n + ' ikan', craft: n => 'Racik jamu ' + n + '×',
  rating: n => 'Rating toko ≥ ' + String(n).replace('.', ','), trip: n => 'Liburan ' + n + '×', jamu: n => 'Buat ' + n + ' botol jamu', stores: n => 'Punya ' + n + ' toko', decor: n => 'Pasang ' + n + ' dekor',
  tourney: n => 'Skor turnamen mingguan ≥ ' + n + ' kg', rare: n => 'Tangkap ' + n + ' ikan langka/epik', set: n => 'Lengkapi ' + n + ' set dekor', legend: n => 'Tangkap ' + n + ' ikan legenda', dests: n => 'Kunjungi ' + n + ' destinasi berbeda' };
// ---------- Memancing ----------
const SPOTS = [
  { id: 'kolam', n: 'Kolam Desa', ic: '🪷', sky: ['#81d4fa', '#e1f5fe'], wat: ['#4db6ac', '#00695c'], k: 1, need: 'mancing' },
  { id: 'sungai', n: 'Sungai Berbatu', ic: '🏞️', sky: ['#90caf9', '#e8f5e9'], wat: ['#4fc3f7', '#01579b'], k: 1.6, need: 'sungai' },
  { id: 'laut', n: 'Dermaga Laut', ic: '🌊', sky: ['#64b5f6', '#e3f2fd'], wat: ['#1e88e5', '#0d2f6b'], k: 3, need: 'laut' },
  { id: 'danau', n: 'Danau Gunung Berkabut', ic: '🏔️', sky: ['#b0bec5', '#eceff1'], wat: ['#4db6ac', '#263238'], k: 3.5, need: 'danau' }
];
// r: 0 biasa 1 langka 2 epik 3 legenda · kg: rentang berat · p: harga/kg · tm: d siang / n malam · wx: cuaca favorit · pw: tenaga (0-1)
const FISH = [
  ['nila', 'kolam', 'Ikan Nila', '🐟', 0, [0.2, 0.9], 30000, '', '', 0.25], ['lele', 'kolam', 'Ikan Lele', '🐟', 0, [0.3, 1.2], 25000, 'n', '', 0.3],
  ['mas', 'kolam', 'Ikan Mas', '🐠', 0, [0.4, 1.8], 35000, '', '', 0.3], ['gurame', 'kolam', 'Gurame', '🐠', 0, [0.6, 2.2], 45000, 'd', '', 0.35],
  ['patin', 'kolam', 'Ikan Patin', '🐟', 1, [1, 3.5], 40000, 'n', 'hujan', 0.45], ['koki', 'kolam', 'Mas Koki Emas', '🐡', 1, [0.1, 0.4], 600000, 'd', 'cerah', 0.4],
  ['kumis', 'kolam', 'Si Kumis, Lele Raksasa', '🐋', 3, [8, 14], 120000, 'n', 'hujan', 0.85],
  ['tawes', 'sungai', 'Ikan Tawes', '🐟', 0, [0.2, 0.8], 30000, 'd', '', 0.3], ['baung', 'sungai', 'Ikan Baung', '🐟', 0, [0.5, 2], 45000, 'n', '', 0.4],
  ['gabus', 'sungai', 'Ikan Gabus', '🐍', 0, [0.6, 2.5], 50000, '', 'hujan', 0.45], ['udang', 'sungai', 'Udang Galah', '🦞', 1, [0.2, 0.6], 400000, 'n', '', 0.45],
  ['belida', 'sungai', 'Ikan Belida', '🐠', 2, [2, 6], 150000, '', 'mendung', 0.6], ['arwana', 'sungai', 'Arwana Emas', '✨', 3, [2, 5], 900000, 'd', 'hujan', 0.8],
  ['kembung', 'laut', 'Ikan Kembung', '🐟', 0, [0.2, 0.6], 40000, '', '', 0.35], ['tongkol', 'laut', 'Tongkol', '🐟', 0, [1, 4], 45000, 'd', '', 0.5],
  ['kakap', 'laut', 'Kakap Merah', '🐠', 1, [1.5, 6], 90000, '', '', 0.55], ['kerapu', 'laut', 'Kerapu', '🐟', 1, [2, 8], 110000, 'n', '', 0.6],
  ['pari', 'laut', 'Ikan Pari', '🦈', 2, [5, 15], 60000, 'n', 'mendung', 0.7], ['tuna', 'laut', 'Tuna Sirip Kuning', '🐟', 2, [15, 40], 70000, 'd', 'cerah', 0.8],
  ['layaran', 'laut', 'Kilat Biru, Ikan Layaran', '🗡️', 3, [25, 60], 80000, 'd', 'cerah', 0.95],
  ['mujair', 'danau', 'Ikan Mujair', '🐟', 0, [0.2, 0.7], 30000, '', '', 0.3], ['bilih', 'danau', 'Ikan Bilih', '🐟', 0, [0.05, 0.2], 200000, 'd', '', 0.25],
  ['masdanau', 'danau', 'Ikan Mas Danau', '🐠', 0, [1, 4], 45000, '', 'mendung', 0.45], ['kancra', 'danau', 'Ikan Kancra', '🐠', 1, [2, 6], 130000, '', 'hujan', 0.6],
  ['batak', 'danau', 'Ikan Batak Perak', '🐟', 2, [3, 9], 140000, 'n', '', 0.7], ['kabut', 'danau', 'Penjaga Kabut, Ikan Dewa', '🐉', 3, [10, 22], 150000, 'n', 'hujan', 0.95]
].map(([id, spot, n, ic, r, kg, p, tm, wx, pw]) => ({ id, spot, n, ic, r, kg, p, tm, wx, pw }));
const JUNK = [{ id: 'sepatu', n: 'Sepatu Bot Bekas', ic: '👢' }, { id: 'kaleng', n: 'Kaleng Kosong', ic: '🥫' }, { id: 'ranting', n: 'Ranting Kayu', ic: '🪵' }];
const RODS = [
  { id: 'bambu', n: 'Joran Bambu', ic: '🎋', cost: 0, reel: 0.20, ctl: 1.0, str: 0.80, luck: 0 },
  { id: 'karbon', n: 'Joran Karbon', ic: '🎣', cost: 3000000, reel: 0.26, ctl: 0.85, str: 0.88, luck: 0.4 },
  { id: 'pro', n: 'Joran Pro Laut Dalam', ic: '🔱', cost: 12000000, reel: 0.32, ctl: 0.72, str: 0.94, luck: 0.8 },
  { id: 'legenda', n: 'Joran Legenda Emas', ic: '🏆', cost: 35000000, reel: 0.38, ctl: 0.62, str: 1.0, luck: 1.3, ch: 5 }
];
const BAITS = [
  { id: 'cacing', n: 'Cacing Tanah', ic: '🪱', cost: 100000, qty: 10, rare: 1, d: 'Umpan dasar' },
  { id: 'udang', n: 'Udang Kecil', ic: '🦐', cost: 250000, qty: 10, rare: 1.7, d: 'Ikan langka +70%' },
  { id: 'rempah', n: 'Pelet Rempah Kebun', ic: '🟤', cost: 0, qty: 0, rare: 2.4, d: 'Diracik dari kebun · ikan legenda lebih sering' }
];
const NPCF = [{ n: 'Pak Darto', ic: '🎣', b: 9 }, { n: 'Bang Jago', ic: '😎', b: 12 }, { n: 'Cici Mancing', ic: '🎀', b: 7 }, { n: 'Om Rudi', ic: '🧢', b: 5 }, { n: 'Mbak Lala', ic: '🌸', b: 3.5 }];
// ---------- Kebun ----------
// m: menit dunia nyata · y: hasil [min,max] · sell: harga/unit · se: musim (hujan Okt–Mar / kemarau Apr–Sep) · herb: bahan jamu
const PLANTS = [
  ['sereh', 'Sereh', '🌾', 40000, 5, [3, 5], 12000, '', 1], ['mint', 'Daun Mint', '🌿', 40000, 5, [3, 5], 12000, '', 1],
  ['kunyit', 'Kunyit', '🟠', 60000, 8, [2, 4], 18000, '', 1], ['jahe', 'Jahe Merah', '🫚', 70000, 10, [2, 4], 20000, '', 1],
  ['kencur', 'Kencur', '🥔', 60000, 8, [2, 4], 18000, '', 1], ['temulawak', 'Temulawak', '🟡', 90000, 14, [2, 4], 26000, '', 1],
  ['telang', 'Bunga Telang', '🔵', 80000, 9, [3, 5], 18000, 'hujan', 1], ['lidah', 'Lidah Buaya', '🌵', 120000, 16, [2, 3], 45000, 'kemarau', 1],
  ['kangkung', 'Kangkung', '🥬', 30000, 3, [3, 5], 9000, '', 0], ['cabai', 'Cabai Rawit', '🌶️', 70000, 6, [3, 6], 16000, '', 0],
  ['tomat', 'Tomat Ceri', '🍅', 90000, 8, [3, 6], 20000, '', 0], ['stroberi', 'Stroberi', '🍓', 200000, 18, [3, 6], 55000, 'hujan', 0],
  ['semangka', 'Semangka', '🍉', 250000, 22, [1, 3], 150000, 'kemarau', 0], ['anggrek', 'Anggrek Bulan', '🌸', 600000, 40, [1, 1], 900000, '', 0]
].map(([id, n, ic, seed, m, y, sell, se, herb]) => ({ id, n, ic, seed, m, y, sell, se, herb: !!herb }));
const GH = [ // rumah kaca
  { n: 'Kebun Belakang', ic: '🪴', cost: 0, plots: 4, grow: 1, pest: 1, wet: 1, allSeason: false },
  { n: 'Rumah Kaca Mini', ic: '🏡', cost: 4000000, plots: 6, grow: 1.15, pest: 1, wet: 1.3, allSeason: false },
  { n: 'Rumah Kaca Pro', ic: '🏠', cost: 12000000, plots: 8, grow: 1.2, pest: 0.5, wet: 2, allSeason: false },
  { n: 'Rumah Kaca Pintar', ic: '🏯', cost: 30000000, plots: 9, grow: 1.35, pest: 0.35, wet: 3, allSeason: true }
];
// produk jamu rumahan (minuman tradisional; BUKAN obat, tanpa klaim khasiat) → rak Herbal & Jamu
const JAMU = [
  { id: 'j15_wedang', name: 'Wedang Jahe Sereh Kebun Bos', gen: 'Minuman jahe rumahan', unit: 'botol 250 ml', emoji: '🫚', sell: 15000, buy: 0, cat: 'herbal', look: ['pet', '#d84315'], need: { jahe: 2, sereh: 1 }, out: 6 },
  { id: 'j15_kunyit', name: 'Kunyit Segar Kebun Bos', gen: 'Minuman kunyit rumahan', unit: 'botol 250 ml', emoji: '🟠', sell: 13000, buy: 0, cat: 'herbal', look: ['pet', '#ffb300'], need: { kunyit: 3 }, out: 6 },
  { id: 'j15_temu', name: 'Temulawak Madu Kebun Bos', gen: 'Minuman temulawak rumahan', unit: 'botol 250 ml', emoji: '🟡', sell: 18000, buy: 0, cat: 'herbal', look: ['pet', '#fdd835'], need: { temulawak: 2 }, out: 5 },
  { id: 'j15_kencur', name: 'Beras Kencur Rumahan Bos', gen: 'Minuman beras kencur', unit: 'botol 250 ml', emoji: '🥛', sell: 13000, buy: 0, cat: 'herbal', look: ['pet', '#fff3e0'], need: { kencur: 2 }, out: 6 },
  { id: 'j15_telang', name: 'Teh Telang Mint Bos', gen: 'Teh bunga telang & mint', unit: 'botol 250 ml', emoji: '🔵', sell: 16000, buy: 0, cat: 'herbal', look: ['pet', '#3949ab'], need: { telang: 1, mint: 1 }, out: 5 },
  { id: 'j15_lidah', name: 'Gel Lidah Buaya Kebun Bos', gen: 'Gel lidah buaya (perawatan kulit)', unit: 'jar 100 g', emoji: '🌵', sell: 28000, buy: 0, cat: 'herbal', look: ['jar', '#9ccc65'], need: { lidah: 2 }, out: 4 }
];
const BAITREC = { id: 'rempah', n: 'Pelet Rempah (umpan)', ic: '🟤', need: { kunyit: 1, jahe: 1 }, out: 6 };
// ---------- Liburan ----------
const DEST = [
  { id: 'puncak', n: 'Puncak, Bogor', ic: '🌄', cost: 1500000, lv: 1, fx: [['patience', 0.08]], days: 2, sv: ['🍓', 'Selai Stroberi Puncak'], bg: ['#a5d6a7', '#e8f5e9'],
    ph: [['kebunteh', '🍃⛰️', 'Hamparan Kebun Teh'], ['kabut', '🌫️🌲', 'Kabut Pagi'], ['jagung', '🌽🔥', 'Jagung Bakar Malam']],
    sc: [{ t: 'Pagi berkabut di kebun teh. Mau ngapain dulu?', ch: [['Jalan pagi menyusuri kebun', 'Segar banget! Kamu dapat foto kabut yang magis.', { photo: 'kabut' }], ['Ngopi santai di warung', 'Ibu warung cerita soal pelanggan apotek di kota. Inspiratif!', { buff: ['patience', 0.02] }]] },
      { t: 'Di jalan ada penjual jagung bakar dan petani stroberi.', ch: [['Beli jagung bakar', 'Hangat dan manis. Foto jagung bakar diabadikan!', { photo: 'jagung', cash: -25000 }], ['Petik stroberi sendiri', 'Keranjang penuh! Kamu dapat bibit stroberi gratis.', { seed: 'stroberi' }]] },
      { t: 'Sore hari, matahari tenggelam di balik bukit teh.', ch: [['Foto panorama dari bukit', 'Hijau sejauh mata memandang.', { photo: 'kebunteh' }], ['Istirahat di vila', 'Tidur nyenyak, besok balik kerja segar.', { buff: ['patience', 0.02] }]] }] },
  { id: 'bali', n: 'Bali', ic: '🏝️', cost: 6000000, lv: 3, fx: [['traffic', 0.10]], days: 3, sv: ['🗿', 'Patung Kayu Mini'], bg: ['#ffcc80', '#e1f5fe'],
    ph: [['sunset', '🌅🏖️', 'Sunset Pantai'], ['sawah', '🌾🏞️', 'Sawah Terasering'], ['pura', '⛩️🌺', 'Gapura Bunga']],
    sc: [{ t: 'Rani mengajak bikin konten di pantai saat sunset.', ch: [['Bikin video bareng', 'Videonya FYP! Pengunjung tokomu ikut naik.', { buff: ['traffic', 0.03], photo: 'sunset' }], ['Santai di pasir aja', 'Damai… kamu dapat foto sunset yang cantik.', { photo: 'sunset' }]] },
      { t: 'Tur sawah terasering pagi hari. Ada pemandu lokal.', ch: [['Ikut pemandu', 'Kamu belajar soal irigasi tradisional. Kebunmu bakal lebih subur!', { photo: 'sawah', gardenBoost: 1 }], ['Sepeda keliling desa', 'Seru! Ada kios jual patung kayu mungil.', { souv: 1 }]] },
      { t: 'Di pasar seni, pedagang menawarkan kerajinan.', ch: [['Tawar dengan ramah', 'Dapat harga bagus dan teman baru.', { cash: -150000, souv: 1 }], ['Cuma lihat-lihat', 'Kamu memotret gapura penuh bunga.', { photo: 'pura' }]] }] },
  { id: 'lombok', n: 'Lombok', ic: '🏖️', cost: 8000000, lv: 4, fx: [['patience', 0.12]], days: 3, sv: ['🧺', 'Kain Tenun Mini'], bg: ['#80deea', '#fff8e1'],
    ph: [['gili', '🏝️🐢', 'Penyu di Gili'], ['bukit', '⛰️🌄', 'Bukit Pagi'], ['tenun', '🧵🏠', 'Desa Tenun']],
    sc: [{ t: 'Snorkeling di Gili. Ada penyu lewat!', ch: [['Ikuti pelan-pelan', 'Penyunya santai banget. Foto langka!', { photo: 'gili' }], ['Kembali ke kapal', 'Aman. Kamu malah dapat ikan bakar enak.', { buff: ['patience', 0.02] }]] },
      { t: 'Mendaki bukit untuk lihat matahari terbit.', ch: [['Daki sebelum subuh', 'Capek tapi worth it!', { photo: 'bukit', xp: 20 }], ['Tidur lebih lama', 'Badan segar, tim juga ikut santai.', { buff: ['patience', 0.02] }]] },
      { t: 'Desa tenun mengundang kamu belajar menenun.', ch: [['Belajar menenun', 'Hasilmu miring sedikit, tapi lucu!', { photo: 'tenun', souv: 1 }], ['Beli kain langsung', 'Cantik! Penenun senang dagangannya laku.', { cash: -120000, souv: 1 }]] }] },
  { id: 'bajo', n: 'Labuan Bajo', ic: '🦎', cost: 15000000, lv: 6, fx: [['traffic', 0.12]], days: 4, sv: ['🦎', 'Boneka Komodo'], bg: ['#ffe082', '#b3e5fc'],
    ph: [['komodo', '🦎🌿', 'Komodo dari Jauh'], ['pink', '🏖️💗', 'Pantai Pink'], ['padar', '⛰️🌊', 'Puncak Pulau']],
    sc: [{ t: 'Ranger memandu ke habitat komodo.', ch: [['Ikuti aturan ranger', 'Aman dan dapat foto komodo dari jarak aman.', { photo: 'komodo' }], ['Foto dari kapal saja', 'Lebih santai, tapi fotonya agak jauh.', { xp: 10 }]] },
      { t: 'Kapal singgah di pantai berpasir merah muda.', ch: [['Berenang', 'Airnya jernih banget!', { photo: 'pink' }], ['Cari kerang cantik', 'Kamu menemukan kerang mungil untuk koleksi.', { souv: 1 }]] },
      { t: 'Pendakian ke puncak pulau saat sore.', ch: [['Naik ke puncak', 'Pemandangan tiga teluk! Foto ikonik.', { photo: 'padar', xp: 30 }], ['Live streaming dari kapal', 'Penonton heboh, tokomu ikut terkenal.', { buff: ['traffic', 0.03] }]] }] },
  { id: 'raja', n: 'Raja Ampat', ic: '🐠', cost: 25000000, lv: 8, fx: [['patience', 0.15], ['traffic', 0.08]], days: 4, sv: ['🐚', 'Kerang Raja Ampat'], bg: ['#4dd0e1', '#e0f7fa'],
    ph: [['karang', '🪸🐠', 'Taman Karang'], ['pianemo', '🏝️🏝️', 'Gugusan Pulau'], ['manta', '🐋💙', 'Pari Manta']],
    sc: [{ t: 'Menyelam di taman karang warna-warni.', ch: [['Menyelam lebih dalam', 'Ikan-ikan berkerumun. Foto luar biasa!', { photo: 'karang' }], ['Snorkeling di permukaan', 'Tetap cantik, dan kamu belajar teknik dari pemandu mancing lokal.', { rodTip: 1 }]] },
      { t: 'Spot pandang gugusan pulau kecil.', ch: [['Naik tangga ke puncak', 'Ratusan pulau hijau di laut biru.', { photo: 'pianemo' }], ['Beli oleh-oleh warga', 'Warga senang, kamu dapat kerang hias.', { cash: -200000, souv: 1 }]] },
      { t: 'Pemandu bilang pari manta sering lewat sini.', ch: [['Tunggu dengan sabar', 'Dua pari manta menari! Foto langka.', { photo: 'manta', xp: 40 }], ['Lanjut ke pulau lain', 'Kamu dapat cerita seru untuk tim.', { buff: ['patience', 0.03] }]] }] },
  { id: 'jepang', n: 'Jepang', ic: '🗻', cost: 40000000, lv: 10, fx: [['traffic', 0.15]], days: 5, sv: ['🎎', 'Boneka Kayu Jepang'], bg: ['#f8bbd0', '#e3f2fd'],
    ph: [['fuji', '🗻🌸', 'Gunung & Sakura'], ['kuil', '⛩️🍁', 'Gerbang Kuil'], ['toko', '🏪✨', 'Toko Super Rapi']],
    sc: [{ t: 'Sakura bermekaran dengan gunung di kejauhan.', ch: [['Piknik di taman', 'Indah! Foto ikonik sakura & gunung.', { photo: 'fuji' }], ['Kejar kereta cepat', 'Kamu belajar soal ketepatan waktu. Antrean tokomu makin lancar.', { buff: ['patience', 0.03] }]] },
      { t: 'Studi banding ke toko obat lokal yang super rapi.', ch: [['Catat cara mereka menata rak', 'Rak tokomu bakal makin menarik!', { photo: 'toko', buff: ['traffic', 0.03] }], ['Beli camilan unik', 'Tim di rumah pasti senang.', { cash: -300000, souv: 1 }]] },
      { t: 'Jalan sore melewati gerbang kuil merah.', ch: [['Foto gerbang', 'Daun merah berjatuhan. Cantik!', { photo: 'kuil' }], ['Cari suvenir', 'Boneka kayu mungil yang lucu.', { souv: 1 }]] }] }
];
const RANDENC = [
  { t: 'Di jalan kamu ketemu wisatawan yang tersesat.', ch: [['Bantu tunjukkan jalan', 'Dia berterima kasih dan janji mampir ke apotekmu!', { buff: ['traffic', 0.02] }], ['Minta maaf, buru-buru', 'Tidak apa-apa, perjalanan lanjut.', {}]] },
  { t: 'Hujan tiba-tiba turun deras!', ch: [['Berteduh di kedai kopi', 'Kopinya enak, kamu dapat ide promo.', { xp: 15 }], ['Lari menerobos hujan', 'Basah kuyup tapi tertawa bareng tim 😂', { buff: ['patience', 0.02] }]] },
  { t: 'Ada lomba foto kecil-kecilan di penginapan.', ch: [['Ikut lomba', 'Kamu menang hadiah hiburan!', { cash: 250000 }], ['Jadi penonton', 'Seru melihat karya orang lain.', { xp: 10 }]] },
  { t: 'Penjual bibit lokal menawarkan rempah langka.', ch: [['Beli bibit (Rp100 rb)', 'Bibit temulawak dan jahe masuk tas!', { cash: -100000, seed: 'temulawak' }], ['Tidak usah', 'Oke, lanjut jalan.', {}]] }
];
// ---------- Dekor (Shopping) — foto katalog: produk saja di latar studio, tanpa orang, tanpa merek ----------
const ITEMS = [
  ['kopi', 'Mesin Kopi Espresso', '☕', 6000000, 'kafe'], ['rakbuku', 'Rak Buku Kayu', '📚', 2500000, 'kafe'], ['monstera', 'Tanaman Monstera', '🪴', 1200000, 'kafe'], ['lampurotan', 'Lampu Gantung Rotan', '💡', 1800000, 'kafe'],
  ['laptop', 'Laptop Tipis', '💻', 20000000, 'eksek'], ['jamdinding', 'Jam Dinding Klasik', '🕰️', 3500000, 'eksek'], ['globe', 'Globe Antik', '🌐', 4500000, 'eksek'], ['trofi', 'Lemari Trofi Kaca', '🏆', 8000000, 'eksek'],
  ['sofa', 'Sofa Empuk', '🛋️', 9000000, 'santai'], ['konsol', 'Konsol Game Rumah', '🎮', 7000000, 'santai'], ['speaker', 'Speaker Mini', '🔊', 2200000, 'santai'], ['lampion', 'Lampu Hias Kertas', '🏮', 900000, 'santai'],
  ['kamera', 'Kamera Mirrorless', '📷', 15000000, 'hobi'], ['sepeda', 'Sepeda Lipat', '🚲', 8000000, 'hobi'], ['drone', 'Drone Kamera Mini', '🛸', 9000000, 'hobi'], ['teropong', 'Teropong Bintang', '🔭', 6500000, 'hobi'],
  ['parfum', 'Parfum Aroma Kayu', '🧴', 1800000, 'gaya'], ['headphone', 'Headphone Peredam Bising', '🎧', 2800000, 'gaya'], ['cermin', 'Cermin Rias Bulat', '🪞', 2000000, 'gaya'], ['raksepatu', 'Rak Sepatu Kayu', '🗄️', 1500000, 'gaya']
].map(([id, n, ic, cost, set]) => ({ id, n, ic, cost, set }));
const SETS = {
  kafe: { n: 'Pojok Kafe Kantor', ic: '☕', room: 'kantor', d: 'Pelanggan lebih sabar +3%', fx: ['patience', 0.03], bg: '#fff3e0' },
  eksek: { n: 'Ruang Kerja Eksekutif', ic: '🏆', room: 'kantor', d: 'Pengunjung toko +3%', fx: ['traffic', 0.03], bg: '#eceff1' },
  santai: { n: 'Ruang Santai Rumah', ic: '🛋️', room: 'rumah', d: 'Hasil jual ikan +20%', bg: '#ede7f6' },
  hobi: { n: 'Pojok Hobi Bos', ic: '🔭', room: 'rumah', d: 'Tanaman tumbuh +12%', bg: '#e1f5fe' },
  gaya: { n: 'Sudut Rias & Gaya', ic: '🪞', room: 'rumah', d: 'Pengunjung toko +2%', fx: ['traffic', 0.02], bg: '#fce4ec' }
};
const ROOMS = { kantor: { n: 'Kantor Pusat', ic: '🏛️', slots: 8, wall: '#cfe8e2', floor: '#b08968' }, rumah: { n: 'Rumah Bos', ic: '🏡', slots: 12, wall: '#f3e5d8', floor: '#a1887f' } };
const ACH = [
  ['fish1', '🎣', 'Strike Pertama', 'Dapat ikan pertama', L => L.fishN >= 1, 20], ['fishsp10', '🐠', 'Ensiklopedia Hidup', '10 jenis ikan', L => Object.keys(L.fish).length >= 10, 120],
  ['legend', '🐉', 'Pemburu Legenda', 'Tangkap ikan legenda', L => L.legN >= 1, 250], ['tour1', '🥇', 'Juara Turnamen', 'Juara 1 turnamen mingguan', L => (L.tourWins || 0) >= 1, 200],
  ['harv1', '🌱', 'Petani Pemula', 'Panen pertama', L => L.harvN >= 1, 20], ['harv30', '🧑‍🌾', 'Juragan Kebun', 'Panen 30×', L => L.harvN >= 30, 150], ['jamu30', '🍵', 'Peracik Jamu', 'Buat 30 botol jamu', L => L.jamuN >= 30, 150],
  ['trip1', '🧳', 'Liburan Pertama', 'Liburan 1×', L => L.tripN >= 1, 30], ['album', '📸', 'Fotografer Jalanan', '10 foto di album', L => Object.keys(L.photos).length >= 10, 120], ['world', '🌏', 'Keliling Dunia', 'Semua destinasi', L => DEST.every(d => L.trips[d.id]), 300],
  ['decor8', '🛋️', 'Desainer Interior', 'Pasang 8 dekor', L => decorN(L) >= 8, 80], ['set3', '✨', 'Kolektor Set', '3 set dekor lengkap', L => setsDone(L).length >= 3, 250]
].map(([id, ic, n, d, ok, xp]) => ({ id, ic, n, d, ok, xp }));

// ===================== STATE & MIGRASI =====================
const now = () => Date.now();
const SEASON = () => { const m = +J().wibDate().slice(5, 7); return (m >= 10 || m <= 3) ? 'hujan' : 'kemarau'; };
const isNight = () => { const d = J().day; return !!(d && d.len && d.t / d.len > 0.72); };
const wx = () => { const d = J().day; return (d && d.weather) || 'cerah'; };
const WXN = { cerah: '☀️ Cerah', mendung: '☁️ Mendung', hujan: '🌧️ Hujan', badai: '⛈️ Badai', panas: '🔥 Panas' };
function blank() { return { v: 1, ch: 1, chDone: [], seen: {}, ul: {}, tips: {}, title: '',
  fish: {}, fishN: 0, rareN: 0, legN: 0, junkN: 0, aq: [], aqCap: 4, rod: 'bambu', rods: ['bambu'], bait: { cacing: 10, udang: 0, rempah: 0 }, baitSel: 'cacing', spot: 'kolam', tour: { wk: '', top: [] }, tourBest: 0, tourWins: 0, tourPrize: null,
  gh: 0, plots: [], harv: {}, seeds: {}, harvN: 0, craftN: 0, jamuN: 0, gboost: 0, pestN: 0,
  trips: {}, tripN: 0, photos: {}, souv: {}, cards: [], quests: {}, run: null,
  items: [], wear: [], av: null, room: 'kantor', place: { kantor: [], rumah: [] }, ach: [], earned: 0, spent: 0 }; }
function migrate(L, old) { // dari S.life513 (v5.13/v5.14) — tidak ada yang hilang
  try {
    Object.entries(old.trips || {}).forEach(([id, n]) => { if (DEST.some(d => d.id === id)) { L.trips[id] = (L.trips[id] || 0) + (n | 0 || 1); L.tripN += (n | 0 || 1); const d = DEST.find(x => x.id === id); L.souv[id] = 1; } });
    Object.entries(old.fish || {}).forEach(([id, n]) => { n = n | 0; if (!n) return; const f = FISH.find(x => x.id === id); if (f) { L.fish[id] = { n, best: f.kg[0] }; L.fishN += n; if (f.r >= 1) L.rareN += n; if (f.r >= 3) L.legN += n; } else if (!JUNK.some(j => j.id === id)) { L.fishN += n; L.fish['lama_' + id] = { n, best: 0 }; } });
    Object.entries(old.aq || {}).forEach(([id, n]) => { const f = FISH.find(x => x.id === id); for (let i = 0; i < (n | 0) && L.aq.length < 8; i++) L.aq.push({ id: f ? id : 'mas', kg: f ? f.kg[0] : 1 }); });
    L.aqCap = Math.max(4, Math.min(8, L.aq.length));
    (old.rods || []).forEach(r => { if (RODS.some(x => x.id === r) && !L.rods.includes(r)) L.rods.push(r); }); if (RODS.some(x => x.id === old.rod) && L.rods.includes(old.rod)) L.rod = old.rod;
    (old.plots || []).forEach((p, i) => { if (p && p.id && PLANTS.some(x => x.id === p.id) && i < 9) L.plots[i] = { id: p.id, g: 1, wet: now() + 6e5, fert: false, pest: false, t: now() }; });
    L.harvN = Object.values(old.harv || {}).reduce((a, b) => a + (b | 0), 0) || (old.harvN | 0);
    const WM = { kacamata: ['kacamata', 'kacamata', 1], sepatu: ['sneaker', 'sepatu', 'sneaker'], tas: ['tas', 'tas', 1], jampintar: ['jam', 'jam', 1] };
    L.av = { made: 0, g: 'm', skin: 2, shirt: '#1e88e5', pants: '#37474f', hair: 'rambut', hc: '#009688', vc: '#e53935', eq: {} };
    (old.items || []).forEach(id => { const w = WM[id]; if (w) { if (!L.wear.includes(w[0])) L.wear.push(w[0]); L.av.eq[w[1]] = w[2]; } else if (ITEMS.some(x => x.id === id) && !L.items.includes(id)) L.items.push(id); });
    L.spent = old.spent | 0;
    if (L.fishN) L.ul.mancing = 1; if (L.tripN) L.ul.liburan = 1; if (L.items.length) L.ul.dekor = 1;
    if (L.plots.length > 4) L.ul.rumahkaca = 1;
    L.migr = 513;
  } catch (e) { J().loopErr(e); }
  return L;
}
function san(m) {
  if (!m) return m;
  let L = m.life515;
  if (!L || typeof L !== 'object') { L = blank(); if (m.life513 && typeof m.life513 === 'object') migrate(L, m.life513); m.life515 = L; }
  const b = blank(); Object.keys(b).forEach(k => { if (L[k] === undefined || L[k] === null && b[k] !== null) L[k] = b[k]; });
  ['place'].forEach(k => { if (!Array.isArray(L.place.kantor)) L.place.kantor = []; if (!Array.isArray(L.place.rumah)) L.place.rumah = []; });
  if (!L.rods.includes(L.rod)) L.rod = 'bambu'; if (!Array.isArray(L.plots)) L.plots = [];
  L.gh = Math.max(0, Math.min(3, L.gh | 0)); L.plots.length = Math.max(L.plots.length, 0);
  ['cacing', 'udang', 'rempah'].forEach(k => { L.bait[k] = Math.max(0, L.bait[k] | 0); });
  J().reg(JAMU, m);
  return m;
}
const LS = () => { const S = J().S; if (!S.life515) san(S); return S.life515; };
const save = () => J().save();
const cash = () => J().S.cash;
function pay(n, label) { const S = J().S; if (S.cash < n) { J().SFX.err(); J().toast('💸 Kas belum cukup: butuh ' + J().rp(n), 2600); return false; } S.cash -= n; LS().spent += n; try { if (J().day) J().day.capex = (J().day.capex || 0) + n; } catch (e) {} return true; }
function earn(n) { J().S.cash += n; LS().earned += n; }
// ===================== JUICE: suara, partikel, popup hadiah, tips =====================
const snd = {
  splash() { const t = J().tone; t(300, 0.12, 'triangle', 0.07, 0, 120); t(900, 0.08, 'sine', 0.04, 0.03, 400); },
  reel() { J().tone(520 + Math.random() * 120, 0.03, 'square', 0.025); },
  snap() { const t = J().tone; t(800, 0.08, 'sawtooth', 0.08, 0, 90); t(160, 0.25, 'triangle', 0.08, 0.06, 60); },
  bite() { const t = J().tone; t(660, 0.06, 'square', 0.06); t(990, 0.07, 'square', 0.06, 0.07); },
  win(big) { const t = J().tone; [523, 659, 784, 1047].concat(big ? [1319, 1568] : []).forEach((f, i) => t(f, 0.16, 'triangle', 0.08, i * 0.08)); },
  water() { const t = J().tone; for (let i = 0; i < 4; i++) t(1200 + Math.random() * 600, 0.05, 'sine', 0.03, i * 0.05, 700); },
  coin() { const t = J().tone; t(988, 0.06, 'square', 0.05); t(1319, 0.12, 'square', 0.05, 0.06); },
  page() { J().tone(420, 0.06, 'sine', 0.04, 0, 640); },
  type() { J().tone(700 + Math.random() * 200, 0.015, 'square', 0.012); }
};
function burst(el, chars, n = 10) { // partikel DOM ringan (dibuang otomatis)
  try { const r = (el && el.getBoundingClientRect) ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.className = 'pt515'; s.textContent = chars[i % chars.length];
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70; s.style.left = cx + 'px'; s.style.top = cy + 'px';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', (Math.sin(a) * d - 30) + 'px'); s.style.animationDelay = (Math.random() * 0.12) + 's';
      document.body.appendChild(s); setTimeout(() => s.remove(), 1200); } } catch (e) {}
}
function reward(o) { // popup hadiah: sinar, angka naik, konfeti. o = {ic, t, sub, cash, xp, extra, big, then}
  const old = $('#rw515'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'rw515';
  d.innerHTML = '<div class="rays515"></div><div class="rwb515' + (o.big ? ' big' : '') + '"><div class="rwic515">' + o.ic + '</div><h2>' + o.t + '</h2>' + (o.sub ? '<p>' + o.sub + '</p>' : '')
    + '<div class="rwv515">' + (o.cash ? '<span class="c">💰 +<b data-cu="' + o.cash + '">Rp0</b></span>' : '') + (o.xp ? '<span class="x">⭐ +<b data-xu="' + o.xp + '">0</b> XP</span>' : '') + '</div>'
    + (o.extra ? '<div class="rwx515">' + o.extra + '</div>' : '') + '<button class="btn" id="rwok515">Mantap!</button></div>';
  document.body.appendChild(d); snd.win(o.big); if (o.big) J().confetti(); setTimeout(() => burst(d.querySelector('.rwic515'), ['✨', '⭐', '💫'], 14), 30);
  const t0 = performance.now(), cu = d.querySelector('[data-cu]'), xu = d.querySelector('[data-xu]');
  const step = t => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); if (cu) cu.textContent = J().rp(o.cash * e); if (xu) xu.textContent = Math.round(o.xp * e); if (k < 1 && d.isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  const close = () => { d.classList.add('out'); setTimeout(() => d.remove(), 220); J().SFX.click(); if (o.then) o.then(); };
  d.querySelector('#rwok515').onclick = close;
}
function tip(key, text) { const L = LS(); if (L.tips[key]) return ''; return '<div class="tip515" data-tip="' + key + '">💡 ' + text + '<button data-tipx="' + key + '" aria-label="Tutup tip">✕</button></div>'; }
function bindTips(rerender) { $$('#mbox [data-tipx]').forEach(b => b.onclick = e => { e.stopPropagation(); LS().tips[b.dataset.tipx] = 1; save(); const t = b.closest('.tip515'); if (t) t.remove(); }); }
const bar = (p, c, label) => '<div class="pb515" style="--p:' + Math.max(0, Math.min(1, p)) * 100 + '%;--c:' + (c || '#26a69a') + '"><i></i>' + (label ? '<span>' + label + '</span>' : '') + '</div>';
function achCheck() { const L = LS(); ACH.forEach(a => { if (!L.ach.includes(a.id) && a.ok(L)) { L.ach.push(a.id); J().addXP(a.xp); J().toast('🏅 <b>Pencapaian: ' + a.n + '</b> · +' + a.xp + ' XP', 4000); snd.coin(); } }); }
// ===================== KARIER BOS APOTEK =====================
function decorN(L) { return L.place.kantor.filter(Boolean).length + L.place.rumah.filter(Boolean).length; }
function setsDone(L) { return Object.keys(SETS).filter(k => { const s = SETS[k], pl = L.place[s.room] || []; return ITEMS.filter(i => i.set === k).every(i => pl.includes(i.id)); }); }
function tourScore(L) { return (L.tour.top || []).reduce((a, b) => a + b, 0); }
function gval(k) { const L = LS(), S = J().S;
  switch (k) { case 'served': return S.totalServed | 0; case 'harvest': return L.harvN; case 'level': return S.level | 0; case 'fish': return L.fishN; case 'craft': return L.craftN;
    case 'rating': return Math.round(J().avgRating() * 100) / 100; case 'trip': return L.tripN; case 'jamu': return L.jamuN; case 'stores': return J().stores(); case 'decor': return decorN(L);
    case 'tourney': return Math.round(Math.max(L.tourBest, tourScore(L)) * 10) / 10; case 'rare': return L.rareN; case 'set': return setsDone(L).length; case 'legend': return L.legN; case 'dests': return Object.keys(L.trips).length; }
  return 0; }
const curCh = () => CH.find(c => c.id === LS().ch) || null;
function chProg(c) { const g = c.goals.map(([k, n]) => { const v = gval(k); return { k, n, v, ok: v >= n, p: Math.min(1, v / n) }; }); return { g, ok: g.every(x => x.ok), p: g.reduce((a, x) => a + x.p, 0) / g.length }; }
const fmtV = (k, v) => k === 'rating' ? v.toFixed(2).replace('.', ',') : k === 'tourney' ? String(v).replace('.', ',') : String(Math.floor(v));
function claimCh() { const L = LS(), c = curCh(); if (!c || !chProg(c).ok) return;
  L.chDone.push(c.id); c.unlock.forEach(u => { L.ul[u] = 1; if (u === 'gelar') L.title = 'Bos Apotek Nasional'; }); L.ch = c.id + 1; earn(c.cash); J().addXP(c.xp); save();
  const nx = curCh();
  dialog(c.who, [c.done], () => reward({ ic: c.ic, big: true, t: 'Bab ' + c.id + ' selesai!', sub: '„' + c.t + '"', cash: c.cash, xp: c.xp, extra: '🔓 Terbuka: <b>' + c.ul + '</b>' + (nx ? '<br>📖 Bab ' + nx.id + ': ' + nx.t : ''), then: () => open(nx ? 'karier' : 'karier') }));
}
function dialog(who, lines, then) { // dialog singkat dengan efek mengetik
  const p = CAST[who] || CAST.ratna; let i = 0;
  const d = document.createElement('div'); d.id = 'dlg515';
  d.innerHTML = '<div class="dlgb515" style="--c:' + p.c + '"><div class="dav515">' + p.ic + '</div><div class="dtx515"><b>' + p.n + '</b><small>' + p.r + '</small><p></p><button class="btn small">Lanjut ▸</button></div></div>';
  document.body.appendChild(d); const pe = d.querySelector('p'), bt = d.querySelector('button'); let typing = 0, full = '';
  const show = () => { full = lines[i]; pe.textContent = ''; let k = 0; clearInterval(typing); typing = setInterval(() => { k += 2; pe.textContent = full.slice(0, k); if (k % 6 === 0) snd.type(); if (k >= full.length) { clearInterval(typing); typing = 0; } }, 22); bt.textContent = i < lines.length - 1 ? 'Lanjut ▸' : 'Oke!'; };
  const next = () => { if (typing) { clearInterval(typing); typing = 0; pe.textContent = full; return; } i++; if (i < lines.length) { snd.page(); show(); } else { d.remove(); if (then) then(); } };
  bt.onclick = e => { e.stopPropagation(); next(); }; d.onclick = next; show();
}
function chapterHtml() { const L = LS(), c = curCh(), J5 = J();
  let h = '<div class="ttl515">📖 Karier Bos Apotek' + (L.title ? ' <span class="badge515">👑 ' + L.title + '</span>' : '') + '</div>';
  h += '<div class="chmap515">' + CH.map(x => '<div class="chn515' + (L.chDone.includes(x.id) ? ' done' : x.id === L.ch ? ' cur' : '') + '"><span>' + (L.chDone.includes(x.id) ? '✅' : x.id === L.ch ? x.ic : '🔒') + '</span><small>Bab ' + x.id + '</small></div>').join('<i></i>') + '</div>';
  if (!c) return h + '<div class="card515 gold"><h3>👑 Semua bab selesai!</h3><p>Kamu Bos Apotek Nasional. Terus kejar ikan legenda, set dekor dan album foto lengkap!</p></div>';
  const pr = chProg(c), p = CAST[c.who];
  h += '<div class="card515 ch515" style="--c:' + p.c + '"><div class="chh515"><div class="dav515 sm">' + p.ic + '</div><div><small>Bab ' + c.id + ' · ' + p.n + '</small><h3>' + c.t + '</h3></div><button class="btn sec small" data-replay="1">💬 Cerita</button></div>'
    + '<p class="q515">„' + J5.esc(c.intro[c.intro.length - 1]) + '"</p>'
    + pr.g.map(g => '<div class="goal515' + (g.ok ? ' ok' : '') + '"><span>' + (g.ok ? '✅' : '⬜') + ' ' + GOALN[g.k](g.n) + '</span><em>' + fmtV(g.k, g.v) + ' / ' + g.n + '</em>' + bar(g.p, g.ok ? '#43a047' : p.c) + '</div>').join('')
    + '<div class="rwd515">🎁 Hadiah: <b>' + J5.rp(c.cash) + '</b> + <b>' + c.xp + ' XP</b> · 🔓 ' + c.ul + '</div>'
    + (pr.ok ? '<button class="btn big515 pulse515" data-claimch="1">🎉 Selesaikan Bab ' + c.id + '!</button>' : '<div class="hint515">Tujuan memakai toko <b>dan</b> aktivitas Gaya Hidup. Cek tab lain untuk mulai!</div>') + '</div>';
  h += '<div class="cast515">' + Object.values(CAST).map(x => '<div><span>' + x.ic + '</span><b>' + x.n + '</b><small>' + x.r + '</small></div>').join('') + '</div>';
  return h;
}
function bindChapter() { const b = $('#mbox [data-claimch]'); if (b) b.onclick = () => { b.disabled = true; claimCh(); }; const r = $('#mbox [data-replay]'); if (r) r.onclick = () => { const c = curCh(); if (c) dialog(c.who, c.intro); }; }
// chip Bab di HUD: muncul setelah tutorial, berdenyut kalau bab bisa diselesaikan; tidak ada popup otomatis
function chipTick() { try { const S = J().S, ui = $('#ui59'); if (!S || !ui) return; let c = $('#ch515');
  if (!c) { c = document.createElement('button'); c.id = 'ch515'; c.className = 'p59'; c.setAttribute('aria-label', 'Karier Bos Apotek'); c.onclick = () => { J().SFX.click(); open('karier'); }; }
  const show = !!(S.tutorialDone && (S.tut59done || (S.totalServed | 0) >= 10)); c.classList.toggle('hidden', !show);
  const st = ui.querySelector('.hst59'), wide = J().V59 && J().V59.mode === 'wide';
  if (wide && st) { if (c.parentNode !== st) st.appendChild(c); } else if (c.parentNode !== ui) ui.appendChild(c);
  if (!show) return; const ch = curCh(); let h, ready = false;
  if (!ch) h = '👑 <b>Bos Nasional</b>'; else { const p = chProg(ch); ready = p.ok; h = ready ? '📖 <b>Bab ' + ch.id + ' siap diklaim!</b>' : '📖 Bab ' + ch.id + ' <b>' + Math.round(p.p * 100) + '%</b><i style="--p:' + p.p * 100 + '%"></i>'; }
  const g = gardenReady(); if (g && !ready) h += ' · 🌾' + g;
  if (c.dataset.h !== h) { c.innerHTML = '<span>' + h + '</span>'; c.dataset.h = h; } c.classList.toggle('ready', ready);
  const tk = J().S.life515; if (tk && now() - (tk._at || 0) > 30000) { tk._at = now(); J().reg(JAMU); garden.tick(); aqApply(); }
} catch (e) {} }

// ===================== AVATAR BOS (sprite 3D berlapis: badan + item) =====================
const SKINS = [['#f6d5bd', 'Terang'], ['#e8b48f', 'Kuning langsat'], ['#c98a62', 'Sawo matang'], ['#a0663f', 'Cokelat'], ['#6e4429', 'Gelap']];
const SHIRTS = ['#1e88e5', '#e53935', '#43a047', '#fdd835', '#8e24aa', '#f5f5f5', '#263238', '#ff7043', '#00acc1'];
const PANTS = ['#37474f', '#1a237e', '#5d4037', '#212121', '#9e9e9e', '#00695c'];
const HIJABS = ['#009688', '#ec407a', '#5c6bc0', '#8d6e63', '#263238', '#ffb300', '#f5f5f5'];
const VCOL = ['#e53935', '#1e88e5', '#fafafa', '#263238', '#43a047', '#fdd835'];
// barang pakai: foto katalog = produk saja; setelah dibeli tampil DI avatar
const WEAR = [
  { id: 'jam', n: 'Jam Tangan Emas Klasik', ic: '⌚', cost: 4500000, slot: 'jam', d: 'Dipakai di pergelangan tangan kiri' },
  { id: 'kacamata', n: 'Kacamata Hitam Klasik', ic: '🕶️', cost: 900000, slot: 'kacamata', d: 'Gaya santai anti silau' },
  { id: 'topi', n: 'Topi Fedora Cokelat', ic: '👒', cost: 750000, slot: 'topi', d: 'Tidak bisa dipakai bareng hijab' },
  { id: 'batik', n: 'Kemeja Batik Parang', ic: '👔', cost: 1200000, slot: 'baju', d: 'Rapi buat kondangan & rapat' },
  { id: 'jas', n: 'Jas Formal Navy', ic: '🧥', cost: 3000000, slot: 'baju', d: 'Siap ketemu investor' },
  { id: 'sneaker', n: 'Sepatu Sneakers Putih', ic: '👟', cost: 1200000, slot: 'sepatu', d: 'Ringan buat jalan-jalan' },
  { id: 'pantofel', n: 'Sepatu Pantofel Kulit', ic: '👞', cost: 1800000, slot: 'sepatu', d: 'Mengkilap, cocok sama jas' },
  { id: 'tas', n: 'Tas Selempang Kulit', ic: '👜', cost: 2500000, slot: 'tas', d: 'Muat dompet & catatan stok' },
  { id: 'motor', n: 'Skuter Matik', ic: '🛵', cost: 18000000, slot: 'kend', d: 'Parkir di samping Bos', veh: 1 },
  { id: 'mobil', n: 'Mobil Keluarga', ic: '🚗', cost: 150000000, slot: 'kend', d: 'Parkir di samping Bos', veh: 1 }
];
const AV = { st: 'idle', meta: null, img: null, base: null, mask: null, cache: new Map(), cbs: [] };
function hexRGB(h) { const n = parseInt(String(h).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function avLoad(cb) {
  if (AV.st === 'ready') { if (cb) cb(); return; } if (cb) AV.cbs.push(cb); if (AV.st === 'loading') return; AV.st = 'loading';
  const Q = '?v=' + (window.GAME_VERSION || ''), li = s => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = s; });
  const px = i => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); };
  Promise.all([fetch('sprites3d/avatar515.json' + Q).then(r => r.json()), li('sprites3d/avatar515.png' + Q), li('sprites3d/avatar515_mask.png' + Q)])
    .then(([m, a, b]) => { AV.meta = m; AV.img = a; AV.base = px(a); AV.mask = px(b); AV.st = 'ready'; AV.cbs.splice(0).forEach(f => { try { f(); } catch (e) { J().loopErr(e); } }); })
    .catch(e => { AV.st = 'fail'; console.warn('avatar515 gagal dimuat', e && e.message); AV.cbs.splice(0).forEach(f => { try { f(); } catch (er) {} }); });
}
// potong & tint satu kotak atlas → kanvas (cache kecil LRU). cols: [R,G,B] untuk mask, atau one = satu warna untuk seluruh lapisan
function avRegion(r, cols, one) {
  const id = r.join(',') + '|' + (cols ? cols.join(';') : '') + '|' + (one || ''); let c = AV.cache.get(id); if (c) { AV.cache.delete(id); AV.cache.set(id, c); return c; }
  const [ax, ay, , , w, h] = r, W = AV.base.width, b = AV.base.data, m = AV.mask.data, out = new ImageData(w, h), o = out.data, REF = 214;
  const cs = cols ? cols.map(hexRGB) : null, oc = one ? hexRGB(one) : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const j = ((ay + y) * W + ax + x) * 4, i = (y * w + x) * 4, a = b[j + 3]; if (!a) continue;
    let R = b[j], G = b[j + 1], B = b[j + 2];
    if (oc) { R = Math.min(255, R * oc[0] / REF); G = Math.min(255, G * oc[1] / REF); B = Math.min(255, B * oc[2] / REF); }
    else if (cs) { const wr = m[j] / 255, wg = m[j + 1] / 255, wb = m[j + 2] / 255, ws = wr + wg + wb;
      if (ws > 0.04) { const k0 = Math.max(0, 1 - ws), ww = [wr, wg, wb]; let nr = R * k0, ng = G * k0, nb = B * k0;
        for (let q = 0; q < 3; q++) { const wq = ww[q]; if (wq <= 0 || !cs[q]) continue; const cc = cs[q]; nr += wq * Math.min(255, R * cc[0] / REF); ng += wq * Math.min(255, G * cc[1] / REF); nb += wq * Math.min(255, B * cc[2] / REF); }
        R = nr; G = ng; B = nb; } }
    o[i] = R; o[i + 1] = G; o[i + 2] = B; o[i + 3] = a; }
  c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(out, 0, 0);
  AV.cache.set(id, c); if (AV.cache.size > 80) AV.cache.delete(AV.cache.keys().next().value); return c;
}
const ROD_C = { bambu: '#c9a26b', karbon: '#2b2b2b', pro: '#1565c0', legenda: '#ffc107' };
function avState() { const L = LS(); if (!L.av || typeof L.av !== 'object') L.av = { made: 0, g: 'm', skin: 2, shirt: '#1e88e5', pants: '#37474f', hair: 'rambut', hc: '#009688', vc: '#e53935', eq: {} }; if (!L.av.eq) L.av.eq = {}; if (!Array.isArray(L.wear)) L.wear = []; return L.av; }
// gambar avatar: (x,y) = titik kaki; s = skala; fr = idle|wave|cast|reel|water|harvest
function drawAv(ctx, x, y, s, fr, A, o) {
  A = A || avState(); o = o || {};
  if (AV.st !== 'ready') { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y, 20 * s * 2, 6 * s * 2, 0, 0, 7); ctx.fill(); ctx.restore(); if (AV.st === 'idle') avLoad(); return null; }
  const G = AV.meta.g[A.g] || AV.meta.g.m, F = G.f[fr] || G.f.idle, eq = A.eq || {};
  const put = (r, cv) => { if (!r) return; if (cv) ctx.drawImage(cv, x + r[2] * s, y + r[3] * s, r[4] * s, r[5] * s); else ctx.drawImage(AV.img, r[0], r[1], r[4], r[5], x + r[2] * s, y + r[3] * s, r[4] * s, r[5] * s); };
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y - 2 * s, 46 * s, 11 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const skin = (SKINS[A.skin] || SKINS[2])[0];
  put(F.b, avRegion(F.b, [A.shirt, A.pants, skin]));
  if (eq.sepatu && F.o[eq.sepatu]) put(F.o[eq.sepatu]);
  if (eq.baju && F.o[eq.baju]) put(F.o[eq.baju]);
  if (eq.tas && F.o.tas) put(F.o.tas);
  const hij = A.g === 'f' && A.hair === 'hijab';
  if (A.g === 'f') { if (hij && F.o.hijab) put(F.o.hijab, avRegion(F.o.hijab, null, A.hc)); else if (F.o.rambut) put(F.o.rambut); }
  if (eq.topi && !hij && F.o.topi) put(F.o.topi, avRegion(F.o.topi, null, '#8a6a48'));
  if (eq.kacamata && F.o.kacamata) put(F.o.kacamata);
  if (eq.jam && F.o.jam) put(F.o.jam);
  if (F.o.rod && (fr === 'cast' || fr === 'reel')) put(F.o.rod, avRegion(F.o.rod, null, ROD_C[o.rod || LS().rod] || '#c9a26b'));
  if (F.o.can && fr === 'water') put(F.o.can); if (F.o.basket && fr === 'harvest') put(F.o.basket);
  const P = {}; Object.entries(F.p || {}).forEach(([k, v]) => { P[k] = [x + v[0] * s, y + v[1] * s]; }); P.head = [x + F.head[0] * s, y + F.head[1] * s]; return P;
}
function drawVeh(ctx, x, y, s, kind, color) { if (AV.st !== 'ready' || !AV.meta.veh[kind]) return; const r = AV.meta.veh[kind], cv = avRegion([r[0], r[1], 0, 0, r[2], r[3]], [color || '#e53935', null, null]);
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x + r[2] * s / 2, y - 4 * s, r[2] * s * 0.45, 10 * s, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.drawImage(cv, x, y - r[3] * s, r[2] * s, r[3] * s); }
function avPaint(root) { // kanvas statis: <canvas data-av="frame" data-sc data-veh>
  (root || document).querySelectorAll('canvas[data-av]').forEach(c => { const draw = () => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); const A = avState(), s = +(c.dataset.sc || 0.6);
    const vx = c.dataset.veh && A.eq.kend; if (vx) drawVeh(g, c.width * 0.42, c.height - 6, s * 0.9, A.eq.kend, A.vc);
    drawAv(g, vx ? c.width * 0.3 : c.width / 2, c.height - 8, s, c.dataset.av || 'idle'); };
    if (AV.st === 'ready') draw(); else avLoad(draw); });
}
const hijabOn = A => A.g === 'f' && A.hair === 'hijab';
const outfitFull = A => !!(A.eq.jam && A.eq.kacamata && A.eq.baju && A.eq.sepatu && A.eq.tas && (A.eq.topi || hijabOn(A)));
function outfitApply() { try { const A = avState(); J().fxAdd('traffic', outfitFull(A) ? 0.02 : 0, 9999, 'out515'); } catch (e) {} }
// ===================== KEBUN & DAPUR JAMU =====================
const garden = {
  gh: () => GH[LS().gh] || GH[0],
  rate(p, pl) { const L = LS(), gh = garden.gh(), se = SEASON(); let r = gh.grow * (p.fert ? 1.4 : 1) * (p.pest ? 0.5 : 1);
    if (pl.se && pl.se !== se && !gh.allSeason) r *= 0.5; if (setsDone(L).includes('hobi')) r *= 1.12; if (L.gboost > now()) r *= 1.25; return r / (pl.m * 60000); },
  tick() { const L = LS(), t = now(), gh = garden.gh();
    L.plots.forEach(p => { if (!p) return; const pl = PLANTS.find(x => x.id === p.id); if (!pl) return; const t0 = p.t || t; if (t <= t0) return;
      const wetEnd = Math.min(t, Math.max(t0, p.wet || 0)), wetMs = Math.max(0, wetEnd - t0), dryMs = (t - t0) - wetMs;
      if (p.g < 1) { p.g = Math.min(1, p.g + garden.rate(p, pl) * (wetMs + dryMs * 0.3));
        const mins = (t - t0) / 60000; if (!p.pest && p.g < 0.9 && Math.random() < 1 - Math.pow(1 - 0.03 * gh.pest, Math.min(mins, 30))) { p.pest = true; } }
      p.t = t; }); },
  state(p) { if (!p) return 'kosong'; if (p.g >= 1) return 'panen'; if (p.pest) return 'hama'; if ((p.wet || 0) < now()) return 'kering'; return 'tumbuh'; },
  plotsN: () => garden.gh().plots,
  html() { const L = LS(), J5 = J(), gh = garden.gh(), se = SEASON(); garden.tick(); while (L.plots.length < gh.plots) L.plots.push(null);
    const ready = L.plots.filter(p => p && p.g >= 1).length, dry = L.plots.filter(p => p && p.g < 1 && (p.wet || 0) < now()).length;
    let h = tip('kebun', 'Tanam → siram 💧 → tunggu tumbuh → panen. Rempah bisa diracik di Dapur Jamu jadi produk rak Herbal & Jamu!')
      + '<div class="gtop515"><canvas class="avc515" id="gav515" width="150" height="170" data-av="idle" data-sc="0.42"></canvas><div class="ginfo515"><div class="ttl515">' + gh.ic + ' ' + gh.n + '</div>'
      + '<div class="chips515"><span>' + (se === 'hujan' ? '🌧️ Musim hujan' : '☀️ Musim kemarau') + '</span><span>🌱 ' + L.plots.filter(Boolean).length + '/' + gh.plots + ' petak</span>' + (L.gboost > now() ? '<span class="hot">⚡ Subur +25%</span>' : '') + (setsDone(L).includes('hobi') ? '<span>🔭 Set Hobi +12%</span>' : '') + '</div>'
      + '<div class="row515">' + (gh.plots >= 6 || L.gh >= 2 ? '<button class="btn sec small" data-gall="1"' + (dry ? '' : ' disabled') + '>💧 Siram semua (' + dry + ')</button>' : '') + (ready ? '<button class="btn small" data-hall="1">🧺 Panen semua (' + ready + ')</button>' : '') + '</div></div></div>'
      + '<div class="plots515">' + L.plots.map((p, i) => { const st = garden.state(p), pl = p && PLANTS.find(x => x.id === p.id);
        if (!p) return '<button class="plot515 empty" data-pl="' + i + '"><span class="soil"></span><b>＋ Tanam</b></button>';
        const stage = p.g >= 1 ? pl.ic : p.g > 0.5 ? '🌿' : p.g > 0.15 ? '🌱' : '🫘';
        return '<button class="plot515 ' + st + '" data-pl="' + i + '"><span class="soil' + ((p.wet || 0) > now() ? ' wet' : '') + '"></span><span class="pic" style="--s:' + (0.6 + Math.min(1, p.g) * 0.5) + '">' + stage + '</span>'
          + (p.pest ? '<span class="pest">🐛</span>' : '') + (p.fert ? '<span class="fert">✨</span>' : '') + '<small>' + pl.n + '</small>' + bar(p.g, st === 'panen' ? '#ffb300' : st === 'kering' ? '#a1887f' : '#66bb6a')
          + '<em>' + (st === 'panen' ? '🧺 Panen!' : st === 'hama' ? '🐛 Semprot' : st === 'kering' ? '💧 Siram' : Math.round(p.g * 100) + '%') + '</em></button>'; }).join('') + '</div>';
    // gudang hasil kebun
    const inv = Object.entries(L.harv).filter(([, n]) => n > 0);
    h += '<h3 class="h515">🧺 Gudang Kebun</h3>' + (inv.length ? '<div class="inv515">' + inv.map(([id, n]) => { const pl = PLANTS.find(x => x.id === id); return pl ? '<div class="iv515"><span>' + pl.ic + '</span><b>' + pl.n + '</b><small>×' + n + (pl.herb ? ' · rempah' : '') + '</small><button class="btn sec small" data-sell="' + id + '">Jual ' + J5.rpShort(pl.sell * n) + '</button></div>' : ''; }).join('') + '</div>' : '<p class="muted515">Belum ada hasil panen.</p>');
    // dapur jamu
    const shelf = J5.shelfHas('herbal');
    h += '<h3 class="h515">🍵 Dapur Jamu Bos</h3>' + tip('jamu', 'Jamu racikanmu masuk stok rak Herbal & Jamu dan dijual ke pelanggan (ditandai ⭐ produk sendiri). Ini minuman tradisional rumahan, bukan obat.')
      + (shelf ? '' : '<div class="warn515">⚠️ Rak <b>Herbal & Jamu</b> belum dipasang. Jamu tetap tersimpan di stok, tapi baru laku setelah raknya dibuka (Upgrade & Rak).</div>')
      + '<div class="rec515">' + JAMU.concat([BAITREC]).map(r => { const ok = Object.entries(r.need).every(([k, n]) => (L.harv[k] | 0) >= n), isB = r === BAITREC;
        return '<div class="rc515' + (ok ? ' ok' : '') + '"><span class="ric">' + (isB ? r.ic : r.emoji) + '</span><div><b>' + (isB ? r.n : r.name) + '</b><small>' + Object.entries(r.need).map(([k, n]) => { const pl = PLANTS.find(x => x.id === k); return pl.ic + ' ' + (L.harv[k] | 0) + '/' + n; }).join(' · ') + ' → ' + r.out + (isB ? ' umpan' : ' ' + r.unit.split(' ')[0]) + (isB ? '' : ' · jual ' + J5.rp(r.sell)) + '</small></div>'
          + '<button class="btn small' + (ok ? '' : ' sec') + '" data-craft="' + (isB ? 'bait' : r.id) + '"' + (ok ? '' : ' disabled') + '>Racik</button></div>'; }).join('') + '</div>'
      + '<p class="muted515">🛒 Stok jamu di rak sekarang: ' + JAMU.map(j => j.emoji + ' ' + J5.qty(j.id)).join(' · ') + '</p>';
    // rumah kaca
    const nx = GH[L.gh + 1];
    h += '<h3 class="h515">🏡 Rumah Kaca</h3><div class="ghs515">' + GH.map((g, i) => '<div class="gh515' + (i === L.gh ? ' cur' : i < L.gh ? ' done' : '') + '"><span>' + g.ic + '</span><b>' + g.n + '</b><small>' + g.plots + ' petak · tumbuh ×' + String(g.grow).replace('.', ',') + (g.pest < 1 ? ' · hama ↓' : '') + (g.wet > 1 ? ' · air awet' : '') + (g.allSeason ? ' · semua musim' : '') + '</small></div>').join('') + '</div>'
      + (nx ? (LS().ul.rumahkaca ? '<button class="btn" data-ghup="1">⬆️ Bangun ' + nx.n + ' · ' + J5.rp(nx.cost) + '</button>' : '<p class="muted515">🔒 Rumah kaca terbuka di Bab 3.</p>') : '<p class="muted515">✅ Rumah kaca sudah maksimal.</p>');
    return h; },
  plant(i) { const L = LS(), J5 = J(), se = SEASON(), gh = garden.gh(), lv = J5.S.level | 0;
    const list = PLANTS.map(pl => { const off = pl.se && pl.se !== se && !gh.allSeason, lock = pl.id === 'anggrek' && L.gh < 1, free = (L.seeds[pl.id] | 0) > 0;
      return '<button class="seed515' + (off ? ' off' : '') + '" data-seed="' + pl.id + '"' + (lock ? ' disabled' : '') + '><span>' + pl.ic + '</span><b>' + pl.n + '</b><small>' + (free ? '🎁 bibit gratis ×' + L.seeds[pl.id] : J5.rp(pl.seed)) + ' · ' + pl.m + ' mnt' + (pl.herb ? ' · 🍵 rempah' : '') + (pl.se ? (off ? ' · ⚠️ di luar musim (lambat)' : ' · 🌟 musimnya!') : '') + (lock ? ' · 🔒 rumah kaca' : '') + '</small></button>'; }).join('');
    J5.modal('<h2>🌱 Pilih bibit</h2><p class="muted515">Rempah 🍵 bisa diracik jadi jamu. Tanaman musiman tumbuh lebih cepat di musimnya.</p><div class="seeds515">' + list + '</div><div class="row end">' + '<button class="btn sec" data-back="1">Kembali</button></div>', true);
    $$('#mbox [data-seed]').forEach(b => b.onclick = () => { const pl = PLANTS.find(x => x.id === b.dataset.seed); if (!pl) return;
      if ((L.seeds[pl.id] | 0) > 0) L.seeds[pl.id]--; else if (!pay(pl.seed)) return;
      L.plots[i] = { id: pl.id, g: 0, wet: 0, fert: false, pest: false, t: now() }; J5.SFX.pop(); save(); open('kebun'); });
    $('#mbox [data-back]').onclick = () => open('kebun'); },
  act(i, el) { const L = LS(), J5 = J(), p = L.plots[i]; if (!p) return garden.plant(i);
    const st = garden.state(p), pl = PLANTS.find(x => x.id === p.id);
    if (st === 'panen') return garden.harvest([i], el);
    if (st === 'hama') { if (!pay(30000)) return; p.pest = false; L.pestN++; snd.water(); burst(el, ['💨', '✨'], 8); J5.toast('🐛 Hama dibasmi (Rp30 rb).', 1800); save(); return open('kebun'); }
    if (st === 'kering') { garden.tick(); p.wet = now() + 6 * 60000 * garden.gh().wet; snd.water(); burst(el, ['💧', '💦'], 10); avAct('water'); save(); return setTimeout(() => open('kebun'), 650); }
    // tumbuh: tawarkan pupuk
    J5.modal('<h2>' + pl.ic + ' ' + pl.n + '</h2>' + bar(p.g, '#66bb6a', Math.round(p.g * 100) + '% tumbuh') + '<p>' + ((p.wet || 0) > now() ? '💧 Tanah masih basah ±' + Math.ceil(((p.wet || 0) - now()) / 60000) + ' mnt lagi.' : '') + '</p>'
      + (p.fert ? '<p>✨ Sudah dipupuk: tumbuh +40% & hasil +1.</p>' : '<button class="btn" data-fert="1">✨ Pupuk organik · Rp50 rb (tumbuh +40%, hasil +1)</button>')
      + '<div class="row end"><button class="btn sec" data-back="1">Kembali</button></div>');
    const f = $('#mbox [data-fert]'); if (f) f.onclick = () => { if (!pay(50000)) return; p.fert = true; J5.SFX.ding(); save(); open('kebun'); };
    $('#mbox [data-back]').onclick = () => open('kebun'); },
  harvest(idx, el) { const L = LS(), J5 = J(); let got = [], xp = 0; garden.tick();
    idx.forEach(i => { const p = L.plots[i]; if (!p || p.g < 1) return; const pl = PLANTS.find(x => x.id === p.id); const n = pl.y[0] + Math.floor(Math.random() * (pl.y[1] - pl.y[0] + 1)) + (p.fert ? 1 : 0);
      L.harv[pl.id] = (L.harv[pl.id] | 0) + n; L.harvN++; xp += 4 + Math.round(pl.m / 4); got.push(pl.ic + '×' + n); L.plots[i] = null; });
    if (!got.length) return; J5.addXP(xp); snd.coin(); burst(el || $('#gav515'), ['🌾', '✨', '⭐'], 12); avAct('harvest'); achCheck(); save();
    J5.toast('🧺 Panen: ' + got.join(' ') + ' · +' + xp + ' XP', 2600); setTimeout(() => open('kebun'), 700); },
  craft(id) { const L = LS(), J5 = J(); const r = id === 'bait' ? BAITREC : JAMU.find(x => x.id === id); if (!r) return;
    if (!Object.entries(r.need).every(([k, n]) => (L.harv[k] | 0) >= n)) return J5.SFX.err();
    Object.entries(r.need).forEach(([k, n]) => { L.harv[k] -= n; });
    if (r === BAITREC) { L.bait.rempah += r.out; save(); reward({ ic: '🟤', t: 'Pelet Rempah jadi!', sub: '+' + r.out + ' umpan spesial. Ikan langka & legenda lebih sering menyambar.', then: () => open('kebun') }); return; }
    J5.reg(JAMU); J5.addStock(r.id, r.out); L.craftN++; L.jamuN += r.out; J5.addXP(10); achCheck(); save();
    reward({ ic: r.emoji, t: r.name, sub: '+' + r.out + ' ' + r.unit.split(' ')[0] + ' masuk stok rak Herbal & Jamu ⭐', xp: 10, extra: J5.shelfHas('herbal') ? '🛒 Siap dijual ' + J5.rp(r.sell) + '/' + r.unit.split(' ')[0] : '⚠️ Buka rak Herbal & Jamu dulu supaya laku', then: () => open('kebun') }); },
  bind() { const L = LS(), J5 = J();
    $$('#mbox [data-pl]').forEach(b => b.onclick = () => { J5.SFX.click(); garden.act(+b.dataset.pl, b); });
    const ga = $('#mbox [data-gall]'); if (ga) ga.onclick = () => { garden.tick(); L.plots.forEach(p => { if (p && p.g < 1 && (p.wet || 0) < now()) p.wet = now() + 6 * 60000 * garden.gh().wet; }); snd.water(); burst(ga, ['💧', '💦'], 14); avAct('water'); save(); setTimeout(() => open('kebun'), 650); };
    const ha = $('#mbox [data-hall]'); if (ha) ha.onclick = () => garden.harvest(L.plots.map((p, i) => p && p.g >= 1 ? i : -1).filter(i => i >= 0), ha);
    $$('#mbox [data-sell]').forEach(b => b.onclick = () => { const pl = PLANTS.find(x => x.id === b.dataset.sell), n = L.harv[pl.id] | 0; if (!n) return; earn(pl.sell * n); L.harv[pl.id] = 0; snd.coin(); burst(b, ['💰'], 6); J5.toast('💰 Terjual ' + pl.n + ' ×' + n + ' = ' + J5.rp(pl.sell * n), 2200); save(); setTimeout(() => open('kebun'), 300); });
    $$('#mbox [data-craft]').forEach(b => b.onclick = () => { b.disabled = true; garden.craft(b.dataset.craft); });
    const gu = $('#mbox [data-ghup]'); if (gu) gu.onclick = () => { const nx = GH[L.gh + 1]; if (!nx || !pay(nx.cost)) return; L.gh++; while (L.plots.length < nx.plots) L.plots.push(null); save(); reward({ ic: nx.ic, t: nx.n + ' berdiri!', sub: nx.plots + ' petak · tumbuh lebih cepat' + (nx.allSeason ? ' · semua musim' : ''), big: true, then: () => open('kebun') }); };
    avPaint($('#mbox')); }
};
function gardenReady() { try { const L = J().S && J().S.life515; if (!L) return 0; garden.tick(); return L.plots.filter(p => p && p.g >= 1).length; } catch (e) { return 0; } }
// animasi singkat avatar di kanvas kebun (siram / panen)
function avAct(fr) { const c = $('#gav515'); if (!c || AV.st !== 'ready') return; const g = c.getContext('2d'), t0 = performance.now(), drops = [];
  const step = t => { if (!c.isConnected) return; const k = (t - t0) / 900; g.clearRect(0, 0, c.width, c.height);
    const P = drawAv(g, c.width / 2 + 10, c.height - 8, 0.42, k < 1 ? fr : 'idle');
    if (k < 1 && fr === 'water' && P && P.spout) { if (Math.random() < 0.8) drops.push({ x: P.spout[0], y: P.spout[1], vx: -0.6 - Math.random(), vy: 0.5 + Math.random() }); }
    drops.forEach(d => { d.x += d.vx; d.y += d.vy; d.vy += 0.25; g.fillStyle = '#4fc3f7'; g.beginPath(); g.ellipse(d.x, d.y, 2, 3, 0, 0, 7); g.fill(); });
    if (k < 1.3) requestAnimationFrame(step); };
  requestAnimationFrame(step); }

// ===================== MEMANCING =====================
const fishing = { st: 'idle', raf: 0, last: 0, T: 0, cur: null, bob: null, tension: 0.3, prog: 0, slack: 0, surge: 0, surgeT: 2, waitT: 0, biteT: 0, holding: false, castT: 0, msg: '', res: null, splash: [] };
const spotOf = id => SPOTS.find(s => s.id === id) || SPOTS[0];
const spotOpen = s => !!LS().ul[s.need];
const rodOf = () => RODS.find(r => r.id === LS().rod) || RODS[0];
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; }
function weekProg() { try { const wk = J().weekKey(), d0 = new Date(wk + 'T00:00:00+07:00').getTime(); return Math.max(0.05, Math.min(1, (now() - d0) / (7 * 864e5))); } catch (e) { return 0.5; } }
function npcBoard(wk, prog) { const L = LS(), mk = Math.max(...SPOTS.filter(spotOpen).map(s => s.k), 1);
  return NPCF.map(n => ({ n: n.n, ic: n.ic, kg: Math.round(n.b * (0.7 + 0.6 * hash(wk + n.n)) * (1 + (mk - 1) * 0.8) * (0.25 + 0.75 * prog) * 10) / 10 })); }
function board(wk, prog) { const L = LS(), me = { n: 'Kamu', ic: '⭐', kg: Math.round(tourScore(L) * 10) / 10, me: 1 }; return npcBoard(wk, prog).concat(me).sort((a, b) => b.kg - a.kg); }
const PRIZE = [5000000, 2500000, 1000000];
function tourRoll() { const L = LS(), wk = J().weekKey(); if (!L.tour.wk) { L.tour.wk = wk; return; } if (L.tour.wk === wk) return;
  const sc = tourScore(L); if (sc > 0) { const b = board(L.tour.wk, 1), rank = b.findIndex(x => x.me) + 1; L.tourPrize = { wk: L.tour.wk, rank, kg: Math.round(sc * 10) / 10, cash: PRIZE[rank - 1] || 200000 }; L.tourBest = Math.max(L.tourBest, sc); }
  L.tour = { wk, top: [] }; }
function chooseFish(spot) { const L = LS(), night = isNight(), w = wx(), rod = rodOf(), bait = BAITS.find(b => b.id === L.baitSel) || BAITS[0], arr = [{ w: 5, junk: 1 }];
  FISH.filter(f => f.spot === spot).forEach(f => { let x = [60, 22, 7, 1.4][f.r];
    const tmOk = !f.tm || (f.tm === 'n') === night; x *= f.tm ? (tmOk ? 2 : 0.3) : 1;
    const wxOk = !f.wx || f.wx === w || (f.wx === 'hujan' && w === 'badai'); x *= f.wx ? (wxOk ? 2.5 : 0.5) : 1;
    if (f.r === 3 && (!tmOk || !wxOk)) x = 0; if (f.r >= 1) x *= bait.rare * (1 + rod.luck * 0.4 * f.r); if (f.r === 3 && bait.id === 'rempah') x *= 1.6;
    arr.push({ w: x, f }); });
  const o = pickW(arr); if (o.junk) return { junk: JUNK[Math.floor(Math.random() * JUNK.length)] };
  const f = o.f; return { f, kg: Math.round((f.kg[0] + (f.kg[1] - f.kg[0]) * Math.pow(Math.random(), 1.6)) * 100) / 100 }; }
function fishHtml() { const L = LS(), J5 = J(), sp = spotOf(L.spot), rod = rodOf(); tourRoll();
  if (!spotOpen(sp)) L.spot = 'kolam';
  let h = tip('mancing', 'Lempar kail, tunggu pelampung tenggelam lalu TARIK. Saat bertarung, TAHAN tombol untuk menggulung, jaga ketegangan di zona hijau — terlalu kencang senar putus, terlalu kendor ikan kabur!');
  if (L.tourPrize) h += '<div class="card515 gold tp515"><b>🏆 Hasil turnamen minggu lalu: peringkat ' + L.tourPrize.rank + ' (' + String(L.tourPrize.kg).replace('.', ',') + ' kg)</b><button class="btn small pulse515" data-tprize="1">Ambil ' + J5.rp(L.tourPrize.cash) + '</button></div>';
  h += '<div class="spots515">' + SPOTS.map(s => { const op = spotOpen(s), ch = CH.find(c => c.unlock.includes(s.need)); return '<button class="sp515' + (s.id === L.spot ? ' on' : '') + (op ? '' : ' lock') + '" data-spot="' + s.id + '"' + (op ? '' : ' disabled') + '><span>' + (op ? s.ic : '🔒') + '</span><b>' + s.n + '</b><small>' + (op ? FISH.filter(f => f.spot === s.id && L.fish[f.id]).length + '/' + FISH.filter(f => f.spot === s.id).length + ' ikan' : 'Bab ' + (ch ? ch.id : '?')) + '</small></button>'; }).join('') + '</div>';
  h += '<div class="chips515"><span>' + (isNight() ? '🌙 Malam' : '☀️ Siang') + '</span><span>' + (WXN[wx()] || wx()) + '</span><span>' + rod.ic + ' ' + rod.n + '</span>' + BAITS.map(b => '<button class="bt515' + (L.baitSel === b.id ? ' on' : '') + '" data-bait="' + b.id + '">' + b.ic + ' ' + (L.bait[b.id] | 0) + '</button>').join('') + '</div>';
  h += '<div class="fishwrap515"><canvas id="fcv515" width="600" height="320"></canvas><div class="fhud515"><div class="tens515" id="ften515"><i class="band"></i><i class="needle"></i><span>Ketegangan</span></div><div class="fprog515" id="fpro515"><i></i><span>Tarikan</span></div></div><div class="fmsg515" id="fmsg515"></div><div class="fres515 hidden" id="fres515"></div></div>'
    + '<button class="btn big515 fbtn515" id="fbtn515">🎣 Lempar kail</button>';
  // turnamen
  const b = board(L.tour.wk || J5.weekKey(), weekProg()), myR = b.findIndex(x => x.me) + 1;
  h += '<h3 class="h515">🏆 Turnamen Mingguan Pak Darto</h3><p class="muted515">Skor = total berat 3 ikan terberatmu minggu ini. Reset tiap Senin (WIB). Hadiah: ' + PRIZE.map(J5.rpShort).join(' / ') + ', ikut serta ' + J5.rpShort(200000) + '.</p><div class="lb515">'
    + b.map((x, i) => '<div class="' + (x.me ? 'me' : '') + '"><b>#' + (i + 1) + '</b><span>' + x.ic + ' ' + x.n + '</span><em>' + String(x.kg).replace('.', ',') + ' kg</em></div>').join('') + '</div>'
    + '<p class="muted515">3 ikan terberatmu: ' + ((L.tour.top || []).length ? L.tour.top.map(k => String(k).replace('.', ',') + ' kg').join(' + ') : 'belum ada') + '</p>';
  // akuarium
  const aqB = aqBonus();
  h += '<h3 class="h515">🐠 Akuarium Kantor (' + L.aq.length + '/' + L.aqCap + ') · pelanggan +' + String(Math.round(aqB * 1000) / 10).replace('.', ',') + '% sabar</h3><div class="aq515"><canvas id="aqcv515" width="560" height="120"></canvas></div><div class="aql515">'
    + L.aq.map((a, i) => { const f = FISH.find(x => x.id === a.id) || { ic: '🐟', n: a.id, r: 0 }; return '<span style="--c:' + RAR[f.r].c + '">' + f.ic + ' ' + f.n + ' ' + String(a.kg).replace('.', ',') + ' kg <button data-aqrm="' + i + '" aria-label="Lepas">✕</button></span>'; }).join('') + '</div>'
    + (L.aqCap < 8 ? '<button class="btn sec small" data-aqup="1">⬆️ Akuarium lebih besar (' + (L.aqCap + 2) + ' slot) · ' + J5.rp(L.aqCap === 4 ? 2000000 : 6000000) + '</button>' : '');
  // joran & umpan
  h += '<h3 class="h515">🎣 Toko Pancing</h3><div class="shop515">' + RODS.map(r => { const own = L.rods.includes(r.id), lock = r.ch && !L.chDone.includes(r.ch);
    return '<div class="sh515' + (L.rod === r.id ? ' on' : '') + '"><span>' + r.ic + '</span><b>' + r.n + '</b><small>gulung ' + Math.round(r.reel * 100) + ' · kontrol ' + Math.round((1.3 - r.ctl) * 100) + ' · hoki +' + Math.round(r.luck * 40) + '%</small>'
      + (own ? (L.rod === r.id ? '<em>Dipakai</em>' : '<button class="btn small sec" data-rod="' + r.id + '">Pakai</button>') : lock ? '<em>🔒 Bab ' + r.ch + '</em>' : '<button class="btn small" data-rodbuy="' + r.id + '">' + J5.rpShort(r.cost) + '</button>') + '</div>'; }).join('')
    + BAITS.filter(b => b.cost).map(b => '<div class="sh515"><span>' + b.ic + '</span><b>' + b.n + ' ×' + b.qty + '</b><small>' + b.d + '</small><button class="btn small" data-baitbuy="' + b.id + '">' + J5.rpShort(b.cost) + '</button></div>').join('') + '</div>';
  return h; }
function aqBonus() { const L = LS(); return Math.min(0.08, L.aq.reduce((a, x) => { const f = FISH.find(y => y.id === x.id); return a + [0.005, 0.01, 0.02, 0.03][f ? f.r : 0]; }, 0)); }
function aqApply() { try { J().fxAdd('patience', aqBonus(), 9999, 'aq515'); } catch (e) {} }
function fishBind() { const L = LS(), J5 = J();
  $$('#mbox [data-spot]').forEach(b => b.onclick = () => { L.spot = b.dataset.spot; J5.SFX.click(); save(); open('mancing'); });
  $$('#mbox [data-bait]').forEach(b => b.onclick = () => { L.baitSel = b.dataset.bait; J5.SFX.click(); save(); open('mancing'); });
  const tp = $('#mbox [data-tprize]'); if (tp) tp.onclick = () => { const p = L.tourPrize; if (!p) return; earn(p.cash); if (p.rank === 1) L.tourWins++; L.tourPrize = null; achCheck(); save(); reward({ ic: p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : '🎗️', t: 'Turnamen: peringkat ' + p.rank, sub: 'Total ' + String(p.kg).replace('.', ',') + ' kg', cash: p.cash, big: p.rank <= 3, then: () => open('mancing') }); };
  $$('#mbox [data-aqrm]').forEach(b => b.onclick = () => { L.aq.splice(+b.dataset.aqrm, 1); aqApply(); J5.SFX.pop(); save(); open('mancing'); });
  const au = $('#mbox [data-aqup]'); if (au) au.onclick = () => { if (!pay(L.aqCap === 4 ? 2000000 : 6000000)) return; L.aqCap += 2; snd.coin(); save(); open('mancing'); };
  $$('#mbox [data-rod]').forEach(b => b.onclick = () => { L.rod = b.dataset.rod; J5.SFX.click(); save(); open('mancing'); });
  $$('#mbox [data-rodbuy]').forEach(b => b.onclick = () => { const r = RODS.find(x => x.id === b.dataset.rodbuy); if (!r || !pay(r.cost)) return; L.rods.push(r.id); L.rod = r.id; save(); reward({ ic: r.ic, t: r.n, sub: 'Joran baru terpasang! Gulungan lebih cepat & ikan langka lebih sering.', then: () => open('mancing') }); });
  $$('#mbox [data-baitbuy]').forEach(b => b.onclick = () => { const x = BAITS.find(y => y.id === b.dataset.baitbuy); if (!x || !pay(x.cost)) return; L.bait[x.id] += x.qty; L.baitSel = x.id; snd.coin(); save(); open('mancing'); });
  fishStart(); }
function fishStart() { const c = $('#fcv515'), btn = $('#fbtn515'); if (!c) return; Object.assign(fishing, { st: 'idle', res: null, splash: [], tension: 0.3, prog: 0, holding: false });
  fishing.bob = null; avLoad();
  const down = e => { e.preventDefault(); fishing.holding = true; fishPress(); }, up = e => { fishing.holding = false; };
  btn.onpointerdown = down; btn.onpointerup = up; btn.onpointerleave = up; btn.onpointercancel = up; btn.oncontextmenu = e => e.preventDefault();
  c.onpointerdown = down; c.onpointerup = up; c.onpointerleave = up;
  const kd = e => { if (e.code === 'Space' && $('#fcv515')) { e.preventDefault(); if (!fishing.holding) { fishing.holding = true; fishPress(); } } }, ku = e => { if (e.code === 'Space') fishing.holding = false; };
  window.removeEventListener('keydown', fishing.kd || kd); window.removeEventListener('keyup', fishing.ku || ku); fishing.kd = kd; fishing.ku = ku; window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  cancelAnimationFrame(fishing.raf); fishing.last = performance.now(); fishing.raf = requestAnimationFrame(fishLoop); fishUI(); }
function fishPress() { const L = LS(), J5 = J(), st = fishing.st;
  if (st === 'idle' || st === 'done') {
    if ((L.bait[L.baitSel] | 0) <= 0) { const alt = BAITS.find(b => (L.bait[b.id] | 0) > 0); if (alt) { L.baitSel = alt.id; } else { fishing.holding = false; J5.SFX.err(); return fishMsg('🪱 Umpan habis! Beli di Toko Pancing di bawah.'); } }
    L.bait[L.baitSel]--; fishing.st = 'cast'; fishing.castT = 0; fishing.res = null; const r = $('#fres515'); if (r) r.classList.add('hidden');
    fishing.cur = chooseFish(L.spot); fishing.bob = { x: 150 + Math.random() * 140, y: 0 }; J5.tone(300, 0.25, 'sine', 0.05, 0, 900); fishing.holding = false; L.casts = (L.casts | 0) + 1; fishMsg(''); return; }
  if (st === 'bite') { fishing.st = 'fight'; const f = fishing.cur.f; fishing.tension = 0.5; fishing.prog = 0.12; fishing.slack = 0; fishing.surge = 0; fishing.surgeT = 1 + Math.random() * 1.5;
    if (fishing.cur.junk) fishing.pw = 0.15; else fishing.pw = f.pw; J5.SFX.ok(); fishMsg(fishing.cur.junk ? 'Ringan sekali…' : f.r >= 2 ? '⚠️ Tarikannya kuat banget!' : 'Strike! Tahan & jaga di zona hijau'); return; }
  if (st === 'wait') { fishing.st = 'idle'; fishing.holding = false; fishMsg('Terlalu cepat ditarik! Umpan hilang 😅'); J5.SFX.err(); } }
function fishMsg(t) { const m = $('#fmsg515'); if (m) { m.textContent = t; m.classList.toggle('on', !!t); } }
function fishUI() { const b = $('#fbtn515'); if (!b) return; const st = fishing.st;
  const lbl = st === 'idle' || st === 'done' ? '🎣 Lempar kail' : st === 'cast' ? '…melempar' : st === 'wait' ? '⏳ Tunggu umpan dimakan…' : st === 'bite' ? '❗ TARIK SEKARANG!' : '🌀 TAHAN untuk menggulung';
  if (b.dataset.l !== lbl) { b.textContent = lbl; b.dataset.l = lbl; } b.classList.toggle('bite', st === 'bite'); b.classList.toggle('fight', st === 'fight');
  const tn = $('#ften515'), pr = $('#fpro515'), rod = rodOf(), bw = 0.3 + (1 - rod.ctl) * 0.35, lo = 0.55 - bw / 2;
  if (tn) { tn.style.setProperty('--lo', lo * 100 + '%'); tn.style.setProperty('--bw', bw * 100 + '%'); tn.style.setProperty('--t', fishing.tension * 100 + '%'); tn.classList.toggle('hot', fishing.tension > lo + bw); tn.classList.toggle('on', st === 'fight'); }
  if (pr) { pr.style.setProperty('--p', fishing.prog * 100 + '%'); pr.classList.toggle('on', st === 'fight'); } }
function fishLoop(t) { const c = $('#fcv515'); if (!c) { cancelAnimationFrame(fishing.raf); return; }
  const dt = Math.min(0.05, (t - fishing.last) / 1000); fishing.last = t; fishing.T += dt; const F = fishing, J5 = J(), rod = rodOf();
  try {
    if (F.st === 'cast') { F.castT += dt; if (F.castT > 0.75) { F.st = 'wait'; F.waitT = 1.2 + Math.random() * 3.2; snd.splash(); F.splash.push({ x: F.bob.x, y: 0, t: 0 }); } }
    else if (F.st === 'wait') { F.waitT -= dt; if (F.waitT <= 0) { F.st = 'bite'; F.biteT = 1.15; snd.bite(); fishMsg('❗ Pelampung tenggelam — TARIK!'); } }
    else if (F.st === 'bite') { F.biteT -= dt; if (F.biteT <= 0) { F.st = 'idle'; fishMsg('Ikan lepas… kurang cepat menarik.'); J5.SFX.err(); } }
    else if (F.st === 'fight') { const pw = F.pw, bw = 0.3 + (1 - rod.ctl) * 0.35, lo = 0.55 - bw / 2, hi = lo + bw;
      F.surgeT -= dt; if (F.surgeT <= 0 && F.surge <= 0) { F.surge = 0.5 + Math.random() * 0.7 * (0.5 + pw); F.surgeT = 0.8 + Math.random() * (2.6 - pw * 1.4); if (pw > 0.3) { snd.splash(); F.splash.push({ x: F.bob.x, y: 0, t: 0 }); } }
      if (F.surge > 0) F.surge -= dt;
      const pull = F.surge > 0 ? (0.5 + pw * 0.9) * (1.15 - rod.str * 0.25) : 0;
      if (F.holding) F.tension += (0.42 + pw * 0.45 + pull) * dt; else F.tension -= (0.6 - pull * 0.6) * dt;
      F.tension = Math.max(0, F.tension);
      if (F.tension >= lo && F.tension <= hi) { F.prog += rod.reel * (1.2 - pw * 0.7) * dt * (F.holding ? 1 : 0.35); if (F.holding && Math.random() < 0.3) snd.reel(); }
      else if (F.tension > hi) F.prog += rod.reel * 0.25 * dt; else F.prog -= 0.05 * dt;
      if (F.surge > 0) F.prog -= 0.05 * pw * dt;
      F.prog = Math.max(0, F.prog);
      F.slack = F.tension < 0.1 ? F.slack + dt : 0;
      if (F.tension >= 1) { F.st = 'idle'; snd.snap(); fishMsg('💥 Senar putus! Jangan tahan terlalu lama saat ikan menyentak.'); burst(c, ['💥'], 6); }
      else if (F.slack > 2) { F.st = 'idle'; J5.SFX.err(); fishMsg('🐟 Senar kendor, ikannya kabur…'); }
      else if (F.prog >= 1) { F.st = 'done'; F.holding = false; fishCaught(); } }
  } catch (e) { J5.loopErr(e); }
  fishDraw(c); fishUI(); fishing.raf = requestAnimationFrame(fishLoop); }
function fishCaught() { const L = LS(), J5 = J(), cur = fishing.cur, el = $('#fres515'); if (!el) return;
  if (cur.junk) { L.junkN++; J5.addXP(1); fishMsg(''); el.innerHTML = '<div class="fr515"><span class="big">' + cur.junk.ic + '</span><b>' + cur.junk.n + '</b><small>Sampah dibersihkan dari air · +1 XP</small><button class="btn small" data-fok="1">Buang ke tempat sampah</button></div>'; el.classList.remove('hidden'); el.querySelector('[data-fok]').onclick = () => { el.classList.add('hidden'); fishing.st = 'idle'; }; save(); return; }
  const f = cur.f, kg = cur.kg, rec = L.fish[f.id] || { n: 0, best: 0 }, first = !rec.n, best = kg > rec.best;
  rec.n++; rec.best = Math.max(rec.best, kg); L.fish[f.id] = rec; L.fishN++; if (f.r >= 1) L.rareN++; if (f.r >= 3) L.legN++;
  tourRoll(); L.tour.top = (L.tour.top || []).concat(kg).sort((a, b) => b - a).slice(0, 3);
  const xp = [5, 15, 40, 120][f.r] + (first ? 10 : 0); J5.addXP(xp); achCheck(); save();
  const val = Math.round(kg * f.p * (setsDone(L).includes('santai') ? 1.2 : 1) / 1000) * 1000;
  [523, 659, 784].forEach((q, i) => J5.tone(q * (1 + f.r * 0.12), 0.12, 'triangle', 0.07, i * 0.07));
  burst(el, f.r >= 2 ? ['✨', '⭐', '💎'.replace('💎', '🌟')] : ['💦', '✨'], 10 + f.r * 4);
  fishMsg('');
  el.innerHTML = '<div class="fr515" style="--c:' + RAR[f.r].c + '"><span class="rar">' + RAR[f.r].n + (first ? ' · BARU!' : '') + (best && !first ? ' · REKOR!' : '') + '</span><span class="big">' + f.ic + '</span><b>' + f.n + '</b><small>' + String(kg).replace('.', ',') + ' kg · +' + xp + ' XP</small>'
    + '<div class="row515"><button class="btn small" data-fsell="1">💰 Jual ' + J5.rpShort(val) + '</button>' + (L.aq.length < L.aqCap ? '<button class="btn small sec" data-faq="1">🐠 Akuarium</button>' : '') + '<button class="btn small sec" data-frel="1">🌊 Lepas +3 XP</button></div></div>';
  el.classList.remove('hidden');
  const fin = () => { el.classList.add('hidden'); fishing.st = 'idle'; save(); };
  el.querySelector('[data-fsell]').onclick = () => { earn(val); snd.coin(); J5.toast('💰 ' + f.n + ' terjual ' + J5.rp(val), 2000); fin(); };
  const aq = el.querySelector('[data-faq]'); if (aq) aq.onclick = () => { L.aq.push({ id: f.id, kg }); aqApply(); J5.SFX.chime(); J5.toast('🐠 ' + f.n + ' masuk akuarium kantor · pelanggan makin sabar', 2600); fin(); setTimeout(() => open('mancing'), 400); };
  el.querySelector('[data-frel]').onclick = () => { J5.addXP(3); J5.SFX.pop(); fin(); };
  if (f.r >= 2) setTimeout(() => reward({ ic: f.ic, t: (f.r === 3 ? '🐉 IKAN LEGENDA! ' : 'Ikan Epik! ') + f.n, sub: String(kg).replace('.', ',') + ' kg · ' + (isNight() ? 'malam' : 'siang') + ', ' + (WXN[wx()] || ''), xp, big: f.r === 3 }), 300); }
function fishDraw(c) { const g = c.getContext('2d'), W = c.width, H = c.height, F = fishing, L = LS(), sp = spotOf(L.spot), night = isNight(), w = wx(), T = F.T, WY = 170;
  const sky = g.createLinearGradient(0, 0, 0, WY); sky.addColorStop(0, night ? '#0d1b3e' : sp.sky[0]); sky.addColorStop(1, night ? '#243b6b' : sp.sky[1]); g.fillStyle = sky; g.fillRect(0, 0, W, WY);
  if (night) { g.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { const x = (i * 97) % W, y = (i * 53) % (WY - 40); g.globalAlpha = 0.4 + 0.4 * Math.sin(T * 2 + i); g.fillRect(x, y, 2, 2); } g.globalAlpha = 1; g.fillStyle = '#fff8e1'; g.beginPath(); g.arc(80, 40, 16, 0, 7); g.fill(); }
  else if (w === 'cerah' || w === 'panas') { g.fillStyle = '#fff59d'; g.beginPath(); g.arc(90, 42, 20, 0, 7); g.fill(); }
  // latar per spot
  g.fillStyle = night ? '#1b2a4a' : sp.id === 'danau' ? '#78909c' : sp.id === 'laut' ? '#90caf9' : '#81c784';
  if (sp.id === 'danau') { g.beginPath(); g.moveTo(0, WY); g.lineTo(120, 60); g.lineTo(230, WY); g.lineTo(300, 80); g.lineTo(420, WY); g.fill(); g.fillStyle = '#eceff1'; g.beginPath(); g.moveTo(120, 60); g.lineTo(100, 85); g.lineTo(140, 85); g.fill(); }
  else if (sp.id === 'laut') { g.beginPath(); g.ellipse(260, WY, 70, 22, 0, Math.PI, 0); g.fill(); }
  else { for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(20 + i * 75, WY, 40 + (i % 2) * 18, Math.PI, 0); g.fill(); } }
  const wg = g.createLinearGradient(0, WY, 0, H); wg.addColorStop(0, night ? '#1a3550' : sp.wat[0]); wg.addColorStop(1, night ? '#071423' : sp.wat[1]); g.fillStyle = wg; g.fillRect(0, WY, W, H - WY);
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const y = WY + 14 + i * 22, o = (T * 20 + i * 40) % 80; g.beginPath(); for (let x = -80 + o; x < W; x += 80) { g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 4, x + 40, y); } g.stroke(); }
  if (sp.id === 'kolam') { g.fillStyle = '#43a047'; [[60, 210], [120, 290], [330, 300]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 22, 8, 0, 0.3, Math.PI * 2); g.fill(); }); g.fillStyle = '#f48fb1'; g.beginPath(); g.arc(66, 204, 5, 0, 7); g.fill(); }
  if (sp.id === 'sungai') { g.fillStyle = '#8d8d8d'; [[40, 230, 26], [340, 300, 20], [90, 300, 16]].forEach(([x, y, r]) => { g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, 7); g.fill(); }); }
  // dermaga
  g.fillStyle = '#6d4c41'; for (let i = 0; i < 3; i++) g.fillRect(452 + i * 52, 250, 10, 70); g.fillStyle = '#a1887f'; g.fillRect(430, 236, 170, 16); g.fillStyle = '#8d6e63'; for (let x = 430; x < 600; x += 18) g.fillRect(x, 236, 2, 16);
  // pelampung & senar
  const fr = F.st === 'cast' ? (F.castT < 0.3 ? 'cast' : 'reel') : 'reel';
  const P = drawAv(g, 520, 244, 0.5, fr, null, { rod: L.rod });
  let bx = 0, by = 0;
  if (F.bob && F.st !== 'idle') { const k = F.st === 'cast' ? Math.min(1, F.castT / 0.75) : 1; bx = F.bob.x; by = WY + 50;
    if (F.st === 'fight') { bx += Math.sin(T * (2 + F.pw * 4)) * (20 + F.pw * 40) * (F.surge > 0 ? 1.4 : 0.6); by += Math.cos(T * 3) * 6; F.bob.x = Math.max(60, Math.min(400, F.bob.x + (F.surge > 0 ? -30 : 18) * 0.016)); }
    const tip = P && P.tip ? P.tip : [430, 120];
    if (k < 1) { bx = tip[0] + (bx - tip[0]) * k; by = tip[1] + (by - tip[1]) * k - Math.sin(k * Math.PI) * 90; }
    const tc = F.st === 'fight' ? (F.tension > 0.85 ? '#ff5252' : F.tension > 0.65 ? '#ffd54f' : '#ffffff') : '#ffffff';
    g.strokeStyle = tc; g.lineWidth = F.st === 'fight' ? 1.6 : 1; g.beginPath(); g.moveTo(tip[0], tip[1]); const sag = F.st === 'fight' ? (1 - F.tension) * 40 : 30; g.quadraticCurveTo((tip[0] + bx) / 2, Math.max(tip[1], by) + sag, bx, by); g.stroke();
    if (F.st === 'fight') { g.globalAlpha = 0.35; g.fillStyle = '#000'; const fs = F.cur.junk ? 10 : 16 + F.cur.f.r * 8 + F.pw * 12; g.beginPath(); g.ellipse(bx - 10, by + 24, fs, fs * 0.4, Math.sin(T * 3) * 0.3, 0, 7); g.fill(); g.globalAlpha = 1; }
    else { const dip = F.st === 'bite' ? 6 + Math.sin(T * 30) * 3 : Math.sin(T * 3) * 1.5; g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by + dip, 6, 0, 7); g.fill(); g.fillStyle = '#e53935'; g.beginPath(); g.arc(bx, by + dip - 2, 6, Math.PI, 0); g.fill();
      if (F.st === 'bite' && Math.random() < 0.3) F.splash.push({ x: bx, y: 0, t: 0 }); } }
  F.splash = F.splash.filter(s => (s.t += 0.016) < 0.8); F.splash.forEach(s => { g.strokeStyle = 'rgba(255,255,255,' + (0.8 - s.t) + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(s.x, WY + 52, 8 + s.t * 40, 3 + s.t * 12, 0, 0, 7); g.stroke(); });
  if (w === 'hujan' || w === 'badai') { g.strokeStyle = 'rgba(200,220,255,.45)'; g.lineWidth = 1; for (let i = 0; i < 50; i++) { const x = (i * 61 + T * 300) % W, y = (i * 37 + T * 600) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 12); g.stroke(); } }
  if (sp.id === 'danau') { g.fillStyle = 'rgba(236,239,241,' + (0.12 + 0.06 * Math.sin(T)) + ')'; g.fillRect(0, WY - 30, W, 60); }
  if (night) { g.fillStyle = 'rgba(10,20,50,.25)'; g.fillRect(0, 0, W, H); }
  // akuarium mini (kanvas terpisah)
  const aq = $('#aqcv515'); if (aq) aqDraw(aq, T); }
function aqDraw(c, T) { const g = c.getContext('2d'), W = c.width, H = c.height, L = LS(); const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#b3e5fc'); bg.addColorStop(1, '#0277bd'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ffe0b2'; g.fillRect(0, H - 14, W, 14); g.fillStyle = '#43a047'; for (let i = 0; i < 8; i++) { const x = 30 + i * 70; g.beginPath(); g.moveTo(x, H - 12); g.quadraticCurveTo(x + Math.sin(T + i) * 8, H - 40, x + 4, H - 60 - (i % 3) * 10); g.lineTo(x + 8, H - 12); g.fill(); }
  g.font = '26px serif'; g.textAlign = 'center'; L.aq.forEach((a, i) => { const f = FISH.find(x => x.id === a.id) || { ic: '🐟' }; const sp = 0.4 + (i % 3) * 0.15, x = (W / 2) + Math.sin(T * sp + i * 1.7) * (W / 2 - 40), y = 30 + ((i * 23) % (H - 60)) + Math.sin(T * 1.3 + i) * 6, dir = Math.cos(T * sp + i * 1.7) > 0 ? -1 : 1;
    g.save(); g.translate(x, y); g.scale(dir, 1); g.fillText(f.ic, 0, 0); g.restore(); });
  g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 6; i++) { const y = (H - ((T * 30 + i * 40) % H)); g.beginPath(); g.arc(40 + i * 90, y, 3, 0, 7); g.fill(); } }

// ===================== LIBURAN =====================
function photoDraw(c, d, ph, opt) { opt = opt || {}; const g = c.getContext('2d'), W = c.width, H = c.height; g.clearRect(0, 0, W, H);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, d.bg[1]); bg.addColorStop(1, d.bg[0]); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(W * 0.8, H * 0.2, H * 0.12, 0, 7); g.fill();
  g.font = Math.round(H * 0.42) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ph ? ph[1] : d.ic, W * 0.38, H * 0.46);
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, H * 0.82, W, H * 0.18);
  if (opt.av !== false) { const fn = () => drawAv(g, W * 0.78, H * 0.97, H / 300 * 0.62, opt.fr || 'wave'); if (AV.st === 'ready') fn(); else avLoad(() => photoDraw(c, d, ph, opt)); }
  if (opt.card) { g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(H * 0.075) + 'px system-ui,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 6; g.fillText('Salam dari ' + d.n + '!', 22, H * 0.15); g.shadowBlur = 0;
    g.save(); g.translate(W - 70, 22); g.rotate(0.12); g.fillStyle = '#fff8e1'; g.fillRect(0, 0, 52, 60); g.strokeStyle = '#e57373'; g.setLineDash([4, 3]); g.lineWidth = 2; g.strokeRect(3, 3, 46, 54); g.setLineDash([]); g.font = '28px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.ic, 26, 30); g.restore(); } }
function paintPhotos(root) { (root || document).querySelectorAll('canvas[data-ph]').forEach(c => { const [di, pk] = c.dataset.ph.split(':'), d = DEST.find(x => x.id === di); if (!d) return; const ph = d.ph.find(p => p[0] === pk); photoDraw(c, d, ph, { card: c.dataset.card === '1', fr: c.dataset.fr }); }); }
function tripHtml() { const L = LS(), J5 = J(), lv = J5.S.level | 0;
  let h = tip('liburan', 'Tiap liburan punya kejadian dengan pilihan. Kumpulkan 3 foto tiap destinasi untuk misi bonus permanen!');
  if (L.run) { const d = DEST.find(x => x.id === L.run.d); h += '<div class="card515 gold"><b>🧳 Perjalanan ke ' + d.n + ' belum selesai</b><button class="btn small pulse515" data-tcont="1">Lanjutkan ▸</button></div>'; }
  const act = (J5.HQ().fx.traffic || []).concat(J5.HQ().fx.patience || []).filter(f => f.left > 0 && /^(lib515|enc515)/.test(f.tag || ''));
  if (act.length) h += '<div class="chips515"><span class="hot">✨ Buff liburan aktif: ' + act.map(f => '+' + Math.round(f.v * 100) + '% (' + f.left + ' hr)').join(', ') + '</span></div>';
  h += '<div class="dests515">' + DEST.map(d => { const lock = lv < d.lv, n = d.ph.filter(p => L.photos[d.id + ':' + p[0]]).length;
    return '<div class="ds515' + (lock ? ' lock' : '') + '"><canvas data-ph="' + d.id + ':' + d.ph[0][0] + '" data-fr="idle" width="240" height="140"></canvas><div><b>' + d.ic + ' ' + d.n + '</b><small>' + d.fx.map(([k, v]) => (k === 'traffic' ? '👥 pengunjung' : '😊 sabar') + ' +' + Math.round(v * 100) + '%').join(' · ') + ' · ' + d.days + ' hari</small>'
      + '<small>📸 ' + n + '/3 foto ' + (L.quests[d.id] ? '· ⭐ misi selesai (+1% pengunjung permanen)' : '· misi: kumpulkan 3 foto') + (L.souv[d.id] ? ' · ' + d.sv[0] : '') + '</small>' + bar(n / 3, L.quests[d.id] ? '#ffb300' : '#ec407a')
      + (lock ? '<em>🔒 Level ' + d.lv + '</em>' : '<button class="btn small" data-trip="' + d.id + '"' + (L.run ? ' disabled' : '') + '>Berangkat · ' + J5.rpShort(d.cost) + '</button>') + '</div></div>'; }).join('') + '</div>';
  return h; }
function tripStart(id) { const L = LS(), d = DEST.find(x => x.id === id); if (!d || L.run || !pay(d.cost)) return;
  const idx = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, 2).sort(), enc = Math.floor(Math.random() * RANDENC.length);
  L.run = { d: id, i: 0, seq: [['d', idx[0]], ['e', enc], ['d', idx[1]]], log: [], ph: [], sv: 0 }; save(); J().SFX.chime(); tripScene(); }
function tripScene() { const L = LS(), J5 = J(), R = L.run; if (!R) return open('liburan'); const d = DEST.find(x => x.id === R.d);
  if (R.i >= R.seq.length) return tripEnd();
  const [k, n] = R.seq[R.i], sc = k === 'd' ? d.sc[n] : RANDENC[n];
  J5.modal('<div class="trip515"><div class="tph515"><canvas id="tcv515" width="560" height="250"></canvas><span class="tstep515">' + d.ic + ' ' + d.n + ' · ' + (R.i + 1) + '/' + R.seq.length + '</span></div>'
    + '<div class="dlgin515"><span class="dav515 sm">' + CAST.rani.ic + '</span><p><b>' + (k === 'e' ? 'Kejadian tak terduga!' : 'Rani') + '</b><br>' + J5.esc(sc.t) + '</p></div>'
    + '<div class="choice515">' + sc.ch.map((c, i) => '<button class="btn' + (i ? ' sec' : '') + '" data-ch="' + i + '">' + J5.esc(c[0]) + chHint(c[2]) + '</button>').join('') + '</div></div>', true);
  const cv = $('#tcv515'), phk = (sc.ch.map(c => c[2].photo).find(Boolean)) || d.ph[0][0]; photoDraw(cv, d, d.ph.find(p => p[0] === phk), { fr: 'idle' });
  $$('#mbox [data-ch]').forEach(b => b.onclick = () => { $$('#mbox [data-ch]').forEach(x => x.disabled = true); tripChoose(sc.ch[+b.dataset.ch]); }); }
function chHint(e) { const a = []; if (e.photo) a.push('📸'); if (e.souv) a.push('🎁'); if (e.buff) a.push('✨'); if (e.cash < 0) a.push('💸'); if (e.cash > 0) a.push('💰'); if (e.seed) a.push('🌱'); if (e.xp) a.push('⭐'); return a.length ? ' <small>' + a.join('') + '</small>' : ''; }
function tripChoose(c) { const L = LS(), J5 = J(), R = L.run, d = DEST.find(x => x.id === R.d), e = c[2]; const got = [];
  if (e.cash < 0) { if (J5.S.cash >= -e.cash) { J5.S.cash += e.cash; L.spent -= e.cash; got.push('💸 ' + J5.rp(e.cash)); } }
  if (e.cash > 0) { earn(e.cash); got.push('💰 +' + J5.rp(e.cash)); }
  if (e.photo) { const key = d.id + ':' + e.photo, nw = !L.photos[key]; L.photos[key] = 1; R.ph.push(e.photo); got.push('📸 Foto ' + (d.ph.find(p => p[0] === e.photo) || [0, 0, ''])[2] + (nw ? ' (BARU)' : '')); }
  if (e.souv) { R.sv++; got.push('🎁 Suvenir ' + d.sv[0]); }
  if (e.buff) { J5.fxAdd(e.buff[0], e.buff[1], 2, 'enc515_' + e.buff[0]); got.push('✨ ' + (e.buff[0] === 'traffic' ? 'Pengunjung' : 'Pelanggan sabar') + ' +' + Math.round(e.buff[1] * 100) + '% (2 hari)'); }
  if (e.seed) { L.seeds[e.seed] = (L.seeds[e.seed] | 0) + 2; got.push('🌱 Bibit ' + (PLANTS.find(p => p.id === e.seed) || {}).n + ' ×2'); }
  if (e.gardenBoost) { L.gboost = now() + 2 * 3600e3; got.push('⚡ Kebun subur +25% (2 jam)'); }
  if (e.rodTip) { L.bait.udang += 5; got.push('🦐 Umpan udang ×5'); }
  if (e.xp) { J5.addXP(e.xp); got.push('⭐ +' + e.xp + ' XP'); }
  R.log.push(c[1]); R.i++; save(); snd.page();
  const box = $('#mbox .choice515'); if (box) { box.innerHTML = '<div class="res515"><p>' + J5.esc(c[1]) + '</p>' + (got.length ? '<div class="got515">' + got.map(x => '<span>' + x + '</span>').join('') + '</div>' : '') + '<button class="btn" data-nx="1">' + (R.i >= R.seq.length ? 'Selesai liburan 🏠' : 'Lanjut ▸') + '</button></div>';
    burst(box, e.photo ? ['📸', '✨'] : ['✨'], 8); if (e.photo) { const cv = $('#tcv515'); if (cv) { cv.classList.add('flash515'); J5.tone(1800, 0.05, 'square', 0.04); photoDraw(cv, d, d.ph.find(p => p[0] === e.photo), { fr: 'wave' }); } }
    box.querySelector('[data-nx]').onclick = () => tripScene(); } }
function tripEnd() { const L = LS(), J5 = J(), R = L.run, d = DEST.find(x => x.id === R.d);
  d.fx.forEach(([k, v]) => J5.fxAdd(k, v, d.days, 'lib515_' + k)); L.trips[d.id] = (L.trips[d.id] | 0) + 1; L.tripN++; const newS = !L.souv[d.id]; L.souv[d.id] = (L.souv[d.id] | 0) + 1 + R.sv;
  const ph = R.ph[R.ph.length - 1] || d.ph[0][0]; L.cards.unshift({ d: d.id, ph, at: J5.wibDate() }); L.cards = L.cards.slice(0, 30);
  L.run = null; J5.addXP(20 + d.lv * 3); let quest = false;
  if (!L.quests[d.id] && d.ph.every(p => L.photos[d.id + ':' + p[0]])) { L.quests[d.id] = 1; J5.fxAdd('traffic', 0.01, 9999, 'q515_' + d.id); quest = true; }
  achCheck(); save();
  J5.modal('<div class="pc515"><h2>💌 Kartu pos dari ' + d.n + '</h2><canvas id="pcv515" width="560" height="320"></canvas><p>' + J5.esc(R.log.join(' ')) + '</p><div class="got515"><span>' + d.fx.map(([k, v]) => (k === 'traffic' ? '👥 Pengunjung' : '😊 Pelanggan sabar') + ' +' + Math.round(v * 100) + '%').join(' · ') + ' selama ' + d.days + ' hari</span>' + (newS ? '<span>🎁 Suvenir baru: ' + d.sv[0] + ' ' + d.sv[1] + '</span>' : '<span>🎁 Suvenir ' + d.sv[0] + ' ×' + L.souv[d.id] + '</span>') + '<span>⭐ +' + (20 + d.lv * 3) + ' XP</span></div>'
    + (quest ? '<div class="card515 gold">⭐ Misi destinasi selesai: 3 foto ' + d.n + ' lengkap! <b>+1% pengunjung permanen</b></div>' : '') + '<div class="row end"><button class="btn" data-back="1">Simpan ke album 📒</button></div></div>', true);
  photoDraw($('#pcv515'), d, d.ph.find(p => p[0] === ph), { card: true, fr: 'wave' }); snd.win(true); J5.confetti();
  $('#mbox [data-back]').onclick = () => open('liburan'); }
function tripBind() { $$('#mbox [data-trip]').forEach(b => b.onclick = () => { b.disabled = true; tripStart(b.dataset.trip); }); const c = $('#mbox [data-tcont]'); if (c) c.onclick = () => tripScene(); paintPhotos($('#mbox')); }
// ===================== DEKOR (Shopping) + LEMARI BAJU =====================
const SLOTPOS = { kantor: [[12, 30], [30, 22], [50, 18], [70, 22], [88, 30], [18, 72], [50, 80], [82, 72]], rumah: [[10, 28], [26, 20], [42, 16], [58, 16], [74, 20], [90, 28], [12, 62], [30, 74], [48, 82], [66, 82], [84, 74], [94, 58]] };
function setApply() { const L = LS(), done = setsDone(L); Object.entries(SETS).forEach(([k, s]) => { if (s.fx) J().fxAdd(s.fx[0], done.includes(k) ? s.fx[1] : 0, 9999, 'set515_' + k); }); }
function studio(ic, big) { return '<div class="stu515' + (big ? ' big' : '') + '"><span>' + ic + '</span></div>'; }
function decorHtml() { const L = LS(), J5 = J(), room = L.room || 'kantor', R = ROOMS[room], pl = L.place[room]; while (pl.length < R.slots) pl.push(null);
  let h = tip('dekor', 'Beli barang di katalog, lalu ketuk slot kosong di ruangan untuk memajangnya. Lengkapi satu set untuk bonus!');
  h += '<div class="tabs2_515">' + Object.entries(ROOMS).map(([k, r]) => '<button class="' + (k === room ? 'on' : '') + '" data-room="' + k + '">' + r.ic + ' ' + r.n + '</button>').join('') + '<button data-ward="1">👔 Lemari Baju</button></div>';
  h += '<div class="room515" style="--w:' + R.wall + ';--f:' + R.floor + '"><canvas class="ravc515" data-av="idle" data-sc="0.5" ' + (room === 'rumah' ? 'data-veh="1" width="300"' : 'width="150"') + ' height="190"></canvas>'
    + pl.map((id, i) => { const it = id && ITEMS.find(x => x.id === id), pos = SLOTPOS[room][i] || [50, 50]; return '<button class="slot515' + (it ? ' full' : '') + '" style="left:' + pos[0] + '%;top:' + pos[1] + '%" data-slot="' + i + '">' + (it ? it.ic : '＋') + '</button>'; }).join('')
    + (room === 'kantor' && L.aq.length ? '<div class="aqmini515">🐠×' + L.aq.length + '</div>' : '') + '</div>';
  const done = setsDone(L);
  h += '<h3 class="h515">✨ Set Dekor</h3><div class="sets515">' + Object.entries(SETS).map(([k, s]) => { const its = ITEMS.filter(i => i.set === k), n = its.filter(i => (L.place[s.room] || []).includes(i.id)).length;
    return '<div class="st515' + (done.includes(k) ? ' done' : '') + '" style="--c:' + s.bg + '"><b>' + s.ic + ' ' + s.n + '</b><small>' + ROOMS[s.room].ic + ' ' + ROOMS[s.room].n + ' · ' + s.d + '</small><div class="its515">' + its.map(i => '<span class="' + ((L.place[s.room] || []).includes(i.id) ? 'on' : L.items.includes(i.id) ? 'own' : '') + '" title="' + J5.esc(i.n) + '">' + i.ic + '</span>').join('') + '</div>' + bar(n / its.length, done.includes(k) ? '#43a047' : '#7e57c2', n + '/' + its.length) + '</div>'; }).join('') + '</div>';
  h += '<h3 class="h515">🛍️ Katalog Belanja <small>(foto produk saja)</small></h3><div class="cat515">' + ITEMS.map(i => { const own = L.items.includes(i.id); return '<div class="ct515' + (own ? ' own' : '') + '">' + studio(i.ic) + '<b>' + i.n + '</b><small>' + SETS[i.set].ic + ' ' + SETS[i.set].n + '</small>' + (own ? '<em>✔ Dimiliki</em>' : '<button class="btn small" data-buy="' + i.id + '">' + J5.rpShort(i.cost) + '</button>') + '</div>'; }).join('') + '</div>'
    + '<h3 class="h515">👔 Pakaian, Aksesori & Kendaraan <small>(langsung dipakai avatar)</small></h3><div class="cat515">' + WEAR.map(w => { const own = LS().wear.includes(w.id); return '<div class="ct515' + (own ? ' own' : '') + '">' + studio(w.ic) + '<b>' + w.n + '</b><small>' + w.d + '</small>' + (own ? '<em>✔ Dimiliki</em>' : '<button class="btn small" data-wbuy="' + w.id + '">' + J5.rpShort(w.cost) + '</button>') + '</div>'; }).join('') + '</div>'
    + '<button class="btn sec" data-lux="1">💎 Toko Aset Mewah</button>';
  return h; }
function decorBind() { const L = LS(), J5 = J();
  $$('#mbox [data-room]').forEach(b => b.onclick = () => { L.room = b.dataset.room; J5.SFX.click(); save(); open('dekor'); });
  const wd = $('#mbox [data-ward]'); if (wd) wd.onclick = () => wardrobe();
  $$('#mbox [data-slot]').forEach(b => b.onclick = () => { const room = L.room || 'kantor', i = +b.dataset.slot, cur = L.place[room][i], placed = new Set([...L.place.kantor, ...L.place.rumah].filter(Boolean)), free = L.items.filter(id => !placed.has(id));
    J5.modal('<h2>' + ROOMS[room].ic + ' Pajang barang</h2>' + (free.length ? '<div class="cat515">' + free.map(id => { const it = ITEMS.find(x => x.id === id); return '<button class="ct515 pick" data-put="' + id + '">' + studio(it.ic) + '<b>' + it.n + '</b><small>' + SETS[it.set].ic + ' ' + SETS[it.set].n + (SETS[it.set].room === room ? ' · ✅ cocok di sini' : ' · set ini di ' + ROOMS[SETS[it.set].room].n) + '</small></button>'; }).join('') + '</div>' : '<p>Semua barangmu sudah terpajang. Beli lagi di katalog!</p>')
      + '<div class="row end">' + (cur ? '<button class="btn sec" data-unput="1">Simpan ke gudang</button>' : '') + '<button class="btn sec" data-back="1">Kembali</button></div>', true);
    $$('#mbox [data-put]').forEach(x => x.onclick = () => { L.place[room][i] = x.dataset.put; setApply(); J5.SFX.chime(); achCheck(); save(); const was = setsDone(L).length; open('dekor'); setTimeout(() => { const sl = $('#mbox [data-slot="' + i + '"]'); burst(sl, ['✨', '⭐'], 10); }, 50);
      const s = SETS[ITEMS.find(y => y.id === x.dataset.put).set]; if (setsDone(L).some(k => SETS[k] === s)) reward({ ic: s.ic, t: 'Set lengkap: ' + s.n + '!', sub: 'Bonus aktif: ' + s.d, big: true, then: () => open('dekor') }); });
    const u = $('#mbox [data-unput]'); if (u) u.onclick = () => { L.place[room][i] = null; setApply(); save(); open('dekor'); };
    $('#mbox [data-back]').onclick = () => open('dekor'); });
  $$('#mbox [data-buy]').forEach(b => b.onclick = () => { const it = ITEMS.find(x => x.id === b.dataset.buy); if (!it || L.items.includes(it.id) || !pay(it.cost)) return; L.items.push(it.id); save(); reward({ ic: it.ic, t: it.n, sub: 'Sudah jadi milikmu! Ketuk slot kosong di ' + ROOMS[SETS[it.set].room].n + ' untuk memajangnya.', then: () => open('dekor') }); });
  $$('#mbox [data-wbuy]').forEach(b => b.onclick = () => { const w = WEAR.find(x => x.id === b.dataset.wbuy); if (!w || L.wear.includes(w.id) || !pay(w.cost)) return; L.wear.push(w.id); const A = avState(); A.eq[w.slot] = w.slot === 'jam' || w.slot === 'kacamata' || w.slot === 'topi' || w.slot === 'tas' ? 1 : w.id; if (w.slot === 'topi' && hijabOn(A)) A.eq.topi = 0; outfitApply(); save(); snd.win(); wardrobe(w.id); });
  const lx = $('#mbox [data-lux]'); if (lx) lx.onclick = () => { J5.closeModal(); setTimeout(() => J5.openLux(), 60); };
  avPaint($('#mbox')); }
function wardrobe(justBought) { const L = LS(), J5 = J(), A = avState(); L.wfr = L.wfr || 'idle';
  const own = WEAR.filter(w => L.wear.includes(w.id)), isOn = w => w.slot === 'kend' || w.slot === 'baju' || w.slot === 'sepatu' ? A.eq[w.slot] === w.id : !!A.eq[w.slot];
  const sw = (arr, cur, attr) => '<div class="sw515">' + arr.map((c, i) => { const v = Array.isArray(c) ? c[0] : c, val = attr === 'skin' ? i : v; return '<button style="--c:' + v + '" class="' + (String(cur) === String(val) ? 'on' : '') + '" data-' + attr + '="' + val + '" title="' + (Array.isArray(c) ? c[1] : v) + '"></button>'; }).join('') + '</div>';
  J5.modal('<h2>👔 Lemari Baju Bos</h2>' + (justBought ? '<div class="card515 gold">🛍️ <b>' + WEAR.find(w => w.id === justBought).n + '</b> langsung dipakai! Lihat avatarmu 👇</div>' : '')
    + '<div class="ward515"><div class="wprev515"><canvas id="wcv515" width="320" height="330"></canvas><div class="row515">' + [['idle', '🧍 Berdiri'], ['wave', '👋 Pose']].map(([k, n]) => '<button class="btn small' + (L.wfr === k ? '' : ' sec') + '" data-wfr="' + k + '">' + n + '</button>').join('') + '</div>'
    + (outfitFull(A) ? '<div class="chips515"><span class="hot">✨ Outfit Bos lengkap: pengunjung +2%</span></div>' : '<p class="muted515">Pakai jam, kacamata, topi/hijab, kemeja/jas, sepatu & tas sekaligus → bonus pengunjung +2%.</p>') + '</div>'
    + '<div class="wopt515"><b>Barang milikmu</b>' + (own.length ? '<div class="wear515">' + own.map(w => '<button class="' + (isOn(w) ? 'on' : '') + '" data-weq="' + w.id + '"><span>' + w.ic + '</span><small>' + w.n + '</small><em>' + (isOn(w) ? 'Dipakai' : 'Pakai') + '</em></button>').join('') + '</div>' : '<p class="muted515">Belum ada. Beli di tab 🛋️ Dekor → katalog Pakaian.</p>')
    + '<b>Warna kaos</b>' + sw(SHIRTS, A.shirt, 'shirt') + '<b>Warna celana</b>' + sw(PANTS, A.pants, 'pants') + (A.g === 'f' ? '<b>Rambut</b><div class="row515"><button class="btn small' + (A.hair === 'rambut' ? '' : ' sec') + '" data-hair="rambut">Rambut panjang</button><button class="btn small' + (A.hair === 'hijab' ? '' : ' sec') + '" data-hair="hijab">Hijab</button></div>' + (A.hair === 'hijab' ? sw(HIJABS, A.hc, 'hc') : '') : '')
    + (A.eq.kend ? '<b>Warna kendaraan</b>' + sw(VCOL, A.vc, 'vc') : '') + '<b>Warna kulit</b>' + sw(SKINS, A.skin, 'skin') + '<div class="row515"><button class="btn small sec" data-gender="1">Ganti ke ' + (A.g === 'm' ? 'perempuan' : 'laki-laki') + '</button></div></div></div>'
    + '<div class="row end"><button class="btn sec" data-back="1">Kembali</button></div>', true);
  const draw = () => { const c = $('#wcv515'); if (!c) return; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); const bg = g.createLinearGradient(0, 0, 0, c.height); bg.addColorStop(0, '#f3f7f6'); bg.addColorStop(1, '#dfe9e6'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    if (A.eq.kend) drawVeh(g, 120, c.height - 14, A.eq.kend === 'mobil' ? 0.75 : 0.85, A.eq.kend, A.vc); drawAv(g, A.eq.kend ? 100 : c.width / 2, c.height - 12, 1.25, L.wfr); };
  avLoad(draw); if (justBought) setTimeout(() => burst($('#wcv515'), ['✨', '⭐', '🛍️'], 14), 120);
  const re = () => { outfitApply(); save(); wardrobe(); };
  $$('#mbox [data-wfr]').forEach(b => b.onclick = () => { L.wfr = b.dataset.wfr; re(); });
  $$('#mbox [data-weq]').forEach(b => b.onclick = () => { const w = WEAR.find(x => x.id === b.dataset.weq); if (w.slot === 'topi' && hijabOn(A) && !A.eq.topi) { J5.toast('👒 Topi tidak bisa dipakai bareng hijab.', 2200); return; }
    if (['kend', 'baju', 'sepatu'].includes(w.slot)) A.eq[w.slot] = A.eq[w.slot] === w.id ? '' : w.id; else A.eq[w.slot] = A.eq[w.slot] ? 0 : 1; J5.SFX.pop(); re(); });
  ['shirt', 'pants', 'hc', 'vc'].forEach(k => $$('#mbox [data-' + k + ']').forEach(b => b.onclick = () => { A[k] = b.dataset[k]; J5.SFX.click(); re(); }));
  $$('#mbox [data-skin]').forEach(b => b.onclick = () => { A.skin = +b.dataset.skin; re(); });
  $$('#mbox [data-hair]').forEach(b => b.onclick = () => { A.hair = b.dataset.hair; if (hijabOn(A)) A.eq.topi = 0; re(); });
  const gb = $('#mbox [data-gender]'); if (gb) gb.onclick = () => { A.g = A.g === 'm' ? 'f' : 'm'; if (hijabOn(A)) A.eq.topi = 0; re(); };
  $('#mbox [data-back]').onclick = () => open('dekor'); }
function creator(then) { const L = LS(), J5 = J(), A = avState();
  J5.modal('<h2>👋 Buat avatar Bos dulu!</h2><p class="muted515">Avatarmu muncul di kebun, mancing, foto liburan dan kantor. Barang yang kamu beli nanti langsung dipakai avatar.</p>'
    + '<div class="cr515">' + ['m', 'f'].map(g => '<button class="' + (A.g === g ? 'on' : '') + '" data-cg="' + g + '"><canvas width="160" height="190" id="crc_' + g + '"></canvas><b>' + (g === 'm' ? 'Laki-laki' : 'Perempuan') + '</b></button>').join('') + '</div>'
    + '<b>Warna kulit</b><div class="sw515">' + SKINS.map((c, i) => '<button style="--c:' + c[0] + '" class="' + (A.skin === i ? 'on' : '') + '" data-cs="' + i + '" title="' + c[1] + '"></button>').join('') + '</div>'
    + (A.g === 'f' ? '<div class="row515"><button class="btn small' + (A.hair === 'rambut' ? '' : ' sec') + '" data-ch2="rambut">Rambut panjang</button><button class="btn small' + (A.hair === 'hijab' ? '' : ' sec') + '" data-ch2="hijab">Hijab</button></div>' : '')
    + '<div class="row end"><button class="btn big515" data-cok="1">Mulai! ✨</button></div>', true);
  avLoad(() => ['m', 'f'].forEach(g => { const c = $('#crc_' + g); if (!c) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); drawAv(x, c.width / 2, c.height - 8, 0.62, 'wave', Object.assign({}, A, { g })); }));
  $$('#mbox [data-cg]').forEach(b => b.onclick = () => { A.g = b.dataset.cg; J5.SFX.click(); creator(then); });
  $$('#mbox [data-cs]').forEach(b => b.onclick = () => { A.skin = +b.dataset.cs; creator(then); });
  $$('#mbox [data-ch2]').forEach(b => b.onclick = () => { A.hair = b.dataset.ch2; creator(then); });
  $('#mbox [data-cok]').onclick = () => { A.made = 1; save(); snd.win(); if (then) then(); }; }
// ===================== KOLEKSI =====================
function collHtml() { const L = LS(), J5 = J(), ach = ACH;
  let h = '<div class="stats515"><span>🎣 ' + L.fishN + ' ikan</span><span>🌾 ' + L.harvN + ' panen</span><span>🍵 ' + L.jamuN + ' botol jamu</span><span>🧳 ' + L.tripN + ' liburan</span><span>🛋️ ' + decorN(L) + ' dekor</span><span>💸 Belanja ' + J5.rpShort(L.spent) + '</span></div>';
  h += '<h3 class="h515">🐟 Ensiklopedia Ikan (' + FISH.filter(f => L.fish[f.id]).length + '/' + FISH.length + ')</h3>' + SPOTS.map(s => '<div class="enc515"><b>' + s.ic + ' ' + s.n + '</b><div>' + FISH.filter(f => f.spot === s.id).map(f => { const r = L.fish[f.id]; return '<span class="' + (r ? 'got' : '') + '" style="--c:' + RAR[f.r].c + '" title="' + (r ? J5.esc(f.n) + ' · rekor ' + r.best + ' kg' : '???') + '">' + (r ? f.ic : '❔') + '<small>' + (r ? f.n.split(',')[0] : (f.tm === 'n' ? '🌙' : f.tm === 'd' ? '☀️' : '') + (f.wx ? (WXN[f.wx] || '').split(' ')[0] : '')) + '</small></span>'; }).join('') + '</div></div>').join('');
  const phs = DEST.flatMap(d => d.ph.map(p => [d, p])).filter(([d, p]) => L.photos[d.id + ':' + p[0]]);
  h += '<h3 class="h515">📒 Album Foto (' + phs.length + '/' + DEST.length * 3 + ')</h3>' + (phs.length ? '<div class="album515">' + phs.map(([d, p]) => '<figure><canvas data-ph="' + d.id + ':' + p[0] + '" width="200" height="120"></canvas><figcaption>' + p[2] + '</figcaption></figure>').join('') + '</div>' : '<p class="muted515">Belum ada foto. Liburan dulu yuk!</p>');
  h += '<h3 class="h515">🎁 Suvenir</h3><div class="souv515">' + DEST.map(d => '<span class="' + (L.souv[d.id] ? 'got' : '') + '">' + (L.souv[d.id] ? d.sv[0] : '❔') + '<small>' + (L.souv[d.id] ? d.sv[1] + ' ×' + L.souv[d.id] : d.n) + '</small></span>').join('') + '</div>';
  h += '<h3 class="h515">🏅 Pencapaian (' + L.ach.length + '/' + ach.length + ')</h3><div class="ach515">' + ach.map(a => '<span class="' + (L.ach.includes(a.id) ? 'got' : '') + '">' + a.ic + '<b>' + a.n + '</b><small>' + a.d + ' · ' + a.xp + ' XP</small></span>').join('') + '</div>';
  return h; }
// ===================== HUB =====================
const TABS = [['karier', '📖', 'Karier', null], ['kebun', '🌱', 'Kebun', null], ['mancing', '🎣', 'Mancing', 'mancing'], ['liburan', '🏖️', 'Liburan', 'liburan'], ['dekor', '🛋️', 'Dekor', 'dekor'], ['koleksi', '🏆', 'Koleksi', null]];
function open(tab) { const L = LS(), J5 = J(); if (!avState().made) return creator(() => open(tab));
  if (!tab) { const c = curCh(); tab = c && chProg(c).ok ? 'karier' : (L.tab || 'karier'); }
  const T = TABS.find(t => t[0] === tab) || TABS[0]; if (T[3] && !L.ul[T[3]]) tab = 'karier'; L.tab = tab;
  const g = gardenReady();
  const tabs = '<div class="tabs515">' + TABS.map(([k, ic, n, need]) => { const lock = need && !L.ul[need], ch = lock && CH.find(c => c.unlock.includes(need)); const badge = k === 'kebun' && g ? '<i>' + g + '</i>' : k === 'karier' && curCh() && chProg(curCh()).ok ? '<i>!</i>' : k === 'mancing' && L.tourPrize ? '<i>🏆</i>' : '';
    return '<button class="' + (k === tab ? 'on' : '') + (lock ? ' lock' : '') + '" data-tab="' + k + '"' + (lock ? ' title="Terbuka di Bab ' + (ch ? ch.id : '') + '"' : '') + '>' + (lock ? '🔒' : ic) + '<span>' + n + '</span>' + (lock ? '<small>Bab ' + (ch ? ch.id : '') + '</small>' : '') + badge + '</button>'; }).join('') + '</div>';
  let body = '';
  try { body = tab === 'karier' ? chapterHtml() : tab === 'kebun' ? garden.html() : tab === 'mancing' ? fishHtml() : tab === 'liburan' ? tripHtml() : tab === 'dekor' ? decorHtml() : collHtml(); } catch (e) { J5.loopErr(e); body = '<p>Ups, ada yang error. Coba tutup & buka lagi.</p>'; }
  J5.modal('<div class="lf515" data-tab515="' + tab + '"><div class="hd515"><h2>🌴 Bos Apotek' + (L.title ? ' · 👑' : '') + '</h2><span class="cash515">💰 ' + J5.rp(J5.S.cash) + '</span></div>' + tabs + '<div class="bd515">' + body + '</div><div class="row end">' + J5.closeBtn() + '</div></div>', true);
  J5.bindClose(); bindTips();
  $$('#mbox [data-tab]').forEach(b => b.onclick = () => { if (b.classList.contains('lock')) { J5.SFX.err(); return J5.toast('🔒 ' + b.title + ' — selesaikan bab Karier dulu.', 2400); } J5.SFX.click(); open(b.dataset.tab); });
  try { if (tab === 'karier') bindChapter(); else if (tab === 'kebun') garden.bind(); else if (tab === 'mancing') fishBind(); else if (tab === 'liburan') tripBind(); else if (tab === 'dekor') decorBind(); else paintPhotos($('#mbox')); } catch (e) { J5.loopErr(e); }
  const c = curCh(); if (tab === 'karier' && c && !L.seen['ch' + c.id]) { L.seen['ch' + c.id] = 1; save(); setTimeout(() => dialog(c.who, c.intro), 250); } }
function pajangan() { const L = LS(), a = []; [...L.place.kantor].filter(Boolean).forEach(id => { const i = ITEMS.find(x => x.id === id); if (i) a.push([i.ic, i.n]); }); DEST.forEach(d => { if (L.souv[d.id]) a.push([d.sv[0], d.sv[1]]); }); L.aq.forEach(x => { const f = FISH.find(y => y.id === x.id); if (f) a.push([f.ic, f.n + ' (akuarium)']); }); return a; }
function kantorHook() { const J5 = J(); const tiles = $('#mbox .hq59tiles');
  if (tiles && !$('#mbox [data-lf513]')) { const gr = gardenReady(), c = curCh(), rd = c && chProg(c).ok, b = document.createElement('button'); b.className = 'hqt59'; b.dataset.lf513 = '1'; b.style.cssText = '--c1:#26c6da;--c2:#ff7043;--d:0s';
    b.innerHTML = '<span class="ic">🌴</span><b>Karier & Gaya Hidup</b><small>Bab cerita, kebun jamu, mancing, liburan, dekor</small><em>' + (rd ? '📖 Bab siap!' : gr ? '🌾 ' + gr : c ? 'Bab ' + c.id : '👑') + '</em>'; b.onclick = () => { J5.SFX.click(); open(); }; tiles.insertBefore(b, tiles.children[1] || null); }
  const pj = pajangan(), st = $('#mbox .hq59stats'); if (st && !$('#mbox .paj513')) { const d = document.createElement('div'); d.className = 'paj513'; d.innerHTML = '<canvas data-av="idle" data-sc="0.22" width="46" height="62"></canvas><b>🏆 Pajangan Kantor</b>' + (pj.length ? pj.slice(0, 24).map(([i, n]) => '<span title="' + J5.esc(n) + '">' + i + '</span>').join('') : '<small>Belum ada — dekor, suvenir & akuarium dari 🌴 Gaya Hidup tampil di sini!</small>'); d.onclick = () => open(LS().ul.dekor ? 'dekor' : 'koleksi'); st.after(d); if (avState().made) avPaint(d); } }
function menuHook() { const g = $('#mbox .m59grid'); if (g && !$('#mbox [data-lf513]')) { const b = document.createElement('button'); b.className = 'm59'; b.dataset.lf513 = '1'; const gr = gardenReady(), c = curCh(), rd = c && chProg(c).ok;
  b.innerHTML = '<span class="mi">🌴</span><b>Karier & Gaya Hidup</b><small>Bab cerita · kebun · mancing · liburan · dekor</small>' + (rd ? '<em>📖!</em>' : gr ? '<em>🌾' + gr + '</em>' : '<em>BARU</em>'); b.onclick = () => { J().SFX.click(); open(); }; g.insertBefore(b, g.children[1] || null); } }
setInterval(() => { chipTick(); try { const tk = J().S && J().S.life515; if (tk && !tk._ap) { tk._ap = 1; setApply(); outfitApply(); aqApply(); } } catch (e) {} }, 1000);
window.Life515 = { open, san, kantorHook, menuHook, gardenReady, wardrobe, LS: () => LS(), _t: { CH, FISH, PLANTS, JAMU, DEST, ITEMS, WEAR, SETS, garden, fishing, chooseFish, tourRoll, board, claimCh, chProg, curCh, setsDone, AV, drawAv, tripStart, tripScene, avLoad, aqBonus } };
// save yang sudah termuat sebelum file ini (urutan skrip) → rapikan sekarang
try { if (J() && J().S) { san(J().S); } } catch (e) {}
})();

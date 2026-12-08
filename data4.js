// Data tambahan v4: SPG, merchandise, permata, ulasan, event, kuis, prestasi, login harian.
// Game ini hiburan/edukasi, bukan acuan medis. Semua merek & nama fiktif.
(() => {
const D = window.GAME_DATA;

// ---- PERMATA (lihat README: "Matematika permata") ----
// Tukar permata → kas : 1 💎 = Rp25.000.  Bayar langsung pakai permata: 1 💎 = Rp33.000 nilai barang.
// Jadi bayar langsung pakai 💎 ±24% lebih hemat daripada tukar dulu lalu bayar tunai.
D.diamond = { exchangeValue: 25000, directValue: 33000 };
D.diamondPackages = [
  { id: 'p60', diamonds: 60, price: 'Rp15.000', idr: 15000, label: 'Kantong Permata' },
  { id: 'p330', diamonds: 330, price: 'Rp69.000', idr: 69000, label: 'Kotak Permata', tag: '+10% bonus' },
  { id: 'p700', diamonds: 700, price: 'Rp139.000', idr: 139000, label: 'Peti Permata', tag: '+17% bonus' },
  { id: 'p1500', diamonds: 1500, price: 'Rp279.000', idr: 279000, label: 'Brankas Permata', tag: '+25% bonus' },
  { id: 'starter', diamonds: 150, price: 'Rp29.000', idr: 29000, label: 'Paket Pemula', tag: '+Rp500.000 modal', cash: 500000, once: true }
];

// ---- SPG & STAF ----
D.spgRoles = [
  { id: 'vitamin', name: 'SPG Vitamin', cat: 'vitamin', uniform: '#ef6c00', hire: 350000, salary: 95000, desc: 'Menarik pembeli ke rak vitamin & menambah item belanja.' },
  { id: 'minuman', name: 'SPG Minuman', cat: 'minuman', uniform: '#0277bd', hire: 350000, salary: 95000, desc: 'Laris saat cuaca panas.' },
  { id: 'makanan', name: 'SPG Makanan Sehat', cat: 'makanan', uniform: '#8d6e63', hire: 350000, salary: 95000, desc: 'Promosi granola, oat & madu.' },
  { id: 'perawatan', name: 'SPG Perawatan', cat: 'perawatan', uniform: '#00897b', hire: 400000, salary: 100000, desc: 'Sunscreen, sabun, pasta gigi.' },
  { id: 'bayi', name: 'SPG Ibu & Bayi', cat: 'bayi', uniform: '#d81b60', hire: 400000, salary: 100000, desc: 'Popok, telon, tisu bayi.' },
  { id: 'umum', name: 'SPG Member & Promo', cat: null, uniform: '#6a1b9a', hire: 500000, salary: 120000, desc: 'Peluang upsell diterima +8%, member baru lebih banyak.' },
  { id: 'cleaner', name: 'Petugas Kebersihan', cat: null, uniform: '#607d8b', hire: 250000, salary: 70000, staff: true, desc: 'Membersihkan lantai otomatis (lolos inspeksi kebersihan).' }
];
D.spgNames = ['Rina', 'Dewi', 'Putri', 'Ayu', 'Nadia', 'Salsa', 'Intan', 'Mega', 'Tari', 'Vina'];
D.spgSlots = lvl => (lvl >= 3) + (lvl >= 6) + (lvl >= 10) + (lvl >= 15); // slot SPG (petugas kebersihan tidak memakai slot)

// ---- MERCHANDISE / DISPLAY ----
D.merch = [
  { id: 'standee', name: 'Standee Promo', price: 450000, x: 150, lvl: 1, traffic: 0.05, desc: 'Pengunjung +5%, produk promo lebih dilirik.' },
  { id: 'endcap', name: 'Gondola Ujung (End-cap)', price: 1200000, x: 300, lvl: 2, traffic: 0.02, impulse: 0.25, desc: '25% pembeli mengambil 1 item tambahan.' },
  { id: 'booth', name: 'Booth Promo Vitamin', price: 2500000, x: 470, lvl: 4, traffic: 0.08, upsell: 0.05, desc: 'Pengunjung +8%, upsell vitamin +5%.' },
  { id: 'kids', name: 'Pojok Bermain Anak', price: 1800000, x: 640, lvl: 3, traffic: 0.03, patience: 0.25, desc: 'Pelanggan lebih sabar antre (+25%).' },
  { id: 'tensi', name: 'Pojok Cek Tensi Gratis', price: 2000000, x: 800, lvl: 5, traffic: 0.06, member: 0.06, desc: 'Pengunjung +6%, member baru +6%.' },
  { id: 'chiller', name: 'Chiller Minuman di Kasir', price: 3000000, x: 940, lvl: 6, traffic: 0, chiller: true, desc: 'Pembeli di kasir sering tambah minuman dingin.' }
];

// ---- ULASAN (teks dibuat dari kejadian nyata di game) ----
D.reviewText = {
  antre: ['Antrenya lama banget, sampai pegal nunggu.', 'Kasir cuma satu, nunggu kelamaan. Tolong tambah petugas.', 'Sudah antre lama akhirnya pulang. Kecewa.'],
  antre_sedang: ['Agak antre, tapi pelayanannya oke.', 'Lumayan nunggu, tapi barangnya lengkap.'],
  stok: ['Barang yang saya cari kosong. Rak kelihatan kosong.', 'Stok sering habis, terpaksa cari ke tempat lain.'],
  salah: ['Obat yang diberikan tidak sesuai. Bahaya, mohon lebih teliti!', 'Petugas kurang teliti, obatnya salah.'],
  ed: ['Dapat barang KEDALUWARSA! Tolong cek tanggal ED.', 'Produknya sudah lewat tanggal kedaluwarsa. Sangat kecewa.'],
  paksa: ['Ditawari macam-macam produk, kesannya maksa.', 'Mau beli satu barang malah disodori banyak produk.'],
  darurat_upsell: ['Lagi darurat malah ditawari produk. Tidak peka.', 'Anak saya sakit, malah ditawari suplemen.'],
  kotor: ['Lantainya kotor, kurang nyaman.', 'Apoteknya kurang bersih, ada noda di lantai.'],
  biasa: ['Biasa saja.', 'Pelayanan standar, cukup.'],
  ramah: ['Apotekernya ramah dan sabar menjelaskan.', 'Pelayanan ramah, dijelaskan cara pakainya dengan jelas.', 'Petugasnya sopan dan informatif. Recommended!'],
  cepat: ['Pelayanan cepat, tidak pakai lama.', 'Kasirnya sigap, antre sebentar saja.'],
  lengkap: ['Produknya lengkap, dari obat sampai camilan sehat.', 'Belanja kebutuhan sehat sekeluarga cukup di sini.'],
  bersih: ['Apoteknya bersih, terang dan wangi.', 'Tempatnya rapi dan bersih, nyaman belanja.'],
  promo: ['Harga promonya mantap, hemat!', 'Lagi ada diskon, jadi borong.'],
  upsell_ok: ['Apotekernya kasih saran produk pendamping yang pas.', 'Disarankan vitamin yang cocok, bukan asal jual. Terima kasih!'],
  rx_ok: ['Resep dilayani cepat dan teliti, etiketnya jelas.', 'Obat resep lengkap, dijelaskan aturan pakainya.'],
  rujuk_ok: ['Petugas jujur menyarankan ke dokter, terima kasih sudah peduli.', 'Tidak asal kasih obat, disarankan periksa ke dokter. Profesional.'],
  spg: ['Mbak SPG-nya informatif, bantu pilih produk.', 'Dibantu SPG yang ramah, jadi gampang cari barang.'],
  antar: ['Pesan antar cepat sampai, barang aman.']
};
D.reviewNames = ['Rina S.', 'Dodi P.', 'Sinta W.', 'Agus H.', 'Maya L.', 'Fajar R.', 'Lina K.', 'Hadi S.', 'Yusuf A.', 'Ratna D.', 'Bagus T.', 'Fitri N.', 'Indah P.', 'Eko W.', 'Nurul H.', 'Andi M.', 'Sari R.', 'Tono B.', 'Wulan A.', 'Reza F.'];
D.replyTemplates = [
  { id: 'thanks', text: 'Terima kasih atas ulasannya! Senang bisa membantu, sampai jumpa lagi 🙏', fit: s => s >= 4 },
  { id: 'sorry', text: 'Mohon maaf atas ketidaknyamanannya. Masukan Anda kami jadikan perbaikan, semoga kunjungan berikutnya lebih baik.', fit: s => s <= 3 },
  { id: 'invite', text: 'Terima kasih masukannya. Silakan mampir lagi, ada promo mingguan & cek tensi gratis untuk member.', fit: s => s >= 3 }
];

// ---- EVENT MINGGUAN (berganti tiap 7 hari game) ----
D.events = [
  { id: 'hkn', name: 'Pekan Hari Kesehatan Nasional', icon: '🇮🇩', traffic: 0.15, missionBonus: 1.5, desc: 'Pengunjung +15%, hadiah misi ×1,5.' },
  { id: 'dbd', name: 'Waspada Musim DBD', icon: '🦟', traffic: 0.05, rain: 0.6, prefer: ['alkes', 'minuman'], sw: 0.08, desc: 'Banyak keluhan demam. Demam tinggi >2 hari, bintik merah, nyeri perut, mimisan → sarankan segera ke dokter/puskesmas.' },
  { id: 'vitamin', name: 'Bulan Vitamin & Imunitas', icon: '🍊', traffic: 0.05, prefer: ['vitamin'], upsell: 0.1, desc: 'Upsell vitamin lebih mudah diterima (+10%).' },
  { id: 'ibu', name: 'Pekan Ibu & Bayi', icon: '👶', traffic: 0.05, prefer: ['bayi'], desc: 'Pembeli produk ibu & bayi meningkat.' }
];

// ---- KUIS FARMASI HARIAN (edukasi umum, bukan acuan medis) ----
D.quiz = [
  { q: 'Logo lingkaran HIJAU bergaris tepi hitam pada kemasan obat artinya…', a: ['Obat bebas', 'Obat keras', 'Narkotika'], c: 0, e: 'Logo hijau = obat bebas, boleh dibeli tanpa resep.' },
  { q: 'Logo lingkaran BIRU bergaris tepi hitam artinya…', a: ['Obat bebas terbatas', 'Jamu', 'Obat keras'], c: 0, e: 'Biru = obat bebas terbatas, ada peringatan khusus di kemasan.' },
  { q: 'Logo huruf K dalam lingkaran MERAH artinya…', a: ['Obat keras, harus dengan resep dokter', 'Obat kedaluwarsa', 'Kosmetik'], c: 0, e: 'Obat keras hanya diserahkan dengan resep dokter.' },
  { q: 'Prinsip FEFO dalam pengelolaan stok berarti…', a: ['Yang kedaluwarsa paling dekat dijual duluan', 'Yang terakhir datang dijual duluan', 'Yang paling mahal dijual duluan'], c: 0, e: 'FEFO = First Expired, First Out.' },
  { q: 'Obat LASA adalah…', a: ['Obat yang nama/rupanya mirip', 'Obat generik', 'Obat luar'], c: 0, e: 'LASA = Look-Alike Sound-Alike; rawan tertukar, perlu dicek ulang.' },
  { q: 'Antibiotik dari dokter sebaiknya…', a: ['Diminum sesuai resep sampai habis', 'Dihentikan kalau sudah enakan', 'Dibagi ke keluarga'], c: 0, e: 'Ikuti petunjuk dokter/apoteker; jangan dibagi atau dihentikan sendiri.' },
  { q: 'Produk kedaluwarsa yang ditemukan di rak harus…', a: ['Dipisahkan & dimusnahkan sesuai prosedur', 'Didiskon', 'Dikembalikan ke rak'], c: 0, e: 'Produk ED tidak boleh dijual.' },
  { q: 'Obat berlabel "simpan di lemari es" disimpan di…', a: ['Kulkas bagian bawah (bukan freezer)', 'Freezer', 'Dekat jendela'], c: 0, e: 'Ikuti suhu di kemasan; jangan dibekukan kecuali diminta.' },
  { q: 'Tanda bahaya pada anak demam yang perlu segera ke dokter…', a: ['Kejang, sesak, lemas/tidak mau minum', 'Nafsu makan sedikit turun', 'Bersin sesekali'], c: 0, e: 'Tanda bahaya = rujuk, jangan swamedikasi.' },
  { q: 'Oralit terutama digunakan untuk…', a: ['Mengganti cairan & elektrolit saat diare', 'Menurunkan demam', 'Vitamin harian'], c: 0, e: 'Oralit mencegah dehidrasi saat diare/muntah.' },
  { q: 'Angka SPF pada sunscreen menunjukkan perlindungan terhadap…', a: ['Sinar UVB', 'Nyamuk', 'Bakteri'], c: 0, e: 'SPF = perlindungan UVB; PA/broad spectrum untuk UVA.' },
  { q: 'Cuci tangan pakai sabun yang benar: gosok tangan minimal sekitar…', a: ['20 detik', '3 detik', '5 menit'], c: 0, e: 'Gosok semua bagian tangan ±20 detik lalu bilas.' },
  { q: 'Sebelum memberi obat bebas, apoteker sebaiknya menanyakan…', a: ['Usia, hamil/menyusui, alergi & obat lain', 'Hobi pasien', 'Merek HP pasien'], c: 0, e: 'Skrining singkat mencegah obat yang tidak cocok.' },
  { q: 'Swamedikasi artinya…', a: ['Pengobatan sendiri keluhan ringan dengan obat bebas', 'Operasi kecil', 'Pengobatan wajib resep'], c: 0, e: 'Untuk keluhan ringan; kalau tidak membaik / ada tanda bahaya → dokter.' },
  { q: 'Obat generik adalah obat yang…', a: ['Diberi nama sesuai zat aktifnya', 'Pasti palsu', 'Tidak punya izin edar'], c: 0, e: 'Generik bermutu dengan zat aktif yang sama, harga lebih hemat.' },
  { q: 'Catatan suhu ruang penyimpanan obat dibuat untuk…', a: ['Memastikan obat disimpan sesuai syarat', 'Hiasan dinding', 'Menghitung omset'], c: 0, e: 'Suhu yang salah bisa merusak mutu obat.' }
];

// ---- PRESTASI ----
D.achievements = [
  { id: 'rx1', icon: '📄', name: 'Resep Pertama', desc: 'Layani 1 resep dengan tepat', test: s => s.stats.rxOk >= 1, dia: 1 },
  { id: 'rx25', icon: '⚕️', name: 'Apoteker Teliti', desc: '25 resep tepat', test: s => s.stats.rxOk >= 25, dia: 3 },
  { id: 'serve100', icon: '🧺', name: '100 Pelanggan', desc: 'Layani 100 pelanggan', test: s => s.totalServed >= 100, dia: 2 },
  { id: 'serve1000', icon: '🏬', name: 'Apotek Favorit', desc: 'Layani 1.000 pelanggan', test: s => s.totalServed >= 1000, dia: 5 },
  { id: 'up10', icon: '🛍️', name: 'Upsell Sopan', desc: '10 upsell relevan diterima', test: s => s.stats.upRel >= 10, dia: 2 },
  { id: 'up50', icon: '🍊', name: 'Konsultan Vitamin', desc: '50 upsell relevan diterima', test: s => s.stats.upRel >= 50, dia: 4 },
  { id: 'rujuk5', icon: '🏥', name: 'Peduli Keselamatan', desc: 'Rujuk 5 kasus bahaya dengan benar', test: s => s.stats.referOk >= 5, dia: 3 },
  { id: 'shelf10', icon: '🗄️', name: 'Supermarket Sehat', desc: 'Punya 10 rak', test: s => s.shelves >= 10, dia: 3 },
  { id: 'spg1', icon: '👥', name: 'Bos Kecil', desc: 'Rekrut SPG pertama', test: s => s.spg.length >= 1, dia: 1 },
  { id: 'insp', icon: '📋', name: 'Lolos Inspeksi', desc: 'Lulus inspeksi tanpa temuan', test: s => s.stats.inspPass >= 1, dia: 3 },
  { id: 'rating45', icon: '⭐', name: 'Bintang 4,5', desc: 'Rata-rata ulasan ≥ 4,5 (min. 20 rating)', test: (s, avg) => s.ratings.length >= 20 && avg >= 4.5, dia: 3 },
  { id: 'streak7', icon: '📅', name: 'Rajin Buka Toko', desc: 'Login 7 hari berturut-turut', test: s => s.login.best >= 7, dia: 3 },
  { id: 'quiz10', icon: '🎓', name: 'Juara Kuis', desc: 'Jawab 10 kuis harian dengan benar', test: s => s.stats.quizOk >= 10, dia: 2 },
  { id: 'omset100', icon: '💰', name: 'Omset 100 Juta', desc: 'Total omset Rp100.000.000', test: s => s.stats.totalOmset >= 1e8, dia: 5 },
  { id: 'top3', icon: '🏆', name: 'Podium Bulanan', desc: 'Masuk 3 besar peringkat bulanan', test: s => s.stats.podium >= 1, dia: 5 }
];
D.branch2 = { level: 20, omset: 1e8 };

// ---- HADIAH LOGIN HARIAN (pasti, bukan gacha) ----
D.loginRewards = [{ cash: 100000 }, { diamonds: 2 }, { cash: 200000 }, { diamonds: 3 }, { cash: 300000 }, { diamonds: 5 }, { cash: 500000, diamonds: 10 }];

// ---- NAMA APOTEK: filter kata kasar sederhana ----
D.badWords = ['anjing', 'anjg', 'anjir', 'bangsat', 'bgst', 'babi', 'kontol', 'kntl', 'memek', 'mmk', 'ngentot', 'ngntd', 'jancok', 'jancuk', 'cok', 'goblok', 'goblog', 'tolol', 'bego', 'kampret', 'setan', 'iblis', 'pepek', 'tai', 'taik', 'bajingan', 'keparat', 'lonte', 'pelacur', 'perek', 'asu', 'pantek', 'puki', 'jembut', 'sialan', 'brengsek', 'idiot', 'fuck', 'shit', 'bitch', 'dick', 'pussy', 'cunt', 'asshole', 'bastard', 'nigger', 'nigga', 'slut', 'whore', 'porn', 'sex', 'nazi', 'rape'];
D.leaderboardRewards = [{ rank: 1, pct: 0.30, diamonds: 5 }, { rank: 2, pct: 0.20, diamonds: 5 }, { rank: 3, pct: 0.15, diamonds: 5 }];
D.omsetDayCap = lvl => 4000000 + lvl * 500000; // batas omset yang dihitung ke peringkat per hari game
})();

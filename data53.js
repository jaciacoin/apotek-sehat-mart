// Data v5.3: gaya visual per cabang, kru unik per cabang, interior EKSKLUSIF 💎, musim, spesial harian, album, hadiah antar pemain.
// Semua nama orang, merek & tempat FIKTIF. Game ini hiburan/edukasi, bukan acuan medis.
(() => {
const D = window.GAME_DATA;
// ---------- GAYA CABANG ----------
// palet lantai/dinding/rak/kasir + seragam kru + lingkungan sekitar (env) yang digambar di kanvas
D.locStyle = {
  pusat: { env: 'street', short: '' },
  mall: { env: 'mall', floor1: '#f4f0ea', floor2: '#e6ded3', pattern: 'marble', wall: '#ede7f6', accent: '#5e35b1', shelf: ['#f3eefb', '#fbf9ff', '#b9a9d6'], kasir: ['#4527a0', '#7e57c2', '#311b92'], uniform: '#3949ab', trim: '#c5cae9', cap: '#3949ab', sash: '#ffd54f', hud: 'rgba(69,39,160,.62)', mood: 'Atrium mal ber-AC, lampu terang, ramai pengunjung.' },
  rs: { env: 'rs', floor1: '#f1f8f7', floor2: '#e0efed', pattern: 'tile', wall: '#e0f2f1', accent: '#00897b', shelf: ['#eef7f6', '#ffffff', '#a7c9c5'], kasir: ['#00796b', '#4db6ac', '#004d40'], uniform: '#00897b', trim: '#b2dfdb', cap: '#00897b', sash: '#ffffff', hud: 'rgba(0,105,92,.62)', mood: 'Steril & tenang, banyak pasien membawa resep.' },
  bdg: { env: 'bdg', floor1: '#ead9bd', floor2: '#dcc59f', pattern: 'wood', wall: '#e8f0e4', accent: '#2e7d32', shelf: ['#efe3cf', '#f8f1e4', '#b89f7c'], kasir: ['#5d4037', '#8d6e63', '#3e2723'], uniform: '#6d4c41', trim: '#d7ccc8', cap: '#2e7d32', sash: '#a5d6a7', hud: 'rgba(46,95,50,.62)', mood: 'Sejuk berkabut, bukit hijau & angkot lalu-lalang.' },
  sby: { env: 'sby', floor1: '#f5dcc8', floor2: '#ebc8ad', pattern: 'terrazzo', wall: '#fff3e0', accent: '#e65100', shelf: ['#fff1e3', '#fff8f0', '#d7a77f'], kasir: ['#bf360c', '#ff8a65', '#8c2a07'], uniform: '#ef6c00', trim: '#ffe0b2', cap: '#e65100', sash: '#ffffff', hud: 'rgba(191,54,12,.6)', mood: 'Kota pelabuhan yang panas & sibuk, crane & kapal di kejauhan.' },
  jkt: { env: 'jkt', floor1: '#e4e7eb', floor2: '#cfd5db', pattern: 'granite', wall: '#eceff1', accent: '#263238', shelf: ['#eceff1', '#fafafa', '#90a4ae'], kasir: ['#212121', '#616161', '#000000'], uniform: '#212121', trim: '#ffd54f', cap: '#263238', sash: '#ffd54f', hud: 'rgba(33,33,33,.6)', mood: 'Gedung pencakar langit, jalan padat, eksekutif sibuk.' },
  bali: { env: 'bali', floor1: '#f6ecd8', floor2: '#ebdcbf', pattern: 'wood', wall: '#e0f7fa', accent: '#00838f', shelf: ['#f3ead6', '#fdf7ec', '#c2a878'], kasir: ['#8d6e63', '#bcaaa4', '#5d4037'], uniform: '#00acc1', trim: '#fff59d', cap: '#00838f', sash: '#ff8a65', batik: true, hud: 'rgba(0,131,143,.58)', mood: 'Tropis & santai: pantai, pohon kelapa, turis bertopi.' }
};
// warga lokal: tipe pelanggan yang lebih sering muncul + gaya pakaian
D.localCrowd = {
  mall: { types: ['mahasiswa', 'pemuda', 'ibu_hijab', 'bapak_kantor', 'ibu_bayi', 'anak'], label: 'pengunjung mal' },
  rs: { types: ['nenek', 'kakek', 'ibu_bayi', 'hamil', 'bapak_kantor', 'ibu_hijab'], label: 'pasien & keluarga' },
  bdg: { types: ['mahasiswa', 'mahasiswa', 'pemuda', 'pemuda', 'ibu_hijab'], hoodie: 0.5, label: 'mahasiswa' },
  sby: { types: ['ibu_hijab', 'kakek', 'nenek', 'bapak_kantor', 'ibu_bayi', 'pemuda'], label: 'warga pasar' },
  jkt: { types: ['bapak_kantor', 'bapak_kantor', 'mahasiswa', 'ibu_hijab', 'pemuda'], label: 'pekerja kantoran' },
  bali: { types: ['pemuda', 'mahasiswa', 'ibu_hijab', 'bapak_kantor'], tourist: 0.5, label: 'turis' }
};
// ---------- NAMA KRU (unik di semua cabang) ----------
D.namePool = {
  general: ['Rina', 'Dewi', 'Putri', 'Ayu', 'Nadia', 'Salsa', 'Intan', 'Mega', 'Tari', 'Vina', 'Sari', 'Lestari', 'Wulan', 'Fitri', 'Anisa', 'Rahma', 'Yuni', 'Indri', 'Citra', 'Laras', 'Nur', 'Siska', 'Tika', 'Novi', 'Ratna', 'Dian', 'Eka', 'Ika', 'Mira', 'Septi', 'Andi', 'Budi', 'Rizky', 'Fajar', 'Agus', 'Hendra', 'Dimas', 'Yoga', 'Bayu', 'Arif', 'Rudi', 'Taufik', 'Irfan', 'Wahyu', 'Galih', 'Reza', 'Doni', 'Ilham', 'Rangga', 'Teguh'],
  mall: ['Clarissa', 'Vanessa', 'Jessica', 'Kevin', 'Stefanus', 'Michelle', 'Aurel', 'Bryan', 'Felicia', 'Natasha', 'Jonathan', 'Cindy'],
  rs: ['Suster Ani', 'Suster Lina', 'Bidan Ratih', 'Pak Darto', 'Bu Endang', 'Mas Joko', 'Mbak Sri', 'Pak Slamet', 'Bu Warsini', 'Mas Bagus', 'Mbak Tyas', 'Pak Harun'],
  bdg: ['Asep', 'Ujang', 'Euis', 'Neng Ai', 'Cecep', 'Dadang', 'Yayan', 'Teh Rani', 'Kang Ade', 'Iis', 'Ceu Popon', 'Aa Gilang'],
  sby: ['Cak Ali', 'Cak Imin', 'Ning Eva', 'Mas Yudi', 'Rusdi', 'Mbak Lilik', 'Siti Aminah', 'Cak Kartolo', 'Ning Dita', 'Arek Bonek', 'Wiwik', 'Sugeng'],
  jkt: ['Bang Rafi', 'Mpok Ijah', 'Bang Jali', 'Mpok Nori', 'Rizal', 'Siti', 'Haris', 'Melati', 'Bang Udin', 'Nadine', 'Fahri', 'Tasya'],
  bali: ['Made Wirawan', 'Ketut Sari', 'Wayan Arta', 'Nyoman Ayu', 'Putu Eka', 'Komang Dewi', 'Kadek Bayu', 'Gede Surya', 'Luh Putu', 'Ni Made Rai', 'Wayan Sudi', 'Ketut Adi']
};
D.crewRoles = [ // per cabang (pusat memakai kru lama)
  { id: 'apoteker', label: 'Apoteker penanggung jawab', prefix: 'Apt.' },
  { id: 'kasir', label: 'Kasir', prefix: '' },
  { id: 'magang', label: 'Asisten Magang', prefix: '' },
  { id: 'senior', label: 'Apoteker Pendamping Senior', prefix: 'Apt.' },
  { id: 'ahli', label: 'Apoteker Ahli', prefix: 'Apt.' }
];
// ---------- INTERIOR EKSKLUSIF 💎 (dipasang per toko, terlihat di kanvas + bonus kecil) ----------
// bonus: traffic/patience/impulse (dijumlah lewat mod()), sales (kas +x%), repDay (reputasi per hari)
D.interior = [
  { id: 'marmer', name: 'Lantai Marmer Premium', icon: '🪨', dia: 160, kind: 'floor', bonus: { patience: 0.04, traffic: 0.02 }, desc: 'Lantai marmer mengilap berurat emas.' },
  { id: 'kristal', name: 'Lampu Gantung Kristal', icon: '💡', dia: 140, kind: 'wall', bonus: { traffic: 0.03 }, desc: 'Tiga lampu kristal berkilau di langit-langit.' },
  { id: 'signage', name: 'Dinding Digital Signage', icon: '📺', dia: 180, kind: 'wall', bonus: { impulse: 0.06 }, desc: 'Layar promo bergerak — pembeli lebih sering ambil item tambahan.' },
  { id: 'akuarium', name: 'Akuarium Ikan Hias', icon: '🐠', dia: 120, kind: 'floor', bonus: { patience: 0.05 }, desc: 'Ikan berenang menenangkan pelanggan yang antre.' },
  { id: 'hijau', name: 'Dinding Tanaman (Green Wall)', icon: '🌿', dia: 110, kind: 'wall', bonus: { patience: 0.02, repDay: 0.25 }, desc: 'Taman vertikal di sisi kiri toko, udara terasa segar.' },
  { id: 'robot', name: 'Robot Kasir Asisten', icon: '🤖', dia: 220, kind: 'floor', bonus: { patience: 0.04, sales: 0.01 }, desc: 'Robot penyapa yang membantu antrean kasir.' },
  { id: 'led', name: 'Rak Pintar LED', icon: '🌈', dia: 200, kind: 'wall', bonus: { impulse: 0.08 }, desc: 'Strip LED berwarna di semua rak.' },
  { id: 'konsul', name: 'Ruang Konsultasi Premium', icon: '🩺', dia: 240, kind: 'floor', bonus: { sales: 0.015, repDay: 0.3 }, desc: 'Bilik kaca untuk konseling obat privat.' },
  { id: 'pijat', name: 'Pojok Kursi Pijat', icon: '💺', dia: 130, kind: 'floor', bonus: { patience: 0.06 }, desc: 'Kursi pijat elektrik untuk pelanggan menunggu.' },
  { id: 'anak', name: 'Taman Bermain Anak Deluxe', icon: '🧸', dia: 100, kind: 'floor', bonus: { patience: 0.04, traffic: 0.02 }, desc: 'Karpet warna-warni, balok & perosotan mini.' },
  { id: 'photobooth', name: 'Photo Booth Selfie', icon: '📸', dia: 150, kind: 'floor', bonus: { traffic: 0.04 }, desc: 'Pelanggan berfoto & membagikannya — apotek makin dikenal.' },
  { id: 'musiman', name: 'Dekorasi Musiman', icon: '🎄', dia: 90, kind: 'wall', bonus: { traffic: 0.02 }, season: true, desc: 'Dekorasi berganti otomatis: Natal & Tahun Baru, Ramadan & Lebaran, musim hujan. Bonus musim ×2.' },
  // khusus lokasi
  { id: 'galeri', name: 'Galeri Sejarah Apotek', icon: '🏛️', dia: 180, kind: 'wall', loc: 'pusat', bonus: { traffic: 0.02, repDay: 0.3 }, desc: 'KHUSUS PUSAT: dinding foto perjalanan apotekmu.' },
  { id: 'fasad', name: 'Fasad LED Mall', icon: '✨', dia: 260, kind: 'wall', loc: 'mall', bonus: { traffic: 0.06 }, desc: 'KHUSUS MALL: bingkai etalase LED berwarna yang menarik pengunjung atrium.' },
  { id: 'lounge', name: 'Lounge Tunggu Pasien', icon: '🛋️', dia: 240, kind: 'floor', loc: 'rs', bonus: { patience: 0.10, repDay: 0.3 }, desc: 'KHUSUS RS: sofa empuk & TV antrean untuk pasien.' },
  { id: 'kopi', name: 'Pojok Teh & Kopi Hangat', icon: '☕', dia: 160, kind: 'floor', loc: 'bdg', bonus: { patience: 0.05, sales: 0.01 }, desc: 'KHUSUS BANDUNG: teh hangat gratis di udara sejuk.' },
  { id: 'kipas', name: 'Kipas Kabut Sejuk', icon: '🌬️', dia: 140, kind: 'floor', loc: 'sby', bonus: { patience: 0.06, traffic: 0.02 }, desc: 'KHUSUS SURABAYA: kipas embun penangkal panas.' },
  { id: 'kiosk', name: 'Kiosk Pesan Cepat', icon: '🖥️', dia: 220, kind: 'floor', loc: 'jkt', bonus: { traffic: 0.04, impulse: 0.04 }, desc: 'KHUSUS JAKARTA: layar sentuh pesan-ambil untuk eksekutif sibuk.' },
  { id: 'gazebo', name: 'Gazebo Rotan Tropis', icon: '🛖', dia: 200, kind: 'floor', loc: 'bali', bonus: { traffic: 0.05 }, desc: 'KHUSUS BALI: gazebo rotan & bunga kamboja.' }
];
D.albumRewards = [ // jumlah item interior UNIK yang dimiliki di semua toko → kas + XP (tanpa 💎)
  { n: 3, cash: 5000000, xp: 300, title: 'Penata Interior' },
  { n: 6, cash: 12000000, xp: 600, title: 'Desainer Apotek' },
  { n: 10, cash: 25000000, xp: 1000, title: 'Arsitek Sehat' },
  { n: 19, cash: 60000000, xp: 2500, title: 'Kolektor Interior Legendaris' }
];
// ---------- MUSIM (kalender WIB; tanggal Ramadan perkiraan) ----------
D.seasons = [
  { id: 'natal', name: 'Natal & Tahun Baru', icon: '🎄', test: (m, d) => m === 12 || (m === 1 && d <= 6), cats: ['premium', 'makanan', 'minuman', 'inovasi'], traffic: 0.06 },
  { id: 'ramadan', name: 'Ramadan', icon: '🌙', ranges: [['2027-02-08', '2027-03-09'], ['2028-01-28', '2028-02-25'], ['2029-01-16', '2029-02-13']], cats: ['vitamin', 'makanan', 'minuman', 'herbal'], traffic: 0.06 },
  { id: 'lebaran', name: 'Lebaran', icon: '🕌', ranges: [['2027-03-10', '2027-03-17'], ['2028-02-26', '2028-03-04'], ['2029-02-14', '2029-02-21']], cats: ['premium', 'makanan', 'obat'], traffic: 0.08 },
  { id: 'flu', name: 'Musim Hujan & Flu', icon: '🌧️', test: m => [12, 1, 2].includes(m), cats: ['obat', 'vitamin'], traffic: 0.04 }
];
// ---------- TARGET MINI PER CABANG ----------
D.branchGoal = { base: 10000000, perFoot: 140000, reward: 0.06, xp: 150 }; // target omset mingguan = base + foot×perFoot; hadiah 6% target
D.rivalBonus = 2500000; // cabang laba tertinggi minggu itu
// ---------- KIRIM HADIAH ANTAR PEMAIN ----------
D.gift = { minLevel: 8, minAgeDays: 3, fee: 0.10, maxDiaDay: 50, maxCashDay: 5000000, maxRecvDiaDay: 100, maxPerDay: 3, minCash: 100000, maxCash: 5000000, minDia: 1, maxDia: 50, msgMax: 60 };
})();

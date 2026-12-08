// Data v5.4: Meme Coin Lab (SIMULASI FIKSI), maskot Punai, cuaca, Racik Obat, Ramuan Langka, selebriti, rival mingguan
// Semua nama, koin, bursa & orang FIKTIF. Bukan aset kripto nyata, bukan saran investasi, bukan acuan medis.
(() => {
const D = window.GAME_DATA;
D.devEmail = D.devEmail || 'dekasaputra1197@gmail.com';
// ---------- MEME COIN LAB ----------
D.coin = {
  disclaimer: 'Simulasi fiksi, bukan aset kripto nyata.',
  launchpad: 'PumpPasar', dex: 'PasarSwap',
  launchFeeDia: 20, maxPerDay: 3, maxActiveOwn: 4,
  supply: 1e9, R0: 30e6, T0: 1.073e9, gradMcap: 600e6, fee: 0.01, dexMult: 4,
  devCapBase: 5e6, devCapPerLvl: 1e6, devMaxShare: 0.10, buyCapBase: 10e6, buyCapPerLvl: 2e6,
  tickMs: 3000, histLen: 90, maxCoins: 14, rugBase: 0.0015, lockTicks: 120, lockDia: 8,
  boosters: [
    { id: 'hype', name: 'Hype Pack', icon: '📣', cash: 3e6, dia: 0, hype: 0.45, desc: 'Spanduk & grup obrolan fiktif: hype awal +45%' },
    { id: 'influ', name: 'Influencer Bayangan', icon: '🕶️', cash: 0, dia: 5, hype: 0.9, desc: 'Akun anonim ramai-ramai promosi: hype awal +90%' }
  ],
  posts: [
    { id: 'meme', icon: '😂', name: 'Posting meme lucu', cash: 0, dia: 0, hype: 0.18, cd: 20 },
    { id: 'edu', icon: '🩺', name: 'Thread edukasi kesehatan', cash: 0, dia: 0, hype: 0.12, health: 0.22, cd: 30 },
    { id: 'give', icon: '🎁', name: 'Giveaway komunitas', cash: 2e6, dia: 0, hype: 0.38, cd: 40 },
    { id: 'shill', icon: '📢', name: 'Bayar influencer besar', cash: 0, dia: 8, hype: 0.8, risk: 0.2, cd: 80 }
  ],
  healthWords: ['obat', 'sehat', 'vit', 'jamu', 'herbal', 'apotek', 'farma', 'dokter', 'medis', 'paracet', 'batuk', 'flu', 'imun', 'sembuh', 'racik', 'tablet', 'sirup', 'puyer', 'madu', 'jahe', 'kunyit', 'temulawak'],
  banned: ['bitcoin', 'btc', 'ethereum', 'eth', 'solana', 'sol', 'doge', 'pepe', 'shib', 'bnb', 'usdt', 'usdc', 'xrp', 'ripple', 'pumpfun', 'pump.fun', 'binance', 'tokocrypto', 'indodax'],
  logoColors: ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa', '#ec407a', '#546e7a', '#212121'],
  logoIcons: ['🐦', '💊', '🌿', '🍯', '🐸', '🐱', '🚀', '🔥', '🍜', '🍌', '🐉', '⭐', '🌙', '🦆', '🧪', '🏥', '🥥', '🪙', '🌶️', '👑'],
  logoShapes: ['circle', 'square', 'hex'],
  presets: [ // logo siap pakai
    { ico: '🐦', bg: '#43a047', shape: 'circle' }, { ico: '💊', bg: '#1e88e5', shape: 'hex' }, { ico: '🌿', bg: '#2e7d32', shape: 'square' }, { ico: '🍯', bg: '#fb8c00', shape: 'circle' },
    { ico: '🚀', bg: '#8e24aa', shape: 'hex' }, { ico: '🐉', bg: '#e53935', shape: 'circle' }, { ico: '🌙', bg: '#212121', shape: 'circle' }, { ico: '🍜', bg: '#fdd835', shape: 'square' }
  ],
  npcPre: ['Cilok', 'Mbah', 'Kucing', 'Tahu', 'Bebek', 'Ojol', 'Kopi', 'Sultan', 'Gorengan', 'Pisang', 'Warung', 'Jamu', 'Kerupuk', 'Angkot', 'Sambal', 'Bakso', 'Lele', 'Tempe'],
  npcSuf: ['Cuan', 'Moon', 'Gacor', 'Rocket', 'Jaya', 'Maju', 'Kaya', 'Gokil', 'Bulat', 'Sakti', 'Pedas', 'Kilat', 'Mantap', 'Juara'],
  npcIcons: ['🐱', '🍢', '☕', '🦆', '🛵', '🌶️', '🍌', '🐟', '🥥', '🍜', '👴', '🚌'],
  traders: ['wibu_tajir', 'si_kucing', 'mamah_muda', 'paijo88', 'ojol_cuan', 'ratu_gorengan', 'bang_jago', 'kang_cilok', 'neng_geulis', 'sultan_andara', 'bocil_gacor', 'pakde_sakti', 'anak_kos', 'tante_mall', 'abang_lele', 'dr_kepo', 'apoteker_sepuh', 'bot_pump_01', 'paus_007', 'sniper_x'],
  chatter: ['to the moon! 🚀', 'gas terus', 'ini mah cuma gorengan', 'hati-hati rug', 'FOMO nih 😅', 'udah profit dikit, cabut', 'komunitasnya rame', 'devnya apoteker katanya', 'bleeding parah 😭', 'beli di dip ah', 'wah naik!', 'sepi banget...'],
  events: {
    viral: ['🔥 Postingan viral! Pembeli berdatangan', '🔥 Dibahas di grup keluarga se-RT!'],
    whaleBuy: ['🐋 Paus fiktif memborong!', '🐋 Si Sultan Andara masuk besar-besaran'],
    whaleDump: ['🐻 Paus fiktif menjual besar', '🐻 Seseorang cuci gudang!'],
    rug: ['🚨 RUGPULL! Bot sniper menguras likuiditas — harga ambruk', '🚨 RUGPULL! Dompet misterius membuang semua koin'],
    grad: '🎓 Lulus bonding curve → listing di PasarSwap (DEX fiktif)!'
  }
};
// ---------- MASKOT PUNAI ----------
D.pet = {
  name: 'Punai', maxLv: 10, xpNeed: lv => Math.round(30 * lv * lv + 40 * lv),
  foods: [ { id: 'biji', name: 'Biji-bijian', icon: '🌾', cash: 20000, xp: 10, full: 20 }, { id: 'pisang', name: 'Pisang Manis', icon: '🍌', cash: 120000, xp: 40, full: 35 }, { id: 'madu', name: 'Madu Herbal', icon: '🍯', cash: 600000, xp: 170, full: 60 } ],
  accs: [ { lv: 3, id: 'topi', name: 'Topi Apoteker', icon: '🎓' }, { lv: 5, id: 'steto', name: 'Stetoskop Mini', icon: '🩺' }, { lv: 7, id: 'jubah', name: 'Jubah Putih', icon: '🥼' }, { lv: 10, id: 'mahkota', name: 'Mahkota Emas', icon: '👑' } ],
  skins: [ { id: 'hijau', name: 'Punai Hijau', dia: 0 }, { id: 'emas', name: 'Punai Emas', dia: 60 }, { id: 'pelangi', name: 'Punai Pelangi', dia: 0, quest: true } ],
  patPerLv: 0.01, salesPerLv: 0.003, decay: 35, tapMax: 5
};
// ---------- CUACA ----------
D.weather = {
  cerah: { icon: '☀️', name: 'Cerah', traffic: 1.0, sw: 0 },
  mendung: { icon: '☁️', name: 'Mendung', traffic: 0.97, sw: 0.03 },
  hujan: { icon: '🌧️', name: 'Hujan — flu meningkat', traffic: 0.93, sw: 0.08 },
  badai: { icon: '⛈️', name: 'Badai — pesanan antar membludak', traffic: 0.82, sw: 0.15, mp: 1.6 },
  panas: { icon: '🥵', name: 'Panas terik — minuman laris', traffic: 0.97, sw: 0 }
};
D.weatherMix = { // bobot per musim (hujan: Okt–Mar, kemarau: Apr–Sep)
  hujan: { cerah: 22, mendung: 20, hujan: 34, badai: 12, panas: 12 },
  kemarau: { cerah: 42, mendung: 14, hujan: 10, badai: 3, panas: 31 }
};
// ---------- RACIK OBAT ----------
D.racik = {
  perDay: 3, cost: 50000, base: 150000, perLvl: 40000,
  recipes: [
    { id: 'puyer', name: 'Puyer Batuk Nenek', icon: '🥄', ing: ['🍯', '🌿', '🧂'], desc: 'Campuran madu, daun sirih & garam halus' },
    { id: 'salep', name: 'Salep Pegal Juara', icon: '🧴', ing: ['🌶️', '🫚', '🥥'], desc: 'Cabai jawa, jahe & minyak kelapa' },
    { id: 'tonik', name: 'Tonik Segar Pagi', icon: '🍹', ing: ['🍋', '🍯', '🌿'], desc: 'Jeruk nipis, madu & mint' },
    { id: 'teh', name: 'Teh Herbal Tidur Nyenyak', icon: '🍵', ing: ['🌼', '🌿', '🍯'], desc: 'Bunga chamomile & daun pandan' },
    { id: 'bedak', name: 'Bedak Dingin Bayi', icon: '🤍', ing: ['🍚', '🌸', '🥛'], desc: 'Beras halus & bunga melati' },
    { id: 'kunyit', name: 'Kunyit Asam Segar', icon: '🟡', ing: ['🟠', '🍋', '🍯'], desc: 'Kunyit, asam jawa & gula aren' }
  ],
  zone: 0.16, speed: [1.0, 1.35, 1.7], stirNeed: [10, 14, 18]
};
// ---------- RAMUAN LANGKA (quest line fantasi) ----------
D.langka = {
  items: [
    { id: 'rembulan', name: 'Bunga Rembulan', icon: '🌙' }, { id: 'naga', name: 'Akar Naga', icon: '🐉' }, { id: 'embun', name: 'Embun Pelangi', icon: '🌈' },
    { id: 'api', name: 'Jamur Api', icon: '🔥' }, { id: 'es', name: 'Lumut Es', icon: '❄️' }, { id: 'bintang', name: 'Debu Bintang', icon: '✨' }
  ],
  dropRacik: [0, 0.12, 0.35], dropPet: 0.04, dropRival: 1, dropCeleb: 0.25,
  mbah: 'Mbah Kembang',
  chapters: [
    { n: 1, title: 'Wangsit di Pasar Subuh', story: 'Seorang nenek berselendang batik muncul di pintu apotek. "Aku Mbah Kembang, penjaga resep leluhur. Bantu aku mengumpulkan Bunga Rembulan — mekarnya hanya saat racikan sempurna."', need: { rembulan: 3 }, cash: 5e6, xp: 300, rep: 2 },
    { n: 2, title: 'Akar dari Perut Gunung', story: '"Bagus, Nak. Rembulan sudah bangun. Sekarang kita butuh Akar Naga dan Embun Pelangi — keduanya hanya menghampiri tangan yang telaten."', need: { naga: 3, embun: 2 }, cash: 12e6, xp: 500, rep: 2 },
    { n: 3, title: 'Api yang Menyembuhkan', story: '"Jamur Api tumbuh di dapur yang tak pernah padam. Racik dengan hati-hati, apotekermu akan terkenal hingga ke negeri seberang."', need: { api: 3, rembulan: 2 }, cash: 25e6, xp: 800, rep: 3, acc: 'jubah-api' },
    { n: 4, title: 'Dingin yang Menenangkan', story: '"Lumut Es menyejukkan demam sedalam apa pun. Kumpulkan, lalu kita siapkan wadah batu giok."', need: { es: 3, naga: 2, embun: 2 }, cash: 45e6, xp: 1200, rep: 3 },
    { n: 5, title: 'Tangisan Bintang', story: '"Debu Bintang jatuh di malam tanpa awan. Siapa pun yang mengumpulkannya akan melihat Punai-mu bersinar."', need: { bintang: 3, api: 2, es: 2 }, cash: 80e6, xp: 2000, rep: 4 },
    { n: 6, title: 'Eliksir Punai', story: '"Inilah saatnya, Nak. Semua bahan telah lengkap — kita racik Eliksir Punai, penyembuh legendaris. Cahayanya akan memberkati apotekmu selamanya."', need: { rembulan: 2, naga: 2, embun: 2, api: 2, es: 2, bintang: 2 }, cash: 200e6, xp: 5000, rep: 6, final: true }
  ],
  eliksir: { sales: 0.02, patience: 0.03 }
};
// ---------- SELEBRITI & VIP MISTERIUS ----------
D.celebs = [
  { id: 'dewi', name: 'Dewi Kirana', job: 'Aktris sinetron', icon: '🎬', rare: 1 }, { id: 'bara', name: 'Chef Bara Santoso', job: 'Koki TV', icon: '👨‍🍳', rare: 1 },
  { id: 'reno', name: 'Reno "Si Gesit"', job: 'Atlet lari', icon: '🏃', rare: 1 }, { id: 'kiki', name: 'Kiki Glowing', job: 'Influencer kecantikan', icon: '💄', rare: 1 },
  { id: 'hartono', name: 'Prof. Hartono', job: 'Dokter viral', icon: '🩺', rare: 2 }, { id: 'marhaen', name: 'Pak Marhaen', job: 'Pengusaha properti', icon: '💼', rare: 2 },
  { id: 'nada', name: 'Band Nada Senja', job: 'Grup musik indie', icon: '🎸', rare: 2 }, { id: 'tono', name: 'Tono Jenaka', job: 'Komika', icon: '🎤', rare: 1 },
  { id: 'melati', name: 'Melati Senja', job: 'Penyanyi', icon: '🎶', rare: 2 }, { id: 'wira', name: 'Wira Perkasa', job: 'Atlet pencak silat', icon: '🥋', rare: 1 },
  { id: 'sari', name: 'Sari Voli', job: 'Atlet bola voli', icon: '🏐', rare: 2 }, { id: 'bintang', name: 'Kapten Bintang', job: 'Astronot fiktif', icon: '🧑‍🚀', rare: 3 }
];
D.celebRules = { chance: 0.7, tipBase: 300000, tipPerLvl: 120000, mult: 2.0, rep: 3, xp: 60, first: 200000, albumRewards: [{ n: 4, cash: 5e6, xp: 400, title: 'Penggemar Berat' }, { n: 8, cash: 20e6, xp: 1200, title: 'Kolektor Bintang' }, { n: 12, cash: 80e6, xp: 3000, title: 'Raja Selebriti' }] };
// ---------- RIVAL MINGGUAN ----------
D.rival = {
  bosses: [
    { id: 'gun', name: 'Dr. Gunawan', shop: 'Apotek Jaya Abadi', style: 'Bos Harga Murah', icon: '🧔', uniform: '#b71c1c', taunt: ['Harga kami paling murah se-kota!', 'Pelangganmu akan pindah ke sini minggu ini.'], lose: ['Hmph, minggu depan aku balas!', 'Beruntung saja kau, Nak.'], win: ['Hahaha! Kasihan sekali omsetmu.', 'Belajar dulu sebelum menantang bos.'] },
    { id: 'rat', name: 'Ibu Ratna', shop: 'Farma Prima Elit', style: 'Bos Premium', icon: '👩‍💼', uniform: '#4a148c', taunt: ['Pelanggan kelas atas hanya datang ke tokoku.', 'Kualitas mengalahkan kuantitas.'], lose: ['Menarik... kau layak diperhitungkan.', 'Kali ini kuakui.'], win: ['Tokomu masih jauh dari kelasku.', 'Sampai jumpa di puncak, kalau sempat.'] },
    { id: 'jago', name: 'Koh Jago', shop: 'Toko Obat Sentosa', style: 'Bos Promo Gila', icon: '😎', uniform: '#e65100', taunt: ['Diskon 70% seharian! Mampus kau!', 'Aku tak pernah kalah di minggu gajian.'], lose: ['Aduh, margin-ku bocor! Rematch!', 'Kau licin juga ya.'], win: ['Hehehe, mana tahan lawan promoku.', 'Ketemu lagi minggu depan, jangan lari.'] }
  ],
  days: 7, winMult: 0.12, winXp: 400, perWin: 0.04, siasat: [
    { id: 'promo', name: 'Promo Kilat', icon: '📢', cashLvl: 1.2e6, desc: 'Pengunjung +8% sepanjang minggu duel', traffic: 0.08 },
    { id: 'intip', name: 'Intip Strategi', icon: '🕵️', cashLvl: 0.4e6, desc: 'Lihat target omset rival' }
  ]
};
D.devNote54 = 'v5.4';
})();

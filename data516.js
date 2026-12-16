// v5.16 — kategori rak baru (zona dingin + rak variatif). Semua merek FIKTIF, harga perkiraan untuk game. Hiburan, bukan acuan medis.
(() => { const D = window.GAME_DATA; if (!D) return;
  const C = (id, name, emoji, color, box, lvl, extra) => { if (D.categories.some(c => c.id === id)) return; D.categories.push(Object.assign({ id, name, emoji, color, box, lvl, new516: true }, extra || {})); };
  const P = (id, cat, name, gen, unit, emoji, sell, shape, color) => { if (D.products.some(p => p.id === id)) return; D.looks[id] = [shape, color]; D.products.push({ id, cat, name, gen, unit, emoji, sell, buy: Math.round(sell * 0.66 / 100) * 100, new516: true }); };
  // ---------- ZONA DINGIN (kulkas/freezer) ----------
  C('susuyog', 'Susu & Yogurt Dingin', '🥛', '#0288d1', ['#e1f5fe', '#ffffff', '#b3e5fc', '#f8bbd0'], 1, { chiller: true });
  C('jusbuah', 'Jus & Smoothie Dingin', '🧃', '#ef6c00', ['#ffcc80', '#c5e1a5', '#f8bbd0', '#fff59d'], 2, { chiller: true });
  C('eskrim', 'Es Krim & Dessert Beku', '🍦', '#ec407a', ['#f8bbd0', '#fff9c4', '#d7ccc8', '#b2ebf2'], 3, { chiller: true, freezer: true });
  C('fermentasi', 'Minuman Fermentasi & Kombucha', '🫙', '#6d4c41', ['#ffe0b2', '#dcedc8', '#f8bbd0', '#d7ccc8'], 6, { chiller: true });
  C('dinginbeauty', 'Kecantikan Dingin', '🧊', '#5e35b1', ['#d1c4e9', '#e1f5fe', '#ffffff', '#f8bbd0'], 7, { chiller: true });
  // ---------- rak variatif ----------
  C('aksesori', 'Aksesori Rambut & Kuku', '💅', '#ad1457', ['#f8bbd0', '#ce93d8', '#ffffff', '#ffcc80'], 2, { fx: 'peg' });
  C('kopiteh', 'Kopi & Teh Kemasan', '☕', '#5d4037', ['#d7ccc8', '#ffcc80', '#a5d6a7', '#ffffff'], 4, { fx: 'bins' });
  C('mpasi', 'MPASI & Camilan Bayi', '🥣', '#f06292', ['#fce4ec', '#fff9c4', '#c8e6c9', '#ffffff'], 4, { fx: 'baby' });
  C('parfum', 'Parfum & Body Mist', '🌸', '#c2185b', ['#f8bbd0', '#e1bee7', '#fff9c4', '#ffffff'], 5, { fx: 'glass' });
  C('musim', 'Pojok Musiman Akhir Tahun', '🎄', '#2e7d32', ['#ef5350', '#66bb6a', '#ffd54f', '#ffffff'], 0, { fx: 'bins' });
  // Susu & yogurt
  P('d16_susustro', 'susuyog', 'SusuCeria Stroberi', 'Susu rasa stroberi', 'kotak 200 ml', '🍓', 7000, 'pack', '#f48fb1');
  P('d16_susucoklat', 'susuyog', 'SusuCeria Cokelat', 'Susu rasa cokelat', 'kotak 200 ml', '🍫', 7000, 'pack', '#8d6e63');
  P('d16_yogplain', 'susuyog', 'Yogo Kental Plain', 'Yogurt kental', 'cup 150 g', '🥛', 14000, 'jar', '#ffffff');
  P('d16_yogmangga', 'susuyog', 'Yogo Kental Mangga', 'Yogurt rasa mangga', 'cup 150 g', '🥭', 15000, 'jar', '#ffb74d');
  P('d16_susuoat', 'susuyog', 'OatLembut Susu Oat', 'Minuman oat', 'botol 250 ml', '🌾', 18000, 'pet', '#ffe0b2');
  P('d16_keju', 'susuyog', 'KejuMini Stik Keju', 'Camilan keju', 'pak isi 4', '🧀', 16000, 'pack', '#ffd54f');
  // Jus & smoothie
  P('d16_jusjeruk', 'jusbuah', 'SegarPeras Jus Jeruk', 'Jus jeruk', 'botol 250 ml', '🍊', 12000, 'pet', '#ffa726');
  P('d16_jusjambu', 'jusbuah', 'SegarPeras Jus Jambu', 'Jus jambu merah', 'botol 250 ml', '🍈', 12000, 'pet', '#ef5350');
  P('d16_smoothieberi', 'jusbuah', 'SmuziKu Beri Campur', 'Smoothie buah', 'botol 300 ml', '🫐', 22000, 'pet', '#7e57c2');
  P('d16_smoothiehijau', 'jusbuah', 'SmuziKu Hijau Apel', 'Smoothie sayur & apel', 'botol 300 ml', '🥬', 22000, 'pet', '#9ccc65');
  P('d16_kelapa', 'jusbuah', 'Air Kelapa Murni Pantai', 'Air kelapa', 'kotak 330 ml', '🥥', 14000, 'pack', '#f1f8e9');
  P('d16_teholong', 'jusbuah', 'Teh Dingin Lemon Madu', 'Teh lemon', 'botol 350 ml', '🍋', 8000, 'pet', '#fff176');
  // Es krim
  P('d16_esvanila', 'eskrim', 'Es Krim Kutub Vanila', 'Es krim cup', 'cup 100 ml', '🍨', 9000, 'jar', '#fff9c4');
  P('d16_escoklat', 'eskrim', 'Es Krim Kutub Cokelat', 'Es krim cup', 'cup 100 ml', '🍫', 9000, 'jar', '#6d4c41');
  P('d16_esmatcha', 'eskrim', 'Es Krim Kutub Matcha', 'Es krim cup', 'cup 100 ml', '🍵', 11000, 'jar', '#9ccc65');
  P('d16_eslilin', 'eskrim', 'Es Lilin Buah Tropis', 'Es buah', 'pak isi 5', '🍧', 15000, 'pack', '#ff8a65');
  P('d16_yogbeku', 'eskrim', 'Yogo Beku Stroberi', 'Yogurt beku', 'cup 90 ml', '🍓', 13000, 'jar', '#f06292');
  P('d16_mochi', 'eskrim', 'Mochi Es Kacang Merah', 'Mochi es krim', 'pak isi 3', '🍡', 18000, 'box', '#f8bbd0');
  // Fermentasi
  P('d16_kombujahe', 'fermentasi', 'Kombu-Cha Jahe Lemon', 'Minuman kombucha', 'botol 330 ml', '🫚', 25000, 'bottle', '#ffcc80');
  P('d16_kombuberi', 'fermentasi', 'Kombu-Cha Beri', 'Minuman kombucha', 'botol 330 ml', '🫐', 25000, 'bottle', '#ad1457');
  P('d16_kefir', 'fermentasi', 'KefirKu Plain', 'Minuman kefir', 'botol 250 ml', '🥛', 23000, 'pet', '#fafafa');
  P('d16_yakult', 'fermentasi', 'FermenMini Leci', 'Minuman susu fermentasi', 'pak isi 5', '🍬', 11000, 'pack', '#fff59d');
  P('d16_tape', 'fermentasi', 'Tape Ketan Hijau Dingin', 'Camilan fermentasi', 'cup 150 g', '🍃', 9000, 'jar', '#81c784');
  // Kecantikan dingin (tanpa klaim medis)
  P('d16_sheetdingin', 'dinginbeauty', 'CoolSheet Masker Mentimun', 'Masker lembar dingin', 'lembar', '🥒', 18000, 'sachet', '#a5d6a7');
  P('d16_eyepad', 'dinginbeauty', 'CoolEye Pad Gel', 'Bantalan mata gel', 'pasang 5', '👁️', 35000, 'box', '#b39ddb');
  P('d16_tonerdingin', 'dinginbeauty', 'Embun Toner Mawar', 'Toner wajah', 'botol 100 ml', '🌹', 42000, 'bottle', '#f8bbd0');
  P('d16_mistdingin', 'dinginbeauty', 'Embun Face Mist Teh Hijau', 'Semprotan wajah', 'botol 60 ml', '🍵', 39000, 'bottle', '#c5e1a5');
  P('d16_lipbalm', 'dinginbeauty', 'CoolLip Balm Mint', 'Pelembap bibir', 'stik 4 g', '💋', 19000, 'tube', '#80deea');
  // Aksesori rambut & kuku (pegboard)
  P('d16_jepit', 'aksesori', 'Jepit Rambut Pastel', 'Jepit rambut', 'kartu isi 6', '🎀', 12000, 'pack', '#f8bbd0');
  P('d16_ikat', 'aksesori', 'Ikat Rambut Spiral', 'Ikat rambut', 'pak isi 5', '➰', 10000, 'pack', '#ce93d8');
  P('d16_sisir', 'aksesori', 'Sisir Bambu Lembut', 'Sisir', 'pcs', '🪮', 22000, 'brush', '#d7a86e');
  P('d16_guntingkuku', 'aksesori', 'Gunting Kuku Tajam', 'Gunting kuku', 'pcs', '✂️', 18000, 'pack', '#90a4ae');
  P('d16_kutek', 'aksesori', 'Kutek Peel-Off Ceria', 'Cat kuku', 'botol 8 ml', '💅', 25000, 'bottle', '#ec407a');
  P('d16_kikir', 'aksesori', 'Kikir Kuku Kaca', 'Kikir kuku', 'pcs', '💎', 20000, 'pack', '#80deea');
  // Kopi & teh kemasan (dump bin)
  P('d16_kopisusu', 'kopiteh', 'Kopi Pagi Susu Gula Aren', 'Kopi instan', 'pak isi 5', '☕', 15000, 'pack', '#a1887f');
  P('d16_kopihitam', 'kopiteh', 'Kopi Pagi Hitam Robusta', 'Kopi bubuk', 'pouch 200 g', '🫘', 28000, 'pack', '#4e342e');
  P('d16_tehmelati', 'kopiteh', 'Teh Celup Melati Wangi', 'Teh celup', 'kotak isi 25', '🍵', 9000, 'box', '#c5e1a5');
  P('d16_tehtarik', 'kopiteh', 'Teh Tarik Instan', 'Teh susu instan', 'pak isi 5', '🧋', 17000, 'pack', '#ffcc80');
  P('d16_cokelatpanas', 'kopiteh', 'Cokelat Panas Kakao', 'Minuman cokelat', 'pak isi 5', '🍫', 19000, 'pack', '#795548');
  P('d16_wedang', 'kopiteh', 'Wedang Rempah Hangat', 'Minuman rempah', 'pak isi 5', '🫚', 16000, 'pack', '#ff8a65');
  // MPASI & camilan bayi
  P('d16_buburbayi', 'mpasi', 'Bubur Bayi Beras Merah', 'Bubur bayi', 'kotak 120 g', '🥣', 24000, 'box', '#ffcc80');
  P('d16_puffs', 'mpasi', 'Puffs Bayi Pisang', 'Camilan bayi', 'tabung 40 g', '🍌', 26000, 'jar', '#fff176');
  P('d16_biskuitbayi', 'mpasi', 'Biskuit Bayi Susu', 'Biskuit bayi', 'kotak isi 12', '🍪', 22000, 'box', '#ffe0b2');
  P('d16_pureebuah', 'mpasi', 'Puree Buah Apel Pir', 'Puree buah', 'pouch 100 g', '🍐', 15000, 'pack', '#c5e1a5');
  P('d16_botolsusu', 'mpasi', 'Botol Susu Anti Tumpah', 'Botol minum bayi', 'pcs', '🍼', 55000, 'bottle', '#81d4fa');
  // Parfum & body mist (etalase kaca)
  P('d16_mistvanila', 'parfum', 'Body Mist Vanila Manis', 'Body mist', 'botol 100 ml', '🍦', 45000, 'bottle', '#ffe0b2');
  P('d16_mistsakura', 'parfum', 'Body Mist Sakura', 'Body mist', 'botol 100 ml', '🌸', 45000, 'bottle', '#f8bbd0');
  P('d16_edtsegar', 'parfum', 'EDT Laut Segar', 'Eau de toilette', 'botol 50 ml', '🌊', 89000, 'bottle', '#4fc3f7');
  P('d16_edtkayu', 'parfum', 'EDT Kayu Hangat', 'Eau de toilette', 'botol 50 ml', '🪵', 95000, 'bottle', '#8d6e63');
  P('d16_rollon', 'parfum', 'Parfum Roll-On Melati', 'Parfum roll-on', 'botol 10 ml', '🤍', 35000, 'tube', '#fffde7');
  P('d16_deomist', 'parfum', 'Deo Mist Citrus', 'Deodoran semprot', 'botol 60 ml', '🍋', 32000, 'bottle', '#fff176');
  // Pojok musiman akhir tahun (dump bin)
  P('d16_hampers', 'musim', 'Hampers Sehat Akhir Tahun', 'Paket hadiah', 'set', '🎁', 150000, 'box', '#c62828');
  P('d16_kuekering', 'musim', 'Kue Kering Nastar Mini', 'Kue kering', 'toples 250 g', '🍪', 55000, 'jar', '#ffca28');
  P('d16_permen', 'musim', 'Permen Tongkat Mint', 'Permen', 'pak isi 6', '🍬', 15000, 'pack', '#ef5350');
  P('d16_kartu', 'musim', 'Kartu Ucapan & Pita', 'Kartu ucapan', 'set', '💌', 12000, 'pack', '#66bb6a');
  P('d16_lilin', 'musim', 'Lilin Aroma Kayu Manis', 'Lilin aroma', 'jar 120 g', '🕯️', 49000, 'jar', '#a1887f');
  D.new516 = { cats: D.categories.filter(c => c.new516).length, prods: D.products.filter(p => p.new516).length };
})();

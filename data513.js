// v5.13 — rak & produk baru (semua merek FIKTIF, harga perkiraan untuk game). Hiburan/edukasi, bukan acuan medis.
(() => { const D = window.GAME_DATA; if (!D) return;
  const C = (id, name, emoji, color, box, lvl, extra) => { if (D.categories.some(c => c.id === id)) return; D.categories.push(Object.assign({ id, name, emoji, color, box, lvl, new513: true }, extra || {})); };
  // margin beli ≈ 66% harga jual (sejalan dengan produk v5.10)
  const P = (id, cat, name, gen, unit, emoji, sell, shape, color) => { if (D.products.some(p => p.id === id)) return; D.looks[id] = [shape, color]; D.products.push({ id, cat, name, gen, unit, emoji, sell, buy: Math.round(sell * 0.66 / 100) * 100, new513: true }); };
  // ---------- 7 kategori rak baru ----------
  C('p3k', 'Kotak P3K', '🩹', '#d32f2f', ['#ef9a9a', '#ffffff', '#ffcdd2', '#80cbc4'], 0);
  C('camilan', 'Camilan & Minuman Sehat', '🥜', '#e65100', ['#ffcc80', '#a5d6a7', '#fff59d', '#ffab91'], 0);
  C('liburan', 'Pojok Kado & Liburan', '🎁', '#c62828', ['#ef5350', '#66bb6a', '#ffd54f', '#ffffff'], 2);
  C('masker', 'Masker & Pelindung', '😷', '#0277bd', ['#4fc3f7', '#ffffff', '#b3e5fc', '#f48fb1'], 3);
  C('rambut', 'Perawatan Rambut', '💇', '#6a1b9a', ['#ce93d8', '#ffffff', '#b39ddb', '#80deea'], 4);
  C('travel', 'Travel Kit & Mudik', '🧳', '#00838f', ['#4dd0e1', '#fff59d', '#90a4ae', '#ffffff'], 5);
  C('tidur', 'Tidur Nyenyak & Relaksasi', '😴', '#283593', ['#9fa8da', '#ce93d8', '#ffffff', '#80deea'], 6);
  // P3K
  P('p13_plesterdino', 'p3k', 'PlesterKu Motif Dino', 'Plester luka anak', 'kotak isi 10', '🦖', 15000, 'box', '#81c784');
  P('p13_plesterair', 'p3k', 'PlesterKu Anti Air', 'Plester tahan air', 'kotak isi 20', '🩹', 18000, 'box', '#4fc3f7');
  P('p13_kasa', 'p3k', 'Kasa Steril Lembut', 'Kasa steril', 'kotak isi 10', '🩹', 12000, 'box', '#eceff1');
  P('p13_perban', 'p3k', 'Perban Elastis Melar', 'Perban elastis', 'gulung 7,5 cm', '🩹', 16000, 'pack', '#ffcc80');
  P('p13_semprotluka', 'p3k', 'SemprotLuka Antiseptik', 'Antiseptik semprot', 'botol 50 ml', '🧴', 28000, 'bottle', '#e53935');
  P('p13_kompres', 'p3k', 'Kompres Instan Dingin', 'Kompres dingin sekali pakai', 'pak', '🧊', 22000, 'pack', '#90caf9');
  P('p13_kotakp3k', 'p3k', 'Kotak P3K Mini Keluarga', 'Set P3K', 'set', '🧰', 75000, 'box', '#d32f2f');
  // Camilan & minuman sehat (varian rasa)
  P('p13_granolacoklat', 'camilan', 'Granola Bar Cokelat Kacang', 'Camilan granola', 'pcs', '🍫', 9000, 'pack', '#8d6e63');
  P('p13_granolaberi', 'camilan', 'Granola Bar Beri Merah', 'Camilan granola', 'pcs', '🍓', 9000, 'pack', '#e57373');
  P('p13_almond', 'camilan', 'Almond Panggang Gurih', 'Kacang almond', 'pouch 100 g', '🥜', 32000, 'pack', '#d7a86e');
  P('p13_keripikapel', 'camilan', 'Keripik Apel Renyah', 'Keripik buah', 'pouch 60 g', '🍎', 15000, 'pack', '#ef5350');
  P('p13_lemonmint', 'camilan', 'Infused Water Lemon Mint', 'Minuman lemon', 'botol 350 ml', '🍋', 9000, 'pet', '#fff176');
  P('p13_isoleci', 'camilan', 'IsoSegar Rasa Leci', 'Minuman isotonik', 'botol 500 ml', '🥤', 8000, 'pet', '#f8bbd0');
  P('p13_isojeruk', 'camilan', 'IsoSegar Rasa Jeruk', 'Minuman isotonik', 'botol 500 ml', '🍊', 8000, 'pet', '#ffb74d');
  P('p13_proteincoklat', 'camilan', 'Susu Protein Cokelat', 'Minuman protein', 'kotak 250 ml', '🥛', 15000, 'box', '#6d4c41');
  // Kado & liburan
  P('p13_parsel', 'liburan', 'Parsel Sehat Akhir Tahun', 'Parsel vitamin & camilan', 'parsel', '🎁', 150000, 'box', '#c62828');
  P('p13_kaoskaki', 'liburan', 'Kaos Kaki Hangat Motif Rusa', 'Kaos kaki', 'pasang', '🧦', 25000, 'pack', '#ef5350');
  P('p13_permenjahe', 'liburan', 'Permen Jahe Hangat', 'Permen jahe', 'pak', '🍬', 8000, 'pack', '#ffb300');
  P('p13_vitliburan', 'liburan', 'VitaCe Edisi Liburan', 'Vitamin C', 'tube 10 tablet', '🍊', 38000, 'tube', '#ff7043');
  P('p13_lilin', 'liburan', 'Lilin Aroma Kayu Manis', 'Lilin aromaterapi', 'pcs', '🕯️', 45000, 'jar', '#a1887f');
  P('p13_kartu', 'liburan', 'Kartu Ucapan Lekas Sehat', 'Kartu ucapan', 'pcs', '💌', 7000, 'pack', '#f8bbd0');
  // Masker & pelindung
  P('p13_masker3ply', 'masker', 'Masker 3 Ply Biru Langit', 'Masker medis', 'kotak isi 50', '😷', 35000, 'box', '#4fc3f7');
  P('p13_maskeranak', 'masker', 'Masker Anak Motif Kucing', 'Masker anak', 'pak isi 10', '🐱', 18000, 'pack', '#f48fb1');
  P('p13_maskerkf', 'masker', 'Masker Pelindung Ekstra', 'Masker respirator', 'pak isi 5', '😷', 30000, 'pack', '#eceff1');
  P('p13_faceshield', 'masker', 'Face Shield Jernih', 'Pelindung wajah', 'pcs', '🛡️', 15000, 'device', '#b3e5fc');
  P('p13_nitril', 'masker', 'Sarung Tangan Nitril Ungu', 'Sarung tangan sekali pakai', 'kotak isi 20', '🧤', 28000, 'box', '#7e57c2');
  P('p13_sprayrose', 'masker', 'Hand Spray Wangi Mawar', 'Hand sanitizer semprot', 'botol 60 ml', '🌹', 16000, 'bottle', '#f48fb1');
  // Perawatan rambut
  P('p13_samponmint', 'rambut', 'Sampo Bebas Ketombe Mint', 'Sampo antiketombe', 'botol 170 ml', '🧴', 32000, 'bottle', '#26c6da');
  P('p13_samponkemiri', 'rambut', 'Sampo Kemiri Lebat', 'Sampo kemiri', 'botol 170 ml', '🌰', 30000, 'bottle', '#8d6e63');
  P('p13_kondisioner', 'rambut', 'Kondisioner Alpukat Halus', 'Kondisioner rambut', 'tube 150 ml', '🥑', 28000, 'tube', '#9ccc65');
  P('p13_serumrambut', 'rambut', 'Serum Rambut Kilau', 'Serum rambut', 'botol 50 ml', '✨', 35000, 'bottle', '#ffca28');
  P('p13_samponkutu', 'rambut', 'Sampo Anti Kutu Anak', 'Sampo pembasmi kutu rambut', 'botol 60 ml', '🧴', 22000, 'bottle', '#ef9a9a');
  // Travel & mudik
  P('p13_antimabuk', 'travel', 'AntiMabuk Perjalanan', 'Obat antimabuk', 'strip isi 4', '💊', 7000, 'blister', '#4db6ac');
  P('p13_bantalleher', 'travel', 'Bantal Leher Santai', 'Bantal leher', 'pcs', '🧳', 45000, 'pack', '#90a4ae');
  P('p13_minyakroll', 'travel', 'Minyak Angin Roll-On Mudik', 'Minyak angin', 'botol 10 ml', '🌿', 14000, 'bottle', '#66bb6a');
  P('p13_tisulemon', 'travel', 'Tisu Basah Travel Lemon', 'Tisu basah', 'pak isi 20', '🍋', 9000, 'pack', '#fff59d');
  P('p13_kantongmabuk', 'travel', 'Kantong Mabuk Darurat', 'Kantong muntah', 'pak isi 5', '🛍️', 6000, 'pack', '#e0e0e0');
  P('p13_travelkit', 'travel', 'Travel Kit Sikat & Pasta Mini', 'Set perlengkapan mandi', 'set', '🪥', 25000, 'box', '#29b6f6');
  // Tidur & relaksasi
  P('p13_penutupmata', 'tidur', 'Penutup Mata Awan', 'Penutup mata tidur', 'pcs', '😴', 25000, 'pack', '#9fa8da');
  P('p13_lavender', 'tidur', 'Roll-On Aromaterapi Lavender', 'Minyak aromaterapi', 'botol 10 ml', '💜', 29000, 'bottle', '#b39ddb');
  P('p13_chamomile', 'tidur', 'Teh Chamomile Kalem', 'Teh herbal', 'kotak isi 10', '🍵', 32000, 'box', '#fff59d');
  P('p13_earplug', 'tidur', 'Penyumbat Telinga Busa', 'Earplug', 'pasang 3', '👂', 15000, 'pack', '#ffab91');
  P('p13_bantalhangat', 'tidur', 'Bantal Hangat Pegal', 'Bantal penghangat', 'pcs', '♨️', 55000, 'pack', '#ff8a65');
  // ---------- varian baru di rak lama ----------
  P('p13_gummyjeruk', 'vitamin', 'VitaGummy Jeruk', 'Vitamin C gummy anak', 'botol isi 30', '🍊', 45000, 'jar', '#ffa726');
  P('p13_gummyanggur', 'vitamin', 'VitaGummy Anggur', 'Vitamin C gummy anak', 'botol isi 30', '🍇', 45000, 'jar', '#8e24aa');
  P('p13_gummystroberi', 'vitamin', 'VitaGummy Stroberi', 'Vitamin C gummy anak', 'botol isi 30', '🍓', 45000, 'jar', '#ec407a');
  P('p13_fizzlemon', 'vitamin', 'VitaFizz Effervescent Lemon', 'Vitamin C effervescent', 'tube 10 tablet', '🍋', 32000, 'tube', '#fdd835');
  P('p13_sheetsemangka', 'skincare', 'Sheet Mask Semangka Glow', 'Masker wajah', 'lembar', '🍉', 15000, 'sachet', '#ef5350');
  P('p13_sheetteh', 'skincare', 'Sheet Mask Teh Hijau Kalem', 'Masker wajah', 'lembar', '🍵', 15000, 'sachet', '#81c784');
  P('p13_serumglow', 'skincare', 'Serum Glow Niasinamida', 'Serum wajah', 'botol 20 ml', '✨', 65000, 'bottle', '#ffe082');
  P('p13_teether', 'bayi', 'Teether Pisang Lucu', 'Gigitan bayi', 'pcs', '🍌', 35000, 'device', '#fff176');
  P('p13_bedakbayi', 'bayi', 'Bedak Bayi Wangi Susu', 'Bedak bayi', 'botol 100 g', '🍼', 18000, 'bottle', '#ffffff');
  P('p13_jahemerah', 'herbal', 'Jahe Merah Instan', 'Minuman jahe', 'kotak isi 5', '🌿', 20000, 'box', '#d84315');
  P('p13_liptintpeach', 'kosmetik', 'Lip Tint Peach Ceria', 'Pewarna bibir', 'tube 4 g', '💋', 35000, 'tube', '#ffab91');
  P('p13_liptintberry', 'kosmetik', 'Lip Tint Berry Gemas', 'Pewarna bibir', 'tube 4 g', '💋', 35000, 'tube', '#ad1457');
  P('p13_pastamelon', 'gigi', 'Pasta Gigi Anak Rasa Melon', 'Pasta gigi anak', 'tube 50 g', '🍈', 14000, 'tube', '#aed581');
  // pemain BARU: rak ke-9 & ke-10 tidak lagi dobel "Obat Bebas"/"Vitamin" → P3K & Camilan (save lama tidak diubah di sini)
  if (Array.isArray(D.shelfOrder) && D.shelfOrder[8] === 'obat' && D.shelfOrder[9] === 'vitamin') { D.shelfOrder[8] = 'p3k'; D.shelfOrder[9] = 'camilan'; }
  D.new513 = { cats: D.categories.filter(c => c.new513).length, prods: D.products.filter(p => p.new513).length };
})();

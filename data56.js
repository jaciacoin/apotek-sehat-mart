// Data v5.5: 💎 SANGAT EKSKLUSIF (1 💎 ≈ Rp100.000), manajer & otomatisasi cabang, admin pesanan online, slot kasir, aset mewah gaya katalog.
// Game ini hiburan/edukasi, bukan acuan medis. Semua merek & nama FIKTIF/generik. Tidak ada uang/kripto sungguhan.
(() => {
const D = window.GAME_DATA;
// ---------- EKONOMI PERMATA v5.5 ----------
// Bayar langsung pakai 💎 : 1 💎 = Rp100.000 nilai barang (v5.4: Rp37.500)  → harga 💎 untuk barang kas turun ±2,7×
// Tukar 💎 → kas          : 1 💎 = Rp40.000  → bayar langsung tetap 2,5× lebih untung
// Harga kas item progres ×1,20 (v5.4: ×1,15). Bonus tiap 💎: +20 XP. Restock instan pakai 💎: +30% stok.
D.diamond = Object.assign(D.diamond || {}, { exchangeValue: 40000, directValue: 100000, bonusXpPerDia: 20, stockBonus: 0.3, primeDiscount: 0.1 });
D.cashSurcharge = 1.2;
// 💎 gratis tetap MATI: tidak ada 💎 dari naik level, misi, login, hari sempurna, prestasi, maupun modal awal.
// Satu-satunya sumber: juara bulanan (#1 = 50 💎) & hadiah antar pemain. (DEV: hibah 1 jt 💎 untuk akun dev terverifikasi — logika lama tetap.)
D.freeDiaDailyCap = 0;
D.startDiamonds = 0;
D.loginRewards = D.loginRewards.map(r => r.diamonds ? { cash: (r.cash || 0) + r.diamonds * 150000 } : r);
D.achievements.forEach(a => { if (a.dia) { a.cash55 = a.dia * 250000; a.dia = 0; } });
// Item KHUSUS 💎: harga dalam 💎 turun ±40% karena tiap 💎 kini jauh lebih bernilai (tetap mahal dalam nilai rupiah).
const cut = v => Math.max(5, Math.round(v * 0.6 / 5) * 5);
const scale = (arr, keys = ['dia']) => (arr || []).forEach(x => keys.forEach(k => { if (typeof x[k] === 'number' && x[k] > 0) x[k] = cut(x[k]); }));
scale(D.premium); scale(D.compSkins); scale(D.interior); scale(D.premiumSpg); scale(D.frames); scale(D.logos); scale(D.themes); scale(D.biz);
(D.companions || []).forEach(c => { if (c.dia) c.dia = cut(c.dia); (c.up || []).forEach(u => { if (u.dia) u.dia = cut(u.dia); }); });
if (D.vip) D.vip.plans.forEach(p => { p.dia = cut(p.dia); });
if (D.premiumShelf) D.premiumShelf.dia = cut(D.premiumShelf.dia);
(D.premium || []).forEach(p => { if (p.id === 'premshelf') p.dia = D.premiumShelf.dia; });
(D.locations || []).forEach(l => { if (l.dia) l.dia = cut(l.dia); });
// juara bulanan tetap: #1 50 💎, #2 30 💎, #3 20 💎
// ---------- MANAJER (mahal) — syarat toko jalan otomatis: MANAJER + minimal 1 STAF ----------
D.managers = [
  { id: 'junior', name: 'Apoteker Manajer Junior', skill: 0.85, salary: 400000, hire: 30000000, desc: 'Cukup andal. Gaji Rp400rb/hari.' },
  { id: 'senior', name: 'Apoteker Manajer Senior', skill: 1.0, salary: 750000, hire: 75000000, desc: 'Berpengalaman. Gaji Rp750rb/hari.' },
  { id: 'elite', name: 'Apoteker Manajer Elite', skill: 1.25, salary: 0, dia: 300, desc: 'EKSKLUSIF 💎: tanpa gaji, performa +25%.' }
];
D.auto55 = { staffHire: 5000000, staffWage: 180000, staffMax: 5, staffBoost: 0.06, tickSec: 2 };
// ---------- ADMIN PESANAN ONLINE (tanpa admin = proses manual satu per satu) ----------
D.mpAdmin = [
  { id: 'std', name: 'Admin Online', icon: '👩‍💻', hire: 40000000, salary: 500000, every: 6, desc: 'Memproses & mengirim semua pesanan TokoHijau / TikTak Shop / Shoppa otomatis tiap ±6 detik. Gaji Rp500rb/hari.' },
  { id: 'pro', name: 'Admin Online Pro', icon: '🧑‍💻', dia: 150, salary: 0, every: 3, boost: 1.2, desc: 'EKSKLUSIF 💎: 2× lebih cepat, tanpa gaji, pesanan online cabang yang ditinggal +20%.' }
];
// ---------- KASIR TAMBAHAN: Kasir 2 = Rp50 jt + 100 💎, berikutnya naik ----------
D.kasir.price = [{ cash: 50000000, dia: 100 }, { cash: 150000000, dia: 250 }, { cash: 400000000, dia: 500 }];
D.kasir.locScale = { pusat: 1, bdg: 1, sby: 1, rs: 1, mall: 1, bali: 1, jkt: 1 };
// ---------- ASET MEWAH: foto gaya katalog (tanpa orang), nama generik ----------
const LX = { watch2: ['Jam Selam Otomatis 300 m', 'Jam selam baja, bezel keramik.'], tourbillon: ['Jam Tangan Tourbillon', 'Mesin tourbillon terlihat dari dial.'],
  sportbike: ['Hypersport H-Series Supercharged', 'Motor hypersport bermesin supercharged, rangka trellis.', '#37474f'], cruiser: ['Cruiser V-Twin Heritage', 'Moge cruiser V-Twin, krom & velg cakram.', '#4e4a44'],
  classic: ["Konvertibel Klasik '59", 'Konvertibel klasik bersirip, restorasi penuh.', '#f48fb1'], sedan: ['Sedan Eksekutif Flagship', 'Sedan flagship kabin kulit & pijat.', '#212121'],
  suv: ['SUV Mewah Long Wheelbase', 'SUV mewah sasis panjang, kursi eksekutif.', '#212121'], supercar: ['Supercar V12 Coupé', 'Supercar mesin tengah V12, pintu gunting.', '#ff8f00'],
  villa: ['Villa Tebing Tropis', 'Villa dengan kolam infinity menghadap laut.'], yacht: ['Superyacht 70 m', 'Kapal pesiar empat dek untuk jamuan bisnis.'], jet: ['Jet Pribadi 8 Kursi', 'Jet bisnis ringan untuk keliling cabang.'] };
(D.luxury || []).forEach(x => { const v = LX[x.id]; if (!v) return; x.name = v[0]; x.desc = v[1]; if (v[2]) x.color = v[2]; x.ed = 100; });
})();

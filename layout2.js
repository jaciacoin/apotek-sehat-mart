// Apotek Sehat Mart v5.16 (r3: wall unit / island gondola / end gondola dengan spesifikasi sendiri, run sejajar, semua dekor 3D) — TATA LETAK BARU "apotek supermarket": toko lebih luas, wall unit, gondola tengah + end gondola,
// zona PWP dekat kasir, pintu otomatis dimundurkan (pagar/kaca depan dihapus), meja apoteker & konsultasi rapi, rute pelanggan per lorong.
// Memakai jembatan window.__L2B dari game.js. Matikan: localStorage asm_l2_off = 1 (kembali ke tata letak lama).
(() => {
  'use strict';
  const B = window.__L2B; if (!B || window.L2) return;
  let off = false; try { off = localStorage.getItem('asm_l2_off') === '1'; } catch (e) {}
  const PR = () => window.Props3D;
  // v5.16 r2: rak maksimal 20 (14 lama + 6 baru di belakang). Diterapkan juga saat tata letak lama dipakai (asm_l2_off) supaya simpanan tidak terpotong.
  const MAXS0 = 20, NEW_ORDER = ['susuyog', 'aksesori', 'parfum', 'kopiteh', 'jusbuah', 'eskrim'];
  function padAll() { try { const D = B.D, S = B.S; const fix = o => { if (o && Array.isArray(o.shelfCats)) while (o.shelfCats.length < D.maxShelves) o.shelfCats.push(D.shelfOrder[o.shelfCats.length] || 'obat'); }; fix(S); Object.values((S && S.hq && S.hq.stores) || {}).forEach(fix); } catch (e) {} }
  try { const D = B.D; if (D && D.maxShelves < MAXS0) { D.maxShelves = MAXS0; while (D.shelfOrder.length < MAXS0) D.shelfOrder.push(NEW_ORDER[D.shelfOrder.length - 14] || 'obat'); } } catch (e) {}
  padAll();
  if (off) { const old = B.shelfRect; B.set.shelfRect(i => i >= 14 ? { x: -9999, y0: -9999, y1: -9999, w: 1, h: 1, row: 0 } : old(i)); return; }
  const W = 1280, FLOOR_B = 656, WALL_B = 190, SKEW = 0.4, PPM = 56;
  // ---------------- GEOMETRI (koordinat dunia, y = garis dasar depan) ----------------
  // v5.16 r3: spesifikasi fixture tegas. Satu "run" = ujung + bay + ujung, panjang SAMA untuk wall unit & tiap baris island
  //   wall unit: tinggi 2,05 m + header dalam, satu sisi, 6 rak · island gondola: 1,4 m, dua sisi, 4 rak, strip header kecil · end gondola: tegak lurus, header promo
  const COL = 120, GX = i => 20 + i * COL;          // kolom zona dingin / kasir (tetap)
  const RX0 = 168, RX1 = 698, RUN = RX1 - RX0;      // awal & akhir semua run (wall + island) — sejajar
  const WEND = 12, WB = (RUN - 2 * WEND) / 6;       // ujung wall run + 6 bay wall unit
  const EC_W = 34, IB = (RUN - 2 * EC_W) / 8;       // end gondola + 8 bay island per baris
  const WX = i => RX0 + WEND + i * WB, IX = j => RX0 + EC_W + j * IB;
  const ROW_Y = [WALL_B, 330, 450, 570];           // 0 = wall unit, 1..3 = baris island (belakang → depan)
  const AIS = [226, 366, 486, 600];                 // lorong di depan tiap baris (lebar sama)
  const MOD_W = 2 * IB;
  const DEP = { island: 0.6 * PPM, gondola: 0.6 * PPM, wallunit: 0.5 * PPM, endcap: 0.6 * PPM, multideck: 0.85 * PPM, freezer: 0.8 * PPM, wallchill: 0.6 * PPM };
  const HGT = { island: 1.5 * PPM, gondola: 1.5 * PPM, wallunit: 2.47 * PPM, endcap: 1.8 * PPM, multideck: 1.85 * PPM, freezer: 0.88 * PPM, wallchill: 2.0 * PPM };
  // slot rak: 0..13 = urutan lama (simpanan lama tetap cocok), 14..19 = slot baru. Slot island = 2 bay.
  const SLOTS = [];
  for (let i = 0; i < 4; i++) SLOTS.push({ kind: 'island', row: 2, x: IX(2 * i), w: 2 * IB });
  for (let i = 0; i < 4; i++) SLOTS.push({ kind: 'island', row: 1, x: IX(2 * i), w: 2 * IB });
  for (let i = 0; i < 6; i++) SLOTS.push({ kind: 'wallunit', row: 0, x: WX(i), w: WB });
  SLOTS.push({ kind: 'wallchill', row: 0, x: GX(6), w: COL });                          // 14: kulkas pintu kaca (zona dingin)
  for (let i = 0; i < 3; i++) SLOTS.push({ kind: 'island', row: 3, x: IX(2 * (i + 1)), w: 2 * IB }); // 15..17: baris depan
  SLOTS.push({ kind: 'multideck', row: 1, x: GX(6), w: COL });                          // 18: chiller terbuka
  SLOTS.push({ kind: 'freezer', row: 2, x: GX(6), w: COL });                            // 19: freezer es krim
  const MAXS = SLOTS.length;
  const SHOWCASE = { row: 3, x: IX(0), w: 2 * IB };  // 2 bay pajangan (bukan slot simpanan): produk unggulan
  const ENDCAPS = [
    { id: 'e2', row: 1, x: RX0, tag: 'PILIHAN', col: '#00897b' }, { id: 'e1', row: 1, x: RX1 - EC_W, tag: 'BARU', col: '#8e24aa' },
    { id: 'e4', row: 2, x: RX0, tag: 'SEGAR', col: '#43a047' }, { id: 'e0', row: 2, x: RX1 - EC_W, tag: 'PROMO', col: '#e53935' },
    { id: 'e5', row: 3, x: RX0, tag: 'HEMAT', col: '#1e88e5' }, { id: 'e3', row: 3, x: RX1 - EC_W, tag: 'MUSIM', col: '#f57c00' }];
  const VL = 142, VM = 719, VR = 892;               // koridor kiri, tengah (sebelum zona dingin), kanan
  const DOORX = 0, DOOR_W = 150, DOOR_B = 632, DOORC = 75;
  const PH = { cab: { x: 985, n: 3, w: 95 }, k: { x: 908, w: 120 }, a: { x: 1042, w: 230 }, base: 300, staffY: 252 };
  const KAS = { base: 540, bigX: 1062, bigW: 200, laneW: 80, laneX: k => 1182 - (k - 1) * 88, staffY: 486 };
  const PWP = { rackX: GX(6) + 4, rackB: 570, imX: GX(6) + 86, chX: 1218, chB: 476 };
  const Q1 = { x: 1120, y: 600, dx: 44 };          // antrean kasir tunggal (ke kiri)
  const EXIT_Y = 600, Q_Y = 600, PH_Y = AIS[1];
  const TH = { x: 946, y: 84 };                     // termometer
  // zona dekor (di luar lorong): kiri (dinding & lantai kiri), kanan (antara farmasi & kasir), pojok kanan depan
  const ZL = [[10, 300], [0, 478]], Z2 = { x0: 1048, x1: 1226, y: 476 }, Z3 = { x0: 1140, x1: 1278, y: 656 };
  // ---------------- terapkan ke variabel lama (objek konstanta dimutasi, fungsi diganti) ----------------
  function shelfRect2(i) { const s = SLOTS[i] || SLOTS[SLOTS.length - 1], d = DEP[s.kind], h = HGT[s.kind], y1 = ROW_Y[s.row]; return { x: s.x, y0: y1 - d, y1, w: s.w, h, row: s.row, kind: s.kind }; }
  function apply() {
    const A = B.AISLE; A.length = 0; AIS.forEach(v => A.push(v));
    Object.assign(B.DOOR, { x: DOORC, y: 700 });
    Object.assign(B.COUNTER, { x: PH.k.x, y0: PH.base - 0.7 * PPM, y1: PH.base, w: PH.a.x + PH.a.w - PH.k.x, h: 1.05 * PPM });
    Object.assign(B.KASIR, { x: KAS.bigX, y0: KAS.base - 0.75 * PPM, y1: KAS.base, w: KAS.bigW, h: 0.95 * PPM });
    Object.assign(B.DESK59.k, { x: PH.k.x, w: PH.k.w, cx: PH.k.x + PH.k.w / 2 }); Object.assign(B.DESK59.a, { x: PH.a.x, w: PH.a.w, cx: PH.a.x + PH.a.w / 2 + 10 });
    Object.assign(B.PET, { x: PH.a.x + 46, y: PH.base - 1.05 * PPM + 4 });
    const F = B.FLOOR_ITEMS; Object.assign(F, { konsul: [-9999, -9999] });
    Object.assign(B.cleanerBot, { x: VM, y: AIS[2] });
    const s = B.set;
    s.shelfRect(shelfRect2); s.kasPos(kasPos2); s.deskPos59(deskPos2); s.drawStatic(drawStatic2); s.drawDynamicWall(drawDynamic2); s.drawScene(drawScene2);
    s.drawOverlay(drawOverlay2); s.drawPad57(() => {}); s.drawWeatherFx(drawWeather2); s.updateDirt(updateDirt2);
    const uc = B.updateCustomers; s.updateCustomers(function (dt) { routeAll(); const r = uc.call(this, dt); routeAll(); return r; });
    s.updateCleaner(updateCleaner2);
    s.staticKey('');
  }
  // ---------------- antrean ----------------
  function kasPos2(k, i) {
    if (!B.kasMulti()) return { x: Q1.x - i * Q1.dx, y: Q1.y + (i % 2 ? 3 : 0) };
    const x = KAS.laneX(k) + 30; return i < 3 ? { x, y: 570 + i * 26 } : { x: x - (i - 2) * 20, y: 648 };
  }
  function deskPos2(c) {
    const d = B.deskOf59(c), q = B.queueOf('counter').filter(x => B.deskOf59(x) === d), i = Math.max(0, q.indexOf(c)), cx = B.DESK59[d].cx;
    if (i < 2) return { x: cx + (i % 2 ? 8 : 0), y: 338 + i * 28 };
    return { x: cx - 42 - (i - 2) * 38, y: 366 };
  }
  // ---------------- RUTE: semua jalur dari game diubah jadi jalan lewat lorong & koridor (tidak menembus rak) ----------------
  const N = { // simpul jaringan jalan: koridor kiri/tengah/kanan × lorong
    out: [DOORC, 712], din: [DOORC, 612],
    L0: [VL, AIS[0]], L1: [VL, AIS[1]], L2: [VL, AIS[2]], L3: [VL, AIS[3]],
    M0: [VM, AIS[0]], M1: [VM, AIS[1]], M2: [VM, AIS[2]], M3: [VM, AIS[3]],
    R1: [VR, AIS[1]], R2: [VR, AIS[2]], R3: [VR, AIS[3]] };
  const E = [['out', 'din'], ['din', 'L3'], ['din', 'M3'], ['L0', 'L1'], ['L1', 'L2'], ['L2', 'L3'], ['M0', 'M1'], ['M1', 'M2'], ['M2', 'M3'], ['R1', 'R2'], ['R2', 'R3'],
    ['L0', 'M0'], ['L1', 'M1'], ['L2', 'M2'], ['L3', 'M3'], ['M1', 'R1'], ['M2', 'R2'], ['M3', 'R3']];
  const ADJ = {}; Object.keys(N).forEach(k => ADJ[k] = []);
  E.forEach(([a, b]) => { const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); ADJ[a].push([b, d]); ADJ[b].push([a, d]); });
  const AX = [870, 1280, 900, 1280];                // ujung kanan tiap lorong
  function aisleOf(p) { const x = p.x, y = p.y; for (let r = 0; r < 4; r++) if (Math.abs(y - AIS[r]) < 16 && x > VL - 20 && x < AX[r]) return r;
    if (x > VR + 8 && y > 296 && y < 410) return 1; if (x > VR + 8 && y > 540 && y < 660) return 3; return -1; }
  // titik → cara masuk ke jaringan: [simpul, jalur antara]
  function attach(p) {
    const x = p.x, y = p.y, out = [], r = aisleOf(p);
    if (r >= 0) { const q = { x, y: AIS[r] }; (r === 0 ? ['L0', 'M0'] : ['L' + r, 'M' + r, 'R' + r]).forEach(k => out.push([k, [q]])); }
    if (y > 660) out.push(['out', [{ x: DOORC, y: 712 }]]); else if (x < 190 && y > 590) out.push(['din', []]);
    if (Math.abs(x - VL) < 20 && y > 200 && y < 620) ['L0', 'L1', 'L2', 'L3'].forEach(k => out.push([k, []]));
    if (Math.abs(x - VM) < 18 && y > 200 && y < 620) ['M0', 'M1', 'M2', 'M3'].forEach(k => out.push([k, []]));
    if (Math.abs(x - VR) < 24 && y > 340 && y < 620) ['R1', 'R2', 'R3'].forEach(k => out.push([k, []]));
    if (!out.length) { let best = null, bd = 1e9; Object.keys(N).forEach(k => { const d = Math.hypot(N[k][0] - x, N[k][1] - y); if (d < bd) { bd = d; best = k; } }); out.push([best, []]); }
    return out;
  }
  const zone = p => { const r = aisleOf(p); if (r >= 0) return 'a' + r; if (p.y > 660 || (p.x < 190 && p.y > 590)) return 'door'; return ''; };
  function route(a, b) {
    const za = zone(a), zb = zone(b); if (za && za === zb) return [{ x: b.x, y: b.y }];
    const S0 = attach(a), T0 = attach(b), dist = {}, prev = {}, via = {}, Q = new Set(Object.keys(N));
    Object.keys(N).forEach(k => dist[k] = Infinity);
    S0.forEach(([k, path]) => { const pts = [a, ...path, { x: N[k][0], y: N[k][1] }]; let d = 0; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); if (d < dist[k]) { dist[k] = d; via[k] = path; prev[k] = null; } });
    while (Q.size) { let u = null, ud = Infinity; Q.forEach(k => { if (dist[k] < ud) { ud = dist[k]; u = k; } }); if (!u) break; Q.delete(u); ADJ[u].forEach(([v, w]) => { if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; } }); }
    let best = null, bd = Infinity, bt = null;
    T0.forEach(([k, path]) => { const pts = [{ x: N[k][0], y: N[k][1] }, ...path.slice().reverse(), b]; let d = dist[k]; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); if (d < bd) { bd = d; best = k; bt = path; } });
    if (!best || !isFinite(bd)) return [{ x: b.x, y: b.y }];
    const chain = []; for (let k = best; k; k = prev[k]) chain.unshift(k);
    const pts = [...(via[chain[0]] || []), ...chain.map(k => ({ x: N[k][0], y: N[k][1] })), ...bt.slice().reverse(), { x: b.x, y: b.y }];
    const outp = []; let last = a; pts.forEach(p => { if (Math.hypot(p.x - last.x, p.y - last.y) > 1) { outp.push(p); last = p; } }); return outp.length ? outp : [{ x: b.x, y: b.y }];
  }
  function goalOf(c) {
    if (c.state === 'leave') return { x: DOORC, y: 712 };
    if (c.state === 'kasir') { const q = B.queueOf('kasir').filter(x => (x.kc || 1) === (c.kc || 1)); return B.kasPos(c.kc || 1, Math.max(0, q.indexOf(c))); }
    if (c.state === 'counter' || c.state === 'toCounter') return deskPos2(c);
    const p = c.path[c.path.length - 1]; return { x: p.x, y: p.y };
  }
  function routeAll() {
    const cs = B.customers; if (!cs) return;
    for (const c of cs) { if (!c.path.length || c.path === c._l2p) continue; try { const g = goalOf(c); c.path = route({ x: c.x, y: c.y }, g); } catch (e) {} c._l2p = c.path; }
  }
  // petugas kebersihan berjalan lewat lorong juga
  let cleanPath = null, cleanTgt = null;
  function updateCleaner2(dt) {
    if (!B.hasSpg('cleaner')) return; const b = B.cleanerBot, day = B.day;
    if (!b.target && day.dirt.length) b.target = day.dirt.reduce((a, d) => Math.hypot(d.x - b.x, d.y - b.y) < Math.hypot(a.x - b.x, a.y - b.y) ? d : a);
    const tg = b.target || { x: VM, y: AIS[2] };
    if (cleanTgt !== tg) { cleanTgt = tg; cleanPath = route({ x: b.x, y: b.y }, { x: tg.x, y: tg.y }); }
    const nx = cleanPath && cleanPath[0];
    if (nx) { const dx = nx.x - b.x, dy = nx.y - b.y, dd = Math.hypot(dx, dy), sp = 85 * dt; b.moving = true; b.phase += dt * 10; b.t = 0; if (dd <= sp) { b.x = nx.x; b.y = nx.y; cleanPath.shift(); } else { b.x += dx / dd * sp; b.y += dy / dd * sp; } return; }
    b.moving = false; if (b.target) { b.t += dt; if (b.t > 1.2) { day.dirt = day.dirt.filter(d => d !== b.target); b.target = null; B.S.clean = Math.min(100, B.S.clean + 10); B.float(b.x, b.y - 80, '✨', '#0277bd'); } }
  }
  function updateDirt2() {
    const S = B.S, day = B.day; const target = Math.min(8, Math.floor((100 - S.clean) / 10));
    const bands = [[AIS[0] - 4, AIS[0] + 10, VL, 860], [AIS[1] - 4, AIS[1] + 10, VL, 880], [AIS[2] - 4, AIS[2] + 10, VL, 880], [AIS[3] - 4, AIS[3] + 12, 200, 1000]];
    while (day.dirt.length < target) { const b = bands[Math.floor(Math.random() * bands.length)]; day.dirt.push({ x: b[2] + Math.random() * (b[3] - b[2]), y: b[0] + Math.random() * (b[1] - b[0]), r: 9 + Math.random() * 6, rot: Math.random() * 3 }); }
  }
  // ---------------- GAMBAR: utilitas ----------------
  const ctx = () => B.ctx;
  function shadow(g, x, y, w, d, a = 0.18) { // bayangan lantai (jajaran genjang)
    const dx = d * SKEW; g.fillStyle = 'rgba(0,0,0,' + a + ')'; g.beginPath(); g.moveTo(x - 2, y + 3); g.lineTo(x + w + 6, y + 3); g.lineTo(x + w + dx + 10, y - d + 2); g.lineTo(x + dx + 2, y - d + 2); g.closePath(); g.fill();
  }
  function flatBox(g, x, y, w, d, h, front, top, side) { // cadangan sebelum atlas 3D termuat
    const dx = d * SKEW; B.poly(g, [[x + w, y - h], [x + w + dx, y - d - h], [x + w + dx, y - d], [x + w, y]], side); B.poly(g, [[x, y - h], [x + w, y - h], [x + w + dx, y - d - h], [x + dx, y - d - h]], top); g.fillStyle = front; g.fillRect(x, y - h, w, h);
  }
  function prop(g, name, x, y, fb, o) { if (PR() && PR().draw(g, name, x, y, o)) return true; if (fb) fb(g); return false; }
  const fitText = (g, t, maxW, size, weight = 800) => { let fs = size; g.font = weight + ' ' + fs + 'px Nunito,sans-serif'; while (g.measureText(t).width > maxW && fs > 6) { fs -= 0.5; g.font = weight + ' ' + fs + 'px Nunito,sans-serif'; } return fs; };
  function label(g, t, cx, cy, maxW, size, color, weight) { const fs = fitText(g, t, maxW, size, weight); B.txt(g, t, cx, cy, fs, color, 'center', weight || 800); }
  // produk 3D di satu rak: daftar produk kategori, jumlah facing mengikuti stok
  function stockProds(cat) { const D = B.D; return D.products.filter(p => p.cat === cat && B.S.stock[p.id]); }
  function shelfLevels(name, x, y) { const out = []; for (let i = 0; i < 6; i++) { const p = PR() && PR().pt(name, 's' + i, x, y); if (!p) break; out.push(p); } return out; }
  const dispList = (cats, n) => B.D.products.filter(p => cats.includes(p.cat)).slice(0, n);
  // v5.16.1: produk lebih besar & jelas bentuknya, tidak mepet: tiap produk 1–2 facing dengan jarak, rata tengah
  const PRS = (pr, kind) => { if (!(pr && pr.ready)) return 15; const sh = pr.SHAPE[kind] || 'box'; const z = pr.size('p_' + sh); return z ? z.h : 15; };
  const shapeOf = p => { const pr = PR(); return pr && pr.shapeOf ? pr.shapeOf(p) : B.look(p.id)[0]; };
  // v5.16.2: isi rak mengikuti stok. Stok penuh (15/produk) = rak penuh rapi selebar rak; makin sedikit stok, makin sedikit produk.
  const FULLQ = 15, BGAP = 3;
  function fillShelves(g, cat, name, x, y, w, levels, o = {}) {
    const list = Array.isArray(cat) ? cat : stockProds(cat), pr = PR(); if (!list.length || !levels.length) return;
    const inner = w - 8, nL = levels.length, ready = !!(pr && pr.ready);
    const groups = list.map(p => { const L = B.look(p.id), q = o.dummy ? FULLQ : B.qty(p.id); return { p, kind: shapeOf(p), fk: L[0], col: L[1], q, exp: !o.dummy && B.expiredQty(p.id) > 0 }; });
    let gapZ = 18; if (levels.length > 1) { const d = []; for (let k = 1; k < levels.length; k++) d.push(levels[k - 1].y - levels[k].y); const d2 = d.filter(v => v > 4); if (d2.length) gapZ = Math.min(...d2); }
    const put = (G, cx, by, sc) => { if (!(ready && pr.prod(g, G.kind, G.col, cx, by, sc))) B.A.product(g, G.fk, G.col, cx, by, Math.max(9, 12 * sc)); };
    levels.forEach((L, li) => {
      // tiap tingkat dapat bagian produknya; kalau produk lebih sedikit dari tingkat, produk diulang supaya semua tingkat terisi
      let gs = groups.length >= nL ? groups.filter((G, k) => k % nL === li) : [groups[li % groups.length]];
      if (!gs.length) gs = [groups[li % groups.length]];
      const hs = gs.map(G => PRS(pr, G.kind));
      const sc = Math.max(0.8, Math.min(1.45, (gapZ - 2.2) / Math.max(...hs)));
      const wid = G => ready ? Math.max(4, pr.prodW(G.kind, sc)) : 10 * sc;
      const gapOf = G => Math.max(1.2, wid(G) * 0.14);
      // bagian lebar tiap produk di tingkat ini (bobot = lebar produk)
      const sumW = gs.reduce((a, G) => a + wid(G), 0) || 1;
      const blocks = [];
      gs.forEach(G => {
        if (G.q <= 0) return;
        const share = (inner - BGAP * (gs.length - 1)) * wid(G) / sumW, pw = wid(G), gp = gapOf(G);
        const maxF = Math.max(1, Math.floor((share + gp) / (pw + gp)));
        const f = Math.min(1, G.q / FULLQ);
        const n = Math.max(1, Math.round(maxF * f));
        blocks.push({ G, n, pw, gp, f });
      });
      if (blocks.length) {
        const blockW = b => b.n * b.pw + (b.n - 1) * b.gp;
        let tot = blocks.reduce((a, b) => a + blockW(b), 0) + (blocks.length - 1) * BGAP;
        while (tot > inner && blocks.some(b => b.n > 1)) { const b = blocks.filter(b => b.n > 1).sort((a, c) => blockW(c) - blockW(a))[0]; b.n--; tot = blocks.reduce((a, b) => a + blockW(b), 0) + (blocks.length - 1) * BGAP; }
        const allFull = blocks.every(b => b.f >= 0.999);
        let cx;
        if (allFull) {
          // penuh: bagi rata selebar rak, jarak antar produk sama
          const cnt = blocks.reduce((a, b) => a + b.n, 0), used = blocks.reduce((a, b) => a + b.n * b.pw, 0);
          const gp = cnt > 1 ? Math.max(1, (inner - used) / (cnt - 1)) : 0;
          cx = L.x + 4 + (cnt > 1 ? 0 : (inner - used) / 2);
          blocks.forEach(b => { for (let k = 0; k < b.n; k++) { put(b.G, cx + b.pw / 2, L.y - 1, sc); cx += b.pw + gp; } });
        } else {
          // tidak penuh: tiap produk tetap di bagiannya, facing rapat rata tengah bagian
          const shares = gs.map(G => (inner - BGAP * (gs.length - 1)) * wid(G) / sumW);
          let sx = L.x + 4;
          gs.forEach((G, gi) => {
            const b = blocks.find(b => b.G === G);
            if (b) { const bw = blockW(b); let bx = sx + (shares[gi] - bw) / 2; for (let k = 0; k < b.n; k++) { put(b.G, bx + b.pw / 2, L.y - 1, sc); bx += b.pw + b.gp; } }
            sx += shares[gi] + BGAP;
          });
        }
      }
      if (!o.noTags) { const slotW = inner / gs.length; gs.forEach((G, k) => { g.fillStyle = G.exp ? '#e53935' : G.q > 0 ? '#ffe082' : '#eceff1'; g.fillRect(L.x + 4 + k * slotW + 1, L.y + 1.2, Math.min(12, slotW - 3), 2.4); }); }
      if (!blocks.length) { g.fillStyle = 'rgba(120,144,156,.35)'; g.fillRect(L.x + 6, L.y - 8, inner - 4, 1.2); }
    });
  }
  // freezer: produk berjajar di dalam, ditutup kaca berembun
  function fillFreezer(g, list, x, y, w, o = {}) {
    const pr = PR(), p0 = pr && pr.pt('freezer', 'in', x, y); if (!p0 || !list.length) return;
    const items = list.filter(p => o.dummy || B.qty(p.id) > 0); if (!items.length) return;
    // v5.16.2: jumlah produk mengikuti rata-rata stok (penuh = 10 produk rapi)
    const fr = o.dummy ? 1 : Math.min(1, items.reduce((a, p) => a + Math.min(FULLQ, B.qty(p.id)), 0) / (items.length * FULLQ));
    const tot = Math.max(1, Math.round(10 * fr));
    for (let j = 0; j < tot; j++) { const row = Math.floor(j / 5), k = j % 5, p = items[(k + row * 2) % items.length]; pr.prod(g, shapeOf(p), B.look(p.id)[1], p0.x + 12 + k * 18 + row * 9, p0.y + 14 - row * 15, 1.0); }
  }
  // ---------------- FIXTURE ----------------
  const FXMAP = { merch: 'peg', p3k: 'peg', travel: 'peg', masker: 'peg', rambut: 'peg', gigi: 'peg', kosmetik: 'glass', skincare: 'glass', beauty: 'glass', premium: 'glass', suncare: 'glass', bayi: 'baby', ibu: 'baby', mainan: 'baby', alkes: 'glass', alkesrumah: 'glass', alkespro: 'glass', diabetes: 'glass', mata: 'glass', camilan: 'bins', liburan: 'bins', makanan: 'bins', kulkas: 'cold' };
  function fxOf(cat) { if (!cat) return ''; if (cat.chiller) return cat.freezer ? 'freezer' : 'cold'; return cat.fx === 'device' ? 'glass' : cat.fx || FXMAP[cat.id] || ''; }
  // jenis rak per slot = tipe slot (zona dingin tetap) + karakter kategori (bentuk luar island/wall unit tetap seragam)
  function fixOf(i, cat) {
    const s = SLOTS[i] || SLOTS[0], fx = fxOf(cat);
    if (s.kind === 'wallchill' || s.kind === 'multideck' || s.kind === 'freezer') return s.kind;
    if (s.kind === 'wallunit') return fx === 'peg' ? 'wallpeg3' : fx === 'glass' ? 'wallglass3' : (fx === 'cold' || fx === 'freezer') ? 'wallcold3' : 'wall3';
    return { peg: 'island_peg', glass: 'island_glass', baby: 'island_baby', bins: 'island_bins' }[fx] || 'island';
  }
  const GLASS_OV = { island_glass: 'island_glass_ov', wallglass3: 'wallglass3_ov', wallcold3: 'wallcold3_ov', freezer: 'freezer_glass', wallchill: 'wallchill_glass' };
  const FIX_SC = { island: 1.15, island_peg: 1.1, island_bins: 1.15, island_glass: 1.1, island_baby: 1.15, endg: 1.05, wall3: 1.2, wallpeg3: 1.15, wallglass3: 1.15, wallcold3: 1.15, multideck: 1.35, wallchill: 1.45 };
  const FIX_H = { island: 1.5, island_peg: 1.5, island_bins: 1.5, island_glass: 1.5, island_baby: 1.6, endg: 1.8, wall3: 2.47, wallpeg3: 2.47, wallglass3: 2.47, wallcold3: 2.47, multideck: 1.85, freezer: 0.9, wallchill: 2.0 };
  const COLD = { wallchill: 1, multideck: 1, freezer: 1, wallcold3: 1 };
  const BAYS = f => f.startsWith('island') ? 2 : 1;
  function fillFixture(g, fix, list, x, y, w, o = {}) {
    if (fix === 'freezer') return fillFreezer(g, list, x, y, w, o);
    const lv = shelfLevels(fix, x, y); if (!lv.length) return;
    fillShelves(g, list, fix, x, y, w, lv, Object.assign({ sc: FIX_SC[fix] || 1.15 }, o));
  }
  function drawFix(g, fix, x, y, alpha) { const n = BAYS(fix), bw = n === 2 ? IB : 0; let ok = true; for (let k = 0; k < n; k++) ok = prop(g, fix, x + k * bw, y, null, alpha != null ? { alpha } : undefined) && ok; return ok; }
  function glassOv(g, fix, x, y) { const ov = GLASS_OV[fix]; if (!ov) return; const n = BAYS(fix); for (let k = 0; k < n; k++) prop(g, ov, x + k * IB, y, null, { alpha: fix === 'island_glass' || fix === 'wallglass3' ? 0.55 : 0.8 }); }
  // papan kategori seragam per jenis: wall unit = header dalam (besar), island = strip kecil, kulkas = biru
  function header(g, fix, x, y, w, text, col) {
    const hp = PR() && PR().pt(fix, fix === 'freezer' ? 'lbl' : 'hd', x, y); if (!hp) return;
    if (fix === 'freezer') { B.rr(g, hp.x + 2, hp.y + 2, w - 16, 15, 4, col); label(g, text, hp.x + 2 + (w - 16) / 2, hp.y + 9.5, w - 22, 8, '#fff', 900); return; }
    if (fix.startsWith('wall')) { const ww = w - 4; B.rr(g, hp.x, hp.y + 1, ww, 15, 2, col); label(g, text, hp.x + ww / 2, hp.y + 8.8, ww - 8, 9, '#fff', 900); return; }
    if (fix.startsWith('island')) { const ww = w - 4; B.rr(g, hp.x, hp.y - 5, ww, 10, 2, col); label(g, text, hp.x + ww / 2, hp.y + 0.2, ww - 8, 7.5, '#fff', 900); return; }
    const ww = w - 9; B.rr(g, hp.x, hp.y, ww, 11, 2, col); label(g, text, hp.x + ww / 2, hp.y + 5.8, ww - 7, 8, '#fff', 900);
  }
  function catOf(i) { return B.catById[B.shelfCat(i)] || { id: 'obat', name: 'Rak', color: '#0b7a5a', box: ['#90a4ae'] }; }
  // produk pajangan untuk rak yang belum dibuka / belum ada stok
  function dispFor(cat, fix) {
    let l = B.D.products.filter(p => p.cat === cat.id);
    if (!l.length && (COLD[fix] || cat.chiller)) l = B.D.products.filter(p => ['susuyog', 'jusbuah', 'eskrim'].includes(p.cat));
    if (!l.length) l = B.D.products.filter(p => p.cat === 'vitamin');
    return l.slice(0, 10);
  }
  function drawSlot(g, i) {
    const r = shelfRect2(i), cat = catOf(i), unlocked = i < B.S.shelves, th = B.theme(), fix = fixOf(i, cat), d = DEP[r.kind], hh = (FIX_H[fix] || 1.5) * PPM;
    shadow(g, r.x, r.y1, r.w, d, 0.16);
    if (!unlocked) {
      // terkunci: rak tetap utuh & rapi (bukan pucat). Zona dingin menyala dengan produk pajangan.
      const isNext = i === B.S.shelves, ok = drawFix(g, fix, r.x, r.y1);
      // v5.16.1: rak terkunci tetap dipajang produk contoh (tidak kosong)
      if (ok) { const dl = dispFor(cat, fix); fillFixture(g, fix, dl, r.x, r.y1, r.w, { dummy: true, noTags: true }); }
      if (ok) glassOv(g, fix, r.x, r.y1);
      header(g, fix, r.x, r.y1, r.w, isNext ? '➕ RAK BARU · ' + B.rp(B.shelfCost()) : '🔒 RAK TERKUNCI', isNext ? '#2e7d32' : '#90a4ae');
      const cx = r.x + r.w / 2, cy = r.y1 - Math.min(hh, r.h) * 0.45;
      if (!COLD[fix] && isNext) { B.rr(g, cx - 34, cy - 9, 68, 18, 9, 'rgba(255,255,255,.95)', '#43a047', 1.2); B.txt(g, 'ketuk untuk buka', cx, cy, 7.5, '#2e7d32'); }
      return;
    }
    const ok = drawFix(g, fix, r.x, r.y1, null);
    let list = stockProds(cat.id).filter(p => B.qty(p.id) > 0), dm = false;
    if (!list.length) { list = dispFor(cat, fix); dm = true; }   // v5.16.1: rak terbuka tapi kosong → produk pajangan
    if (ok) fillFixture(g, fix, list, r.x, r.y1, r.w, { dummy: dm, noTags: dm });
    else fillShelves(g, list, fix, r.x, r.y1, r.w, [0, 1, 2].map(k => ({ x: r.x + 4, y: r.y1 - 8 - k * 22 })), { dummy: dm });
    if (ok) glassOv(g, fix, r.x, r.y1);
    if (B.S.interior && B.S.interior.includes('led')) { const lv = shelfLevels(fix, r.x, r.y1); g.fillStyle = 'hsla(' + (i * 47 % 360) + ',90%,60%,.75)'; lv.forEach(L => g.fillRect(L.x, L.y + 1, r.w - 6, 1.6)); }
    const col = COLD[fix] ? '#0277bd' : (cat.color || th.accent), nm = (COLD[fix] ? '❄ ' : cat.emoji ? cat.emoji + ' ' : '') + cat.name.toUpperCase();
    if (ok) header(g, fix, r.x, r.y1, r.w, nm, col);
    else { const ty = r.y1 - hh - 1; B.rr(g, r.x + 6, ty - 9, r.w - 12, 11, [4, 4, 0, 0], col); label(g, nm, r.x + r.w / 2, ty - 3.2, r.w - 18, 8, '#fff', 900); }
    const top = r.y1 - Math.min(hh, 1.5 * PPM) - d;
    if (B.day && B.day.promoCat === cat.id) { B.rr(g, r.x + r.w - 28, top + 14, 26, 12, 6, '#e53935'); B.txt(g, '-15%', r.x + r.w - 15, top + 20, 7.5, '#fff'); }
    if (D_exp(cat.id)) { B.rr(g, r.x + 3, top + 14, 22, 12, 6, '#b71c1c'); B.txt(g, 'ED!', r.x + 14, top + 20, 7.5, '#fff'); }
  }
  // 2 bay pajangan di baris depan (dekat pintu): produk unggulan dari rak yang sudah dibuka
  function showcaseCats() { const S = B.S; return [...new Set((S.shelfCats || []).slice(0, S.shelves))].filter(c => stockProds(c).length).slice(0, 4); }
  function drawShowcase(g) {
    const s = SHOWCASE, y = ROW_Y[s.row]; shadow(g, s.x, y, s.w, DEP.island, 0.16);
    if (!drawFix(g, 'island', s.x, y)) return;
    const cats = showcaseCats(), list = cats.length ? cats.map(c => stockProds(c)[0]) : dispList(['vitamin', 'obat', 'p3k'], 4);
    fillFixture(g, 'island', list, s.x, y, s.w, { noTags: true, dummy: !cats.length });
    header(g, 'island', s.x, y, s.w, '⭐ PRODUK UNGGULAN', '#ff8f00');
  }
  const D_exp = c => { try { return B.catExpired(c); } catch (e) { return false; } };
  function slotSig(i) { return (i < B.S.shelves ? 'u' : i === B.S.shelves ? 'n' + B.shelfCost() : 'l') + B.shelfCat(i) + '|' + B.shelfSig(i) + '|' + (B.day && B.day.promoCat) + '|' + B.styleSig() + '|' + (PR() && PR().ready ? 3 : 0) + ((B.S.interior || []).includes('led') ? 'L' : ''); }
  function endcapCat(e) {
    const D = B.D, cats = [...new Set((B.S.shelfCats || []).slice(0, B.S.shelves))], has = c => B.catById[c] && D.products.some(p => p.cat === c && B.S.stock[p.id]);
    const pickC = list => list.find(c => has(c)) || cats[0] || 'obat';
    if (e.id === 'e0') return B.day && has(B.day.promoCat) ? B.day.promoCat : pickC(cats);
    if (e.id === 'e1') { const ev = B.curEvent(); return pickC([...(ev && ev.prefer || []), ...D.categories.filter(c => c.new516 || c.new513).map(c => c.id), ...cats]); }
    if (e.id === 'e2') return pickC(['vitamin', 'herbal', 'jamu', ...cats]);
    if (e.id === 'e4') return pickC(['camilan', 'minuman', 'kopiteh', 'makanan', ...cats]);
    if (e.id === 'e5') return pickC(['p3k', 'obat', 'masker', 'perawatan', ...cats]);
    return pickC(['musim', 'liburan', 'travel', 'suncare', ...cats]);
  }
  function drawEndcap(g, e) {
    const y = ROW_Y[e.row], d = DEP.endcap, cat = B.catById[endcapCat(e)] || { id: 'obat', name: 'Obat', color: '#e53935' };
    shadow(g, e.x, y, EC_W, d, 0.16);
    const ok = prop(g, 'endg', e.x, y, gg => flatBox(gg, e.x, y, EC_W, d, HGT.endcap, '#f4f6f7', '#fff', '#cfd8dc'));
    const lv = ok ? shelfLevels('endg', e.x, y) : [0, 1, 2, 3].map(k => ({ x: e.x + 4, y: y - 8 - k * 20 }));
    const el = stockProds(cat.id).filter(p => B.qty(p.id) > 0);
    if (el.length) fillShelves(g, el, 'endg', e.x, y, EC_W, lv, { max: 3, sc: FIX_SC.endg, noTags: true });
    else fillShelves(g, dispFor(cat, 'endg'), 'endg', e.x, y, EC_W, lv, { max: 3, sc: FIX_SC.endg, noTags: true, dummy: true });
    const hp = PR() && PR().pt('endg', 'hd', e.x, y); if (!hp) return;
    B.rr(g, hp.x, hp.y, EC_W + 3, 13, 2, e.col); label(g, e.id === 'e0' ? '-15%' : e.tag, hp.x + (EC_W + 3) / 2, hp.y + 6.8, EC_W - 1, 7.5, '#fff', 900);
    if (B.hasMerch('endcap')) B.txt(g, '⭐', e.x + EC_W - 2, hp.y - 4, 8, '#f5b301');
  }
  function ecSig(e) { return endcapCat(e) + B.shelfSig(0) + (B.day && B.day.promoCat) + B.hasMerch('endcap') + (PR() && PR().ready ? 3 : 0) + stockProds(endcapCat(e)).map(p => Math.min(9, B.qty(p.id))).join(''); }
  // ---------------- STATIS: lantai, dinding, plafon (termasuk area samping layar lebar) ----------------
  const stat = { c: document.createElement('canvas'), key: '' };
  function drawStatic2() {
    const th = B.theme(), PADX = B.PADX, PADY = B.PADY, K = B.K, x0 = -PADX - 2, x1 = W + PADX + 2, yT = -PADY - 2, day = B.day;
    const key = [B.styleSig(), day.weather, K, PADX.toFixed(1), PADY.toFixed(1), B.storeName(), th.floor1, th.floor2, th.wall, th.accent, PR() && PR().ready ? 3 : 0].join('|');
    const g0 = ctx();
    if (key !== stat.key) {
      stat.key = key; const c = stat.c; c.width = Math.ceil((x1 - x0) * K); c.height = Math.ceil((FLOOR_B + 2 - yT) * K);
      const g = c.getContext('2d'); g.setTransform(K, 0, 0, K, -x0 * K, -yT * K);
      // plafon putih bersih + panel lampu sejajar grid kolom rak
      const cg = g.createLinearGradient(0, yT, 0, 44); cg.addColorStop(0, '#e6ecef'); cg.addColorStop(1, '#f8fafb'); g.fillStyle = cg; g.fillRect(x0, yT, x1 - x0, 44 - yT);
      // lampu plafon 3D: satu per bay wall unit (sejajar grid run), zona dingin, farmasi & kasir, area samping
      const lampX = []; for (let x = WX(0) - WB; x > x0 - WB; x -= WB) lampX.push(x + (WB - 78) / 2); for (let i = 0; i < 6; i++) lampX.push(WX(i) + (WB - 78) / 2); [761, 902, 1000, 1098, 1196].forEach(x => lampX.push(x)); for (let x = 1290; x < x1; x += WB) lampX.push(x);
      lampX.forEach(x => { g.fillStyle = 'rgba(255,253,231,.22)'; g.beginPath(); g.moveTo(x + 2, 26); g.lineTo(x + 76, 26); g.lineTo(x + 90, 44); g.lineTo(x - 12, 44); g.fill(); if (!prop(g, 'lamp', x, 26)) B.rr(g, x, 16, 78, 9, 4, '#fffef7', 'rgba(0,0,0,.07)', 1); });
      // dinding belakang (lebih terang) + list warna toko
      const wg = g.createLinearGradient(0, 40, 0, WALL_B); wg.addColorStop(0, B.shade(th.wall, 1.14)); wg.addColorStop(1, B.shade(th.wall, 1.0)); g.fillStyle = wg; g.fillRect(x0, 40, x1 - x0, WALL_B - 40);
      g.fillStyle = th.accent; g.fillRect(x0, 40, x1 - x0, 5); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x0, 45, x1 - x0, 2);
      // zona dingin: dinding biru es
      const zg = g.createLinearGradient(0, 47, 0, WALL_B); zg.addColorStop(0, '#e1f5fe'); zg.addColorStop(1, '#b3e5fc'); g.fillStyle = zg; g.fillRect(GX(6) - 3, 47, COL + 6, WALL_B - 53);
      g.fillStyle = B.shade(th.wall, 0.62); g.fillRect(x0, WALL_B - 6, x1 - x0, 6);
      // lantai: keramik besar terang
      const tw = 60, td = 30, xs = y => (FLOOR_B - y) * SKEW, f1 = B.shade(th.floor1, 1.06), f2 = B.shade(th.floor2, 1.06);
      for (let yb = FLOOR_B, r = 0; yb > WALL_B; yb -= td, r++) {
        const yt = Math.max(WALL_B, yb - td), kA = Math.floor((x0 - 20 - xs(yt)) / tw) - 1, kB = Math.ceil((x1 - 20 - xs(yb)) / tw) + 1;
        for (let k = kA; k <= kB; k++) { const xb = 20 + k * tw + xs(yb), xt = 20 + k * tw + xs(yt); B.poly(g, [[xb, yb], [xb + tw, yb], [xt + tw, yt], [xt, yt]], (k + r) % 2 ? f1 : f2, 'rgba(0,0,0,.03)'); }
      }
      // zona lantai: dingin (biru es), farmasi (mint), kasir (hangat)
      g.fillStyle = 'rgba(129,212,250,.20)'; g.fillRect(GX(6) - 12, WALL_B, COL + 24, ROW_Y[2] + 14 - WALL_B);
      g.fillStyle = 'rgba(128,203,196,.16)'; g.fillRect(VR - 12, WALL_B, x1 - VR + 12, 418 - WALL_B);
      g.fillStyle = 'rgba(255,224,178,.14)'; g.fillRect(VR - 12, 418, x1 - VR + 12, FLOOR_B - 418);
      // lorong: jalur terang + garis tepi kuning tipis (grid rapi)
      AIS.forEach((y, r) => { const xa = VL - 18, xb = r === 0 ? GX(7) + 10 : r === 2 ? VR + 20 : x1; g.fillStyle = 'rgba(255,255,255,.26)'; g.fillRect(xa, y - 15, xb - xa, 28); g.fillStyle = 'rgba(255,179,0,.28)'; g.fillRect(xa, y - 15, xb - xa, 1.3); g.fillRect(xa, y + 12, xb - xa, 1.3); });
      [[VL, AIS[0], AIS[3]], [VM, AIS[0], AIS[3]], [VR, AIS[1], AIS[3]]].forEach(([x, ya, yb]) => { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x - 17, ya - 15, 34, yb - ya + 28); });
      g.strokeStyle = 'rgba(255,193,7,.6)'; g.lineWidth = 2; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(GX(6), Q_Y + 16); g.lineTo(1250, Q_Y + 16); g.stroke(); g.setLineDash([]);
      // pencahayaan: kolam cahaya di tiap kolom grid
      for (let x = GX(Math.floor((x0 - 20) / COL)) + COL / 2; x < x1; x += COL) for (const y of [AIS[0] + 24, AIS[1] + 16, AIS[2] + 16, AIS[3] + 22]) { const lg = g.createRadialGradient(x, y, 4, x, y, 92); lg.addColorStop(0, 'rgba(255,253,240,.24)'); lg.addColorStop(1, 'rgba(255,253,240,0)'); g.fillStyle = lg; g.fillRect(x - 92, y - 92, 184, 184); }
      const cl = g.createRadialGradient(GX(6) + 60, 330, 6, GX(6) + 60, 330, 120); cl.addColorStop(0, 'rgba(178,235,242,.35)'); cl.addColorStop(1, 'rgba(178,235,242,0)'); g.fillStyle = cl; g.fillRect(GX(6) - 60, 210, 240, 240);
      const vg = g.createLinearGradient(0, WALL_B, 0, WALL_B + 40); vg.addColorStop(0, 'rgba(0,0,0,.11)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = vg; g.fillRect(x0, WALL_B, x1 - x0, 40);
      // papan nama toko, cuci tangan, termometer (dinding antara zona dingin & lemari obat keras)



      // keset & teras pintu

    }
    g0.drawImage(stat.c, x0, yT, stat.c.width / K, stat.c.height / K);
  }
  // ---------------- DINDING DINAMIS: jam, lemari obat keras, pintu otomatis ----------------
  let doorOpen = 0;
  function drawDynamic2(now) {
    const g = ctx(), day = B.day, S = B.S;
    // jam dinding
    const th = B.theme(), sx = GX(7) + 6;
    if (prop(g, 'storesign', sx, WALL_B)) { const f = PR().pt('storesign', 'face', sx, WALL_B); B.rr(g, f.x + 2, f.y + 2, 100, 19, 3, th.accent); label(g, '✚ ' + B.storeName().toUpperCase(), f.x + 52, f.y + 11.5, 96, 12, '#fff', 900); }
    else { B.rr(g, sx, 50, 112, 26, 6, th.accent); label(g, '✚ ' + B.storeName().toUpperCase(), sx + 56, 63, 104, 12, '#fff', 900); }
    if (prop(g, 'clock', 868, WALL_B)) { const f = PR().pt('clock', 'scr', 868, WALL_B); B.txt(g, B.clockText(), f.x + 30, f.y + 11, 14, '#69f0ae'); } else { B.rr(g, 868, 82, 66, 26, 8, '#263238'); B.txt(g, B.clockText(), 901, 95, 14, '#69f0ae'); }
    if (prop(g, 'thermo', TH.x, WALL_B)) { const f = PR().pt('thermo', 'lbl', TH.x, WALL_B); B.txt(g, 'SUHU', f.x + 11, f.y + 3, 5.5, '#455a64'); }
    if (prop(g, 'handwash', 870, WALL_B)) { const f = PR().pt('handwash', 'lbl', 870, WALL_B); B.txt(g, '🧼 CUCI', f.x + 14, f.y + 4, 5, '#1565c0'); B.txt(g, 'TANGAN', f.x + 14, f.y + 10, 5, '#1565c0'); }
    if (S.tempDay !== S.day && Math.sin(now / 250) > 0) { B.rr(g, TH.x - 13, TH.y - 16, 54, 14, 7, '#d84343'); B.txt(g, 'CATAT!', TH.x + 14, TH.y - 9, 8, '#fff'); }
    // lemari obat keras (belakang meja apoteker)
    const keras = B.D.products.filter(p => p.cat === 'keras'), sig = keras.map(p => Math.min(4, Math.ceil(B.qty(p.id) / 3))).join('') + (PR() && PR().ready ? 3 : 0) + B.styleSig();
    B.sprite('l2keras', sig, PH.cab.x - 6, 30, PH.cab.n * PH.cab.w + 30, WALL_B - 24, gg => {
      for (let i = 0; i < PH.cab.n; i++) { const x = PH.cab.x + i * PH.cab.w; prop(gg, 'kerascab', x, WALL_B, q => flatBox(q, x, WALL_B, PH.cab.w, 25, 112, '#eceff1', '#fff', '#cfd8dc'));
        const lv = shelfLevels('kerascab', x, WALL_B), mine = keras.filter((p, k) => k % PH.cab.n === i);
        if (lv.length) mine.forEach((p, k) => { const L = lv[1 + (k % 3)] || lv[0], n = Math.min(3, Math.ceil(B.qty(p.id) / 4)), bx = L.x + 4 + Math.floor(k / 3) * 40, lk = B.look(p.id); for (let j = 0; j < n; j++) if (!PR().prod(gg, shapeOf(p), lk[1], bx + 6 + j * 11, L.y - 1, 1.0)) B.A.product(gg, 'box', lk[1], bx + 4 + j * 8, L.y - 3, 12); });
        prop(gg, 'kerasglass', x, WALL_B); }
      if (prop(gg, 'kerasband', PH.cab.x + 12, WALL_B)) { const f = PR().pt('kerasband', 'face', PH.cab.x + 12, WALL_B); B.txt(gg, '℞ OBAT KERAS — HANYA DENGAN RESEP DOKTER', f.x + 128, f.y + 6, 7.5, '#fff'); }
      else { B.rr(gg, PH.cab.x + 12, WALL_B - 34, 260, 14, 4, '#b71c1c'); B.txt(gg, '℞ OBAT KERAS — HANYA DENGAN RESEP DOKTER', PH.cab.x + 142, WALL_B - 27, 8, '#fff'); }
    });
    // pintu otomatis (geser) — kaca bergeser saat ada orang dekat
    const near = B.customers.some(c => c.x < DOOR_W + 30 && c.y > 570); doorOpen += ((near ? 1 : 0) - doorOpen) * 0.12;
  }
  function drawDoor(g) {
    shadow(g, DOORX, DOOR_B, DOOR_W, 14, 0.1);
    if (prop(g, 'doormat', DOORX + 22, DOOR_B + 18)) { const c = PR().pt('doormat', 'c', DOORX + 22, DOOR_B + 18); B.txt(g, 'SELAMAT DATANG', c.x, c.y, 6.5, '#ffcc80'); }
    const pw = 0.62 * PPM, open = doorOpen * (pw - 4);
    // panel kaca geser (di belakang kusen)
    if (PR() && PR().ready) { PR().draw(g, 'doorpanel', DOORX + 4 + 5.6 - open, DOOR_B - 6); PR().draw(g, 'doorpanel', DOORX + DOOR_W - 4 - pw + 5.6 + open, DOOR_B - 6); }
    else { B.rr(g, DOORX + 8 - open, DOOR_B - 118, pw, 112, 2, 'rgba(178,235,242,.6)', '#607d8b', 1); B.rr(g, DOORX + DOOR_W - 8 - pw + open, DOOR_B - 118, pw, 112, 2, 'rgba(178,235,242,.6)', '#607d8b', 1); }
    prop(g, 'door', DOORX, DOOR_B, gg => { B.rr(gg, DOORX, DOOR_B - 132, DOOR_W, 16, 3, '#455a64'); gg.fillStyle = '#90a4ae'; gg.fillRect(DOORX, DOOR_B - 132, 5, 132); gg.fillRect(DOORX + DOOR_W - 5, DOOR_B - 132, 5, 132); });
    const sp = PR() && PR().pt('door', 'sign', DOORX, DOOR_B) || { x: DOORX + 12, y: DOOR_B - 128 };
    label(g, 'MASUK · KELUAR  ⇆  OTOMATIS', DOORX + DOOR_W / 2, sp.y + 6, DOOR_W - 30, 7, '#0b5a43', 900);
    if ((B.S.interior || []).includes('fasad')) prop(g, 'fasad', DOORX + 7, DOOR_B);
  }
  // ---------------- SCENE ----------------
  // ---------------- LANTAI: dekor & merchandise di zona khusus (di luar lorong, tidak menutupi pintu/pelanggan) ----------------
  const MSPR = { standee: ['standee', 1], tensi: ['tensi', 0.8], kids: ['kids', 0.65], chiller: ['chiller', 1], booth: ['booth', 0.75] };
  const ISPR = { akuarium: ['aquarium', 1], robot: ['robot', 1], pijat: ['pijat', 0.75], anak: ['kids', 0.65], photobooth: ['photobooth', 1], musiman: ['xtree', 0.6], lounge: ['lounge', 0.8], kopi: ['kopi', 0.9], kipas: ['kipas', 1], kiosk: ['kiosk', 1], gazebo: ['gazebo', 0.5] };
  const BSPR = { mall: 'planter_tree', rs: 'wheelchair', bdg: 'bench_pine', sby: 'kipas', jkt: 'mrtsign', bali: 'surf' };
  const VSPR = { sepeda: ['bike', 0.8], motor: ['scooter', 0.8], van: ['van', 0.5] };
  function floorLayout() {
    const S = B.S, D = B.D, pr = PR(), out = []; if (!(pr && pr.ready)) return out;
    const wOf = (n, sc) => { const z = pr.size(n); return z ? z.w * sc : 40; }, z2 = [];
    (S.merch || []).forEach(id => { if (id === 'endcap') return; const m = MSPR[id]; if (!m) return; if (id === 'booth') out.push({ t: 'm', id, n: m[0], sc: m[1], x: ZL[1][0], y: ZL[1][1] }); else z2.push({ t: 'm', id, n: m[0], sc: m[1] }); });
    if (!B.hasMerch('booth') && S.level >= 2) out.push({ t: 'm', id: 'booth', free: true, n: 'booth', sc: 0.75, x: ZL[1][0], y: ZL[1][1] });
    let photo = false;
    (S.interior || []).forEach(id => { const it = D.interior.find(x => x.id === id), m = ISPR[id]; if (!it || !m || (it.kind !== 'floor' && id !== 'musiman')) return; if (id === 'photobooth') { photo = true; out.push({ t: 'i', id, n: m[0], sc: m[1], x: ZL[0][0], y: ZL[0][1] }); } else z2.push({ t: 'i', id, n: m[0], sc: m[1] }); });
    if (!photo) out.push({ t: 'd', id: 'chairs', n: 'chairs', sc: 1, x: 14, y: ZL[0][1] });
    if (B.isBranch()) { const n = BSPR[(B.locStyle() || {}).env]; if (n) z2.push({ t: 'b', id: n, n, sc: 1 }); }
    let x = Z2.x0; const z3 = [];
    z2.forEach(o => { const w = wOf(o.n, o.sc); if (x + w <= Z2.x1) { Object.assign(o, { x, y: Z2.y }); x += w + 6; out.push(o); } else z3.push(o); });
    let x3 = Z3.x1; z3.reverse().forEach(o => { const w = wOf(o.n, o.sc); x3 -= w; Object.assign(o, { x: Math.max(Z3.x0 - 40, x3), y: Z3.y }); x3 -= 4; out.push(o); });
    out.forEach(o => { if (o.t !== 'i') return; const c = [o.x + wOf(o.n, o.sc) / 2, o.y]; if (B.FLOOR_ITEMS[o.id]) B.FLOOR_ITEMS[o.id] = c; else if (B.LOC_ITEM_POS) { B.LOC_ITEM_POS[0] = c[0]; B.LOC_ITEM_POS[1] = c[1]; } });
    return out;
  }
  function drawInt(g, id, n, now) {
    const pr = PR(), x = 0, y = 0; pr.draw(g, n, x, y);
    if (id === 'akuarium') { const a = pr.pt(n, 'tl', x, y), b = pr.pt(n, 'br', x, y); if (a && b) for (let k = 0; k < 4; k++) { const fx = a.x + 6 + ((now / (20 + k * 7) + k * 23) % (b.x - a.x - 12)), fy = a.y + 5 + k * (b.y - a.y - 8) / 4; g.fillStyle = ['#ff7043', '#ffd54f', '#f06292', '#80deea'][k]; g.beginPath(); g.ellipse(fx, fy, 4, 2.4, 0, 0, 7); g.fill(); } }
    else if (id === 'lounge') { const p = pr.pt(n, 'scr', x, y); if (p) B.txt(g, 'ANTRIAN 07', p.x + 11, p.y + 6, 5.5, '#004d40'); }
    else if (id === 'kiosk') { const p = pr.pt(n, 'scr', x, y); if (p) { B.txt(g, 'SELF', p.x + 15, p.y + 10, 6, '#fff'); B.txt(g, 'ORDER', p.x + 15, p.y + 18, 6, '#fff'); } }
    else if (id === 'photobooth') { const p = pr.pt(n, 'sign', x, y); if (p) label(g, '📸 PHOTO BOOTH', p.x + 28, p.y + 6, 52, 7, '#880e4f', 900); }
    else if (id === 'kopi') { const p = pr.pt(n, 'lbl', x, y); if (p) label(g, '☕ TEH & KOPI', p.x + 22, p.y + 10, 42, 6.5, '#4e342e', 900); }
    else if (id === 'kipas' || id === 'kipas3') { const p = pr.pt(n, 'c', x, y); if (p) { g.save(); g.translate(p.x, p.y); g.rotate(now / 90); g.fillStyle = 'rgba(41,182,246,.55)'; for (let k = 0; k < 3; k++) { g.rotate(2.094); g.beginPath(); g.ellipse(0, -6, 3, 6, 0, 0, 7); g.fill(); } g.restore(); } }
    else if (id === 'robot') { const p = pr.pt(n, 'face', x, y); if (p && Math.sin(now / 400) > 0.95) { g.fillStyle = '#263238'; g.fillRect(p.x - 6, p.y - 1, 12, 2); } }
  }
  function drawPlaced(g, o, now) {
    const pr = PR(), z = pr.size(o.n), w = z ? z.w * o.sc : 40;
    g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.ellipse(o.x + w * 0.45, o.y - 3, w * 0.45, 6, 0, 0, 7); g.fill();
    g.save(); g.translate(o.x, o.y); g.scale(o.sc, o.sc);
    if (o.t === 'm') drawMerch2(g, o.id, 0, 0, o.free);
    else if (o.t === 'i') drawInt(g, o.id, o.n, now);
    else { pr.draw(g, o.n, 0, 0); if (o.n === 'kipas') drawInt(g, 'kipas3', 'kipas', now); if (o.n === 'mrtsign') { const p = pr.pt('mrtsign', 'face', 0, 0); if (p) B.txt(g, '🚇 MRT 200m', p.x + 24, p.y + 7, 7, '#263238'); } }
    g.restore();
    if (o.t === 'v') { const dl = B.delivery, cx = o.x + w / 2; if (dl.busy > 0) { B.rr(g, cx - 50, o.y - 78, 100, 20, 10, 'rgba(255,255,255,.92)'); B.txt(g, o.v.emoji + ' antar ' + Math.ceil(dl.busy) + ' dtk', cx, o.y - 68, 10, '#0b5a43'); } else { const left = dl.orders.filter(q => !q.done).length; if (left) { B.rr(g, cx - 11, o.y - 78, 22, 20, 10, '#d84343'); B.txt(g, String(left), cx, o.y - 68, 12, '#fff'); } } }
  }
  // dinding kiri (sebelum wall run) & plafon: dekor interior dinding versi 3D
  function drawWallDecor(list) {
    const S = B.S, I = S.interior || [], g = ctx(), now = performance.now(), pc = B.catById[B.day && B.day.promoCat] || { name: '' };
    list.push({ y: WALL_B - 2, f: () => prop(g, 'wallend', RX0, WALL_B) }); list.push({ y: WALL_B - 2, f: () => prop(g, 'wallend', RX1 - WEND, WALL_B) });
    if (I.includes('hijau')) list.push({ y: WALL_B - 1, f: () => prop(g, 'greenwall', 20, WALL_B) });
    else list.push({ y: WALL_B - 1, f: () => prop(g, 'plant_big', 22, WALL_B + 30) });
    if (I.includes('galeri')) list.push({ y: WALL_B - 1, f: () => prop(g, 'galeri', 24, WALL_B) });
    if (I.includes('signage')) list.push({ y: WALL_B - 0.5, f: () => { if (!prop(g, 'signage', 40, WALL_B + 6)) return; const p = PR().pt('signage', 'scr', 40, WALL_B + 6), sl = [['PROMO ' + pc.name.toUpperCase(), '#e53935'], ['MEMBER POIN 2×', '#1565c0'], ['💚 HIDUP SEHAT', '#2e7d32']], k = Math.floor(now / 2600) % 3; B.rr(g, p.x + 4, p.y + 14, 76, 18, 4, sl[k][1]); label(g, sl[k][0], p.x + 42, p.y + 23, 70, 8, '#fff', 900); } });
    if (I.includes('musiman')) for (let x = -B.PADX; x < W + B.PADX; x += 134) { const xx = x; list.push({ y: WALL_B + 0.6, f: () => prop(g, 'garland', xx, WALL_B) }); }
    if (I.includes('kristal')) [330, 560, 1060].forEach(x => list.push({ y: 0, f: () => prop(g, 'chandelier', x, 64) }));
  }
  // dekorasi samping (layar lebar HP): wall run diteruskan dengan bay yang sama + kursi & tanaman
  function drawMargins(list) {
    const P = B.PADX; if (P < 24) return; const g = ctx(), rdy = PR() && PR().ready ? 3 : 0;
    const bay = (key, xx, fx, cats, lbl, col) => list.push({ y: WALL_B, f: () => B.sprite(key, 'm3' + rdy + B.styleSig(), xx - 8, WALL_B - 3 * PPM, WB + 36, 3 * PPM + 12, gg => { if (!prop(gg, fx, xx, WALL_B)) return; fillFixture(gg, fx, dispList(cats, 15), xx, WALL_B, WB, { dummy: true, noTags: true }); glassOv(gg, fx, xx, WALL_B); header(gg, fx, xx, WALL_B, WB, lbl, col); }) });
    for (let k = 0, x = 20 - WB; x > -P - WB + 30; k++, x -= WB) bay('l2mL' + k, x, k % 2 ? 'wallglass3' : 'wallpeg3', k % 2 ? ['kosmetik', 'skincare', 'parfum'] : ['merch', 'aksesori', 'p3k'], k % 2 ? '💄 KECANTIKAN' : '🎀 AKSESORI', k % 2 ? '#ec407a' : '#ad1457');
    for (let k = 0, x = 1282; x < W + P - 30; k++, x += WB) bay('l2mR' + k, x, k % 2 ? 'wall3' : 'wallcold3', k % 2 ? ['vitamin', 'perawatan', 'gigi'] : ['minuman', 'susuyog', 'jusbuah'], k % 2 ? '💊 KESEHATAN' : '❄ MINUMAN DINGIN', k % 2 ? '#0b7a5a' : '#0277bd');
    list.push({ y: 300, f: () => prop(g, 'chairs', 1290, 300) }); list.push({ y: 652, f: () => prop(g, 'plant_big', 1300, 652) }); list.push({ y: 470, f: () => prop(g, 'plant_small', 1300, 470) });
    list.push({ y: 420, f: () => prop(g, 'chairs', -P + 14, 420) }); list.push({ y: 640, f: () => prop(g, 'plant_big', -24, 640) });
  }
  // burung peliharaan 3D (warna mengikuti skin)
  function drawPet2(list) {
    const S = B.S; if (!S.pet) return; const pr = PR(), P = B.PET;
    if (!(pr && pr.ready && B.petColors && B.petFed)) return B.drawPetScene(list);
    list.push({ y: B.COUNTER.y1 + 6, f: () => { const g = ctx(), t = performance.now() / 1000, c = B.petColors(S.pet.skin), hop = Math.max(0, Math.sin(t * 1.3)) ** 14 * 9;
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(P.x, P.y + 1, 13, 3.5, 0, 0, 7); g.fill();
      if (!pr.prod(g, 'bird', c.b, P.x, P.y - hop, 1.25)) return;
      if (!B.petFed()) { B.rr(g, P.x - 20, P.y - 62, 40, 20, 10, 'rgba(255,255,255,.92)', '#ef6c00', 1.5); B.emoji(g, '🍽️', P.x, P.y - 52, 13); } else if (Math.sin(t * 0.4) > 0.985) B.emoji(g, '💚', P.x - 4, P.y - 56, 14); } });
  }
  function drawScene2() {
    const g = ctx(), S = B.S, D = B.D, day = B.day, now = performance.now(), list = [];
    B.drawDirt();
    for (let i = 0; i < MAXS; i++) { const r = shelfRect2(i), d = DEP[r.kind]; list.push({ y: r.y1, f: () => B.sprite('l2s' + i, slotSig(i), r.x - 10, r.y1 - 3 * PPM - 24, r.w + d * SKEW + 40, 3 * PPM + 36, gg => drawSlot(gg, i)) }); }
    ENDCAPS.forEach(e => list.push({ y: ROW_Y[e.row] + 0.5, f: () => B.sprite('l2' + e.id, ecSig(e), e.x - 10, ROW_Y[e.row] - HGT.endcap - 40, EC_W + 44, HGT.endcap + 52, gg => drawEndcap(gg, e)) }));
    list.push({ y: ROW_Y[SHOWCASE.row], f: () => B.sprite('l2show', showcaseCats().join() + B.styleSig() + (PR() && PR().ready ? 3 : 0) + showcaseCats().map(c => stockProds(c).length).join(''), SHOWCASE.x - 10, ROW_Y[3] - 3 * PPM, SHOWCASE.w + 40, 3 * PPM + 12, drawShowcase) });
    drawWallDecor(list); const FL = floorLayout(); FL.forEach(o => list.push({ y: o.y, f: () => drawPlaced(g, o, now) }));
    // farmasi: staf, meja konsultasi & meja apoteker
    list.push({ y: PH.staffY, f: () => B.drawCrewAt('apoteker', B.staff.apoteker, B.DESK59.a.cx + 30, PH.staffY) });
    list.push({ y: PH.staffY + 0.5, f: () => { const L = konLook(); B.P.draw(g, L, B.DESK59.k.cx, PH.staffY, 0, false, { reach: B.queueOf('counter').some(c => B.deskOf59(c) === 'k' && !c.path.length) && Math.sin(now / 300) > 0.6 }); } });
    list.push({ y: PH.base, f: () => B.sprite('l2desk', B.styleSig() + (PR() && PR().ready ? 3 : 0), PH.k.x - 10, PH.base - 110, PH.a.x + PH.a.w - PH.k.x + 30, 118, drawDesks) });
    list.push({ y: 196, f: () => prop(g, 'plant_small', 874, 196) });
    // kasir
    drawKasirs(list);
    // zona PWP + rak snack/minum (dekat kasir)
    list.push({ y: PWP.rackB, f: () => B.sprite('l2pwp', pwpSig() + impSig(), PWP.rackX - 8, PWP.rackB - 132, 156, 142, drawPWP) });
    if (!B.kasMulti()) list.push({ y: KAS.base - 0.5, f: () => B.sprite('l2imp', impSig(), 1020, KAS.base - 120, 52, 128, gg => drawImpulse(gg, 1028, KAS.base)) });
    // pintu & properti depan
    list.push({ y: DOOR_B, f: () => drawDoor(g) });
    list.push({ y: 656, f: () => prop(g, 'baskets', 156, 656) });

    list.push({ y: 246, f: () => prop(g, 'trash', 96, 246) });
    // SPG
    S.spg.forEach((sp, i) => { const pos = B.spgPos(sp, i); if (!pos) return; list.push({ y: pos.y, f: () => { B.P.draw(g, sp.look || (sp.look = B.spgMake(sp)), pos.x, pos.y, pos.phase || 0, !!pos.moving, { reach: !pos.moving && sp.role !== 'cleaner' && Math.sin(now / 600 + i) > 0.7 }); if (sp.role !== 'cleaner') { B.rr(g, pos.x - 26, pos.y - 92, 52, 13, 6, B.spgRole(sp.role).uniform); B.txt(g, 'SPG ' + sp.name, pos.x, pos.y - 85, 8.5, '#fff'); } } }); });
    (S.premiumSpg || []).forEach((id, i) => { const r = D.premiumSpg.find(x => x.id === id); if (!r) return; const pos = { x: id === 'legend' ? 560 : 300, y: AIS[2] + 14 }; list.push({ y: pos.y, f: () => { const sp = B.premiumLooks[id] || (B.premiumLooks[id] = B.P.make('spg', { uniform: r.uniform })); B.P.draw(g, sp, pos.x, pos.y, 0, false, { reach: Math.sin(now / 500 + i) > 0.6 }); B.rr(g, pos.x - 34, pos.y - 94, 68, 14, 7, r.uniform); B.txt(g, id === 'legend' ? '★ LEGENDARIS' : '★ PREMIUM', pos.x, pos.y - 87, 8.5, '#fff'); } }); });
    drawMargins(list);
    // gelembung "ketuk" di atas pasien terdepan + kilau setelah Restok Semua
    const firsts = {}; B.queueOf('counter').filter(c => !c.path.length).forEach(c => { const d = B.deskOf59(c); if (!firsts[d]) firsts[d] = c; });
    Object.entries(firsts).forEach(([d, c]) => list.push({ y: c.y + 0.5, f: () => { const bob = Math.sin(now / 220) * 2.5, bx = c.x, by = c.y - 122 + bob, col = d === 'a' ? '#0b7a5a' : '#3949ab'; B.rr(g, bx - 38, by - 10, 76, 20, 10, col, '#fff', 2); B.poly(g, [[bx - 5, by + 10], [bx + 5, by + 10], [bx, by + 16]], col); B.txt(g, d === 'a' ? '👆 Resep' : '👆 Konsul', bx, by, 10, '#fff'); } }));
    const RS = B.RS59; if (RS && RS.flash && now - RS.flash < 1400) { const a = 1 - (now - RS.flash) / 1400; for (let i = 0; i < S.shelves; i++) { const r = shelfRect2(i); list.push({ y: r.y1 + 1, f: () => { g.globalAlpha = a * 0.6; B.rr(g, r.x - 4, r.y1 - r.h - 8, r.w + 8, r.h + 12, 8, null, '#ffd54f', 3); g.globalAlpha = a; B.txt(g, '✨', r.x + r.w / 2, r.y1 - r.h - 14 - (1 - a) * 20, 16, '#f5b301'); g.globalAlpha = 1; } }); } }
    drawPet2(list);
    B.customers.forEach(c => list.push({ y: c.y, f: () => B.drawCustomer(c) }));
    list.sort((a, b) => a.y - b.y).forEach(o => { try { o.f(); } catch (e) { B.loopErr ? B.loopErr(e) : 0; } });
    for (const f of B.flies) { const t = f.t, x = f.x0 + (f.x1 - f.x0) * t, y = f.y0 + (f.y1 - f.y0) * t - Math.sin(t * Math.PI) * 30, L = B.look(f.id); if (!(PR() && PR().prod(g, shapeOf(f), L[1], x, y + 6, 1.4))) B.A.product(g, L[0], L[1], x, y, 16); }
    drawSigns(g);
  }
  const KON = { look: null }; const konLook = () => KON.look || (KON.look = B.P.make('spg', { uniform: '#3949ab' }));
  function drawDesks(g) {
    const th = B.theme();
    [['meja_konsul', PH.k, '💬 KONSULTASI', 'keluhan ringan', '#3949ab'], ['meja_apoteker', PH.a, '℞ MEJA APOTEKER', 'KHUSUS RESEP DOKTER', '#0b7a5a']].forEach(([n, d, t1, t2, col]) => {
      shadow(g, d.x, PH.base, d.w, 0.7 * PPM, 0.18);
      prop(g, n, d.x, PH.base, gg => flatBox(gg, d.x, PH.base, d.w, 39, 59, col, '#fafafa', B.shade(col, 0.7)));
      const p = PR() && PR().pt(n, 'lbl', d.x, PH.base) || { x: d.x + 3, y: PH.base - 44 };
      label(g, t1, d.x + d.w / 2, p.y + 6, d.w - 16, 10, col, 900); label(g, t2, d.x + d.w / 2, p.y + 15, d.w - 16, 6.5, '#546e7a', 800);
    });
  }
  function drawKasirs(list) {
    const g = ctx(), S = B.S, now = performance.now();
    const multi = B.kasMulti(), n = multi ? S.kas.n : 1;
    for (let k = 1; k <= n; k++) {
      const x = multi ? KAS.laneX(k) : KAS.bigX, w = multi ? KAS.laneW : KAS.bigW, name = multi ? 'kasir_lane' : 'kasir_big', sx = x + w - (multi ? 24 : 50);
      // petugas (di belakang meja)
      list.push({ y: KAS.staffY, f: () => {
        if (k === 1) { const a = B.apSlotOf(1); if (!a) return B.drawCrewAt('kasir', B.staff.kasir, sx, KAS.staffY); const busy = !!B.AP.tasks[a.key], nh = B.apHelpersAt1().length, nm = '🧑‍⚕️ ' + B.personOf(a.def) + ' · Lv' + a.lv + (a.rental ? ' (sewa)' : '') + (nh ? ' +' + nh + ' APING' : ''), col = B.compSkin() ? B.compSkin().uniform : B.isBranch() ? (B.locStyle().uniform || a.def.uniform) : a.def.uniform; B.P.draw(g, B.compLook(a.def), sx, KAS.staffY, 0, false, { reach: busy && Math.sin(now / 170) > 0.1 }); B.rr(g, sx - 62, KAS.staffY - 98, 124, 15, 7, col); B.txt(g, nm, sx, KAS.staffY - 90, 9, '#fff'); return; }
        const a = B.apSlotOf(k); if (a) { B.P.draw(g, B.compLook(a.def), sx, KAS.staffY, 0, false); const nm = B.personOf(a.def), ww = nm.length * 6 + 14; B.rr(g, sx - ww / 2, KAS.staffY - 98, ww, 14, 7, '#1565c0'); B.txt(g, nm, sx, KAS.staffY - 91, 8.5, '#fff'); return; }
        const s = S.kas.st[k]; if (s) { B.P.draw(g, B.kasStaffLook(k), sx, KAS.staffY, 0, false); const ww = s.name.length * 6 + 14; B.rr(g, sx - ww / 2, KAS.staffY - 98, ww, 14, 7, B.locStyle().uniform || '#0b7a5a'); B.txt(g, s.name, sx, KAS.staffY - 91, 8.5, '#fff'); }
      } });
      list.push({ y: KAS.base, f: () => B.sprite('l2kas' + k + (multi ? 'm' : 'b'), B.styleSig() + (PR() && PR().ready ? 3 : 0) + B.kasOpen(k), x - 30, KAS.base - 140, w + 60, 150, gg => {
        shadow(gg, x, KAS.base, w, 0.75 * PPM, 0.18);
        prop(gg, name, x, KAS.base, q => flatBox(q, x, KAS.base, w, 42, 53, '#eceff1', '#fafafa', '#b0bec5'));
        const p = PR() && PR().pt(name, 'lbl', x, KAS.base) || { x: x + 3, y: KAS.base - 40 };
        label(gg, multi ? 'KASIR ' + k : '🧾 KASIR', x + w / 2, p.y + 8, w - 12, multi ? 9 : 14, '#0b5a43', 900);
        const lp = PR() && PR().pt(name, 'lane', x, KAS.base); if (lp) { label(gg, String(k), lp.x + 8, lp.y + 5, 14, 9, '#0b7a5a', 900); }
        if (!B.kasOpen(k)) { B.rr(gg, x + w / 2 - 33, KAS.base - 30, 66, 20, 6, '#b71c1c'); B.txt(gg, '⛔ TUTUP', x + w / 2, KAS.base - 20, 11, '#fff'); }
      }) });
    }
  }
  function pwpSig() { return (B.S.impulse ? 'i' : 'n') + B.D.products.filter(p => p.cat === 'impuls').map(p => B.S.stock[p.id] ? Math.min(6, B.qty(p.id)) : 0).join('') + B.hasMerch('chiller') + (PR() && PR().ready ? 3 : 0); }
  function impSig() { return ['camilan', 'minuman', 'jusbuah'].map(c => stockProds(c).length).join('') + (PR() && PR().ready ? 3 : 0); }
  function impList() { const s = [...stockProds('camilan'), ...stockProds('minuman'), ...stockProds('jusbuah')]; return s.length >= 4 ? { list: s, dummy: false } : { list: dispList(['camilan', 'minuman'], 12), dummy: true }; }
  function drawImpulse(g, x, y) {
    shadow(g, x, y, 28, 23, 0.14); if (!prop(g, 'impulse', x, y, q => flatBox(q, x, y, 28, 23, 80, '#ffe0b2', '#fff3e0', '#ffb74d'))) return;
    const L = impList(); fillShelves(g, L.list, 'impulse', x, y, 30, shelfLevels('impulse', x, y), { sc: 1.1, max: 2, dummy: L.dummy, noTags: true });
    const hp = PR().pt('impulse', 'hd', x, y); if (hp) label(g, 'SNACK & MINUM', x + 15, hp.y + 6, 26, 5.5, '#e65100', 900);
  }
  // zona PWP: selalu terisi (sebelum rak impuls dibeli: produk pajangan + ajakan buka)
  function drawPWP(g) {
    const on = !!B.S.impulse, x = PWP.rackX, y = PWP.rackB;
    shadow(g, x, y, 73, 25, 0.16);
    if (prop(g, 'pwp_rack', x, y, q => flatBox(q, x, y, 73, 25, 70, '#f4f6f7', '#fff', '#cfd8dc'))) {
      const st = stockProds('impuls'), real = on && st.length, lv = shelfLevels('pwp_rack', x, y);
      fillShelves(g, real ? st : B.D.products.filter(p => p.cat === 'impuls'), 'pwp_rack', x, y, 73, lv, { max: 3, sc: 1.3, dummy: !real, noTags: !real });
      lv.forEach((L, k) => { B.rr(g, L.x + 48, L.y - 24, 22, 9, 4, '#e53935'); B.txt(g, ['1+1', '2+1', 'PWP'][k] || 'PWP', L.x + 59, L.y - 19.5, 6, '#fff'); });
      const hp = PR().pt('pwp_rack', 'hd', x, y) || { x: x + 2, y: y - 90 };
      label(g, on ? 'ZONA PWP · Beli 2 Gratis 1' : 'ZONA PWP · Beli X dapat Y', x + 36, hp.y + 8, 64, 7, '#5d2e00', 900);
      if (!on) { B.rr(g, x + 8, y - 44, 58, 13, 6, 'rgba(255,255,255,.92)', '#ff8f00', 1); B.txt(g, '🔒 buka di Rak', x + 37, y - 37.5, 6.5, '#e65100'); }
    }
    drawImpulse(g, PWP.imX, y);
  }
  function drawMerch2(g, id, x, y, free) {
    const S = B.S, pc = B.catById[B.day && B.day.promoCat] || { name: 'Vitamin', color: '#e53935' };
    if (id === 'chiller') { shadow(g, x, y, 42, 34, 0.16); prop(g, 'chiller', x, y, q => flatBox(q, x, y, 42, 34, 106, '#eceff1', '#fff', '#b0bec5')); const lv = shelfLevels('chiller', x, y); const ps = B.D.products.filter(p => p.cat === 'minuman' && B.S.stock[p.id]).slice(0, 8); lv.slice(1).forEach((L, li) => { const row = ps.slice(li * 3, li * 3 + 3); if (!row.length) return; const fr = Math.min(1, row.reduce((a, p) => a + Math.min(FULLQ, B.qty(p.id)), 0) / (row.length * FULLQ)); const n = Math.max(1, Math.round(3 * fr));       // v5.16.2: susun rata selebar rak; jumlah mengikuti stok
      const all = []; row.forEach(p => { if (B.qty(p.id) > 0) for (let j = 0; j < n; j++) all.push(p); });
      const gap = all.length > 1 ? 34 / (all.length - 1) : 0; all.forEach((p, k) => { const lk = B.look(p.id); const cx = all.length > 1 ? L.x + 6 + k * gap : L.x + 8 + 12; if (!(PR() && PR().prod(g, shapeOf(p), lk[1], cx, L.y - 1, 1.0))) B.A.product(g, lk[0], lk[1], cx - 2, L.y - 3, 10); }); }); B.txt(g, 'DINGIN', x + 21, y - 102, 7, '#fff'); return; }
    if (id === 'standee') { prop(g, 'standee', x, y); const p = PR() && PR().pt('standee', 'face', x, y) || { x: x + 2, y: y - 90 }; B.rr(g, p.x + 2, p.y + 4, 26, 14, 3, '#e53935'); B.txt(g, 'PROMO', p.x + 15, p.y + 11, 6.5, '#fff'); B.emoji(g, '💊', p.x + 15, p.y + 32, 14); label(g, pc.name.toUpperCase(), p.x + 15, p.y + 52, 26, 6, '#0b5a43', 900); label(g, '-15%', p.x + 15, p.y + 64, 26, 10, '#e53935', 900); return; }
    if (id === 'booth') { shadow(g, x, y, 123, 44, 0.16); prop(g, 'booth', x, y); const p = PR() && PR().pt('booth', 'face', x, y) || { x: x + 4, y: y - 40 }, h = PR() && PR().pt('booth', 'hd', x, y) || { x: x + 16, y: y - 140 };
      label(g, free ? '🏷️ PROMO ' + pc.name.toUpperCase() : '💊 BOOTH VITAMIN', x + 61, p.y + 12, 110, 9, free ? pc.color || '#e53935' : '#ef6c00', 900); label(g, free ? 'DISKON 15% HARI INI' : 'Tanya SPG kami!', x + 61, p.y + 25, 110, 7.5, '#455a64', 800);
      label(g, free ? 'PROMO' : 'VITAMIN', x + 61, h.y + 6, 80, 9, '#fff', 900);
      const tp = PR() && PR().pt('booth', 'top', x, y); if (tp) { const cat = free ? (B.day && B.day.promoCat) : 'vitamin'; stockProds(cat).slice(0, 5).forEach((pp, k) => { const lk = B.look(pp.id); if (!PR().prod(g, shapeOf(pp), lk[1], tp.x + 12 + k * 20, tp.y - 2, 1.15)) B.A.product(g, lk[0], lk[1], tp.x + 8 + k * 15, tp.y - 4, 12); }); }
      return; }
    if (id === 'kids') { prop(g, 'kids', x, y); B.txt(g, '🧸 POJOK ANAK', x + 50, y + 6, 8, '#1565c0'); return; }
    if (id === 'tensi') { prop(g, 'tensi', x, y); const p = PR() && PR().pt('tensi', 'face', x, y) || { x: x + 3, y: y - 70 }; label(g, '❤️ CEK TENSI', x + 22, p.y + 10, 38, 7, '#c62828', 900); label(g, 'GRATIS', x + 22, p.y + 20, 38, 7, '#0b5a43', 900); return; }
  }
  // papan gantung kategori (gaya seragam) di atas tiap baris + papan zona dingin
  function drawSigns(g) {
    const S = B.S;
    [].forEach(([row, ids, x, nm]) => { // papan lorong lama dihapus r2: tiap rak sudah punya papan kategori sendiri
      const names = ids.filter(i => i < S.shelves).map(i => catOf(i).name); if (!names.length) return;
      const y = ROW_Y[row] - DEP.gondola - HGT.gondola - 10;
      if (!prop(g, 'sign_hang', x, y)) B.rr(g, x, y - 22, 106, 22, 4, '#0b7a5a');
      const f = PR() && PR().pt('sign_hang', 'face', x, y) || { x: x + 3, y: y - 19 };
      B.txt(g, 'LORONG ' + nm, f.x + 50, f.y + 4.5, 6.5, '#0b7a5a', 'center', 900);
      label(g, names.join(' · '), f.x + 50, f.y + 12, 96, 7.5, '#263238', 900);
    });
    { const zx = GX(6) + 10, zy = WALL_B - 10; if (prop(g, 'zonesign', zx, zy)) { const f = PR().pt('zonesign', 'face', zx, zy); B.txt(g, '❄ ZONA DINGIN', f.x + 47, f.y + 7, 9, '#0277bd', 'center', 900); } else { B.rr(g, zx, 24, 100, 16, 4, '#0277bd'); B.txt(g, '❄ ZONA DINGIN', zx + 50, 32, 9, '#fff', 'center', 900); } } // papan zona dingin di dinding atas kulkas
  }
  // ---------------- OVERLAY & CUACA ----------------
  function drawOverlay2() {
    const g = ctx(), day = B.day, kq = B.queueOf('kasir').filter(c => !c.path.length).length;
    g.globalAlpha = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(performance.now() / 200));
    if (kq) { const ac = B.activeComp(); B.txt(g, ac ? '🤝 ' + B.personOf(ac.def) + ' di kasir · ketuk untuk ambil alih' : '👆 Ketuk KASIR untuk scan & bayar', 1262, KAS.base - 116, 13, ac ? '#1565c0' : '#b07d00', 'right'); }
    g.globalAlpha = 1;
    if (B.isRush() && !day.ended) { B.rr(g, 300, AIS[0] - 40, 300, 28, 14, '#ff7043'); B.txt(g, '⏰ JAM SIBUK! Pelanggan membludak', 450, AIS[0] - 26, 13, '#fff'); }
    if (day.ended && !day.reportShown) { B.rr(g, 440, 300, 400, 60, 16, 'rgba(0,0,0,.65)'); B.txt(g, '🌙 Toko tutup… melayani sisa pelanggan', 640, 330, 19, '#fff'); }
  }
  function drawWeather2(now) {
    const w = B.day && B.day.weather; if (!w || w === 'cerah') return; const g = ctx(), t = now / 1000, r = [DOORX + 6, DOOR_B - 120, DOOR_W - 12, 114];
    if (w === 'panas') { g.fillStyle = 'rgba(255,180,60,.07)'; g.fillRect(-B.PADX, 40, W + 2 * B.PADX, FLOOR_B - 40); return; }
    g.fillStyle = w === 'badai' ? 'rgba(30,40,70,.10)' : 'rgba(60,80,100,.06)'; g.fillRect(-B.PADX, 40, W + 2 * B.PADX, FLOOR_B - 40);
    if (w === 'hujan' || w === 'badai') { g.save(); g.beginPath(); g.rect(...r); g.clip(); g.strokeStyle = 'rgba(225,238,255,.8)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 24; i++) { const x = r[0] + ((i * 37 + t * 30) % r[2]), y = r[1] + ((t * 300 + i * 53) % r[3]); g.moveTo(x, y); g.lineTo(x - 2, y + 7); } g.stroke(); g.restore(); }
  }
  // ---------------- KETUK (tap) ----------------
  function hitBox(p, x, base, w, d, h, pad = 6) { return p.x >= x - pad && p.x <= x + w + d * SKEW + pad && p.y >= base - h - d - pad && p.y <= base + pad; }
  function onTap(p) {
    const S = B.S; if (!S || !B.day) return false;
    if (B.petTap(p)) return true; if (B.tapFloor(p)) return true;
    if (p.x >= TH.x - 8 && p.x <= TH.x + 36 && p.y >= TH.y - 20 && p.y <= TH.y + 66) { B.openTemp(); return true; }
    // kasir (meja + area antrean)
    const multi = B.kasMulti();
    if (multi) { for (let k = 1; k <= S.kas.n; k++) if (hitBox(p, KAS.laneX(k), KAS.base, KAS.laneW, 42, 60, 4)) { B.openKasir(k); return true; } }
    else if (hitBox(p, KAS.bigX, KAS.base, KAS.bigW, 42, 60, 8)) { B.openKasir(); return true; }
    if (!multi && hitBox(p, 1028, KAS.base, 28, 23, 90, 4)) { B.openStock(stockProds('camilan').length ? 'camilan' : 'minuman'); return true; }
    if (p.x > VR - 10 && p.x < 1280 && p.y > KAS.base + 8 && p.y < FLOOR_B) { B.openKasir(); return true; }
    // meja farmasi (+ area antreannya)
    if (hitBox(p, PH.k.x, PH.base, PH.k.w, 39, 60, 4) || (p.x > VR + 6 && p.x < PH.a.x - 6 && p.y > PH.base && p.y < 420)) { B.openCounter({ x: 1000, y: 260 }); return true; }
    if (hitBox(p, PH.a.x, PH.base, PH.a.w, 39, 60, 4) || (p.x >= PH.a.x - 6 && p.y > PH.base && p.y < 420)) { B.openCounter({ x: 1150, y: 260 }); return true; }
    if (p.x >= PH.cab.x && p.y < WALL_B && p.y > 40) { B.openStock('keras'); return true; }
    // PWP + rak snack
    if (hitBox(p, PWP.rackX, PWP.rackB, 110, 25, 100, 4)) { if (S.impulse) B.openStock('impuls'); else B.openUpgrade('rak'); return true; }
    // rak & end gondola: yang paling depan dulu
    const cand = [];
    for (let i = 0; i < MAXS; i++) { const r = shelfRect2(i), hh = (FIX_H[fixOf(i, catOf(i))] || 1.5) * PPM; if (hitBox(p, r.x, r.y1, r.w, DEP[r.kind], hh + 10, 0)) cand.push({ y: r.y1, f: () => { if (i < S.shelves) B.openStock(B.shelfCat(i)); else B.openUpgrade('rak'); } }); }
    ENDCAPS.forEach(e => { const y = ROW_Y[e.row]; if (hitBox(p, e.x, y, EC_W, DEP.endcap, HGT.endcap + 10, 0)) cand.push({ y: y + 0.5, f: () => B.openStock(endcapCat(e)) }); });
    if (hitBox(p, SHOWCASE.x, ROW_Y[3], SHOWCASE.w, DEP.island, HGT.island + 10, 0)) cand.push({ y: ROW_Y[3], f: () => B.openStock(showcaseCats()[0] || 'vitamin') });
    if (cand.length) { cand.sort((a, b) => b.y - a.y)[0].f(); return true; }
    return true; // area kosong: jangan teruskan ke hit-area tata letak lama
  }
  function toWorld(e) { const r = B.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * B.LW / r.width - B.PADX, y: (e.clientY - r.top) * B.LH / r.height - B.PADY }; }
  // ---------------- FIT: kanvas toko di atas, bar menu di bawah (tidak menutupi lantai) ----------------
  const fitOld = B.fit;
  function fit2() {
    if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    let vw = Math.max(innerWidth, document.documentElement.clientWidth || 0), vh = Math.max(innerHeight, document.documentElement.clientHeight || 0); const vv = window.visualViewport;
    if (vv && vv.scale === 1) { vw = Math.max(vw, vv.width); vh = Math.max(vh, vv.height); }
    vw = Math.max(200, vw); vh = Math.max(200, vh);
    if (vh > vw * 1.05) { document.body.classList.remove('l2'); return fitOld(); }   // potret: tetap seperti lama (layar "putar HP")
    const g = document.getElementById('game'), cv = B.cv, V = B.V59;
    const barH = Math.round(Math.max(46, Math.min(68, vh * 0.125))), ah = vh - barH;
    const sc = Math.min(vw / W, ah / FLOOR_B), LW = vw / sc, LH = ah / sc, PADX = (LW - W) / 2, PADY = LH - FLOOR_B;
    const s = B.set; s.LW(LW); s.LH(LH); s.PADX(PADX); s.PADY(PADY);
    g.style.width = LW + 'px'; g.style.height = LH + 'px'; cv.style.width = LW + 'px'; cv.style.height = LH + 'px';
    g.style.transform = 'scale(' + sc + ')'; g.style.left = '0px'; g.style.top = '0px'; g.dataset.scale = sc;
    g.style.setProperty('--lw', LW + 'px'); g.style.setProperty('--lh', LH + 'px');
    const kk = Math.max(0.6, Math.min(2, sc * Math.min(2, window.devicePixelRatio || 1)));
    if (Math.abs(kk - B.K) > 0.01 || cv.width !== Math.round(LW * kk) || cv.height !== Math.round(LH * kk)) { s.K(kk); cv.width = Math.round(LW * kk); cv.height = Math.round(LH * kk); B.spriteCache.clear(); s.staticKey(''); stat.key = ''; }
    const k = Math.max(0.72, Math.min(1.25, barH / 60));
    V.mode = 'std'; V.k = k; V.colW = 0; V.sc = sc; document.body.dataset.m59 = 'std'; document.body.classList.add('l2');
    document.body.style.setProperty('--barh', barH + 'px'); document.body.style.setProperty('--k2', k.toFixed(3));
    const ui = document.getElementById('ui59'); if (ui) { ui.style.setProperty('--k', k.toFixed(3)); ui.style.setProperty('--colw', '0px'); ui.style.setProperty('--band', '0px'); }
    g.style.setProperty('--mz', (sc < 0.7 ? 1.12 : 1).toFixed(3));
    window.scrollTo(0, 0);
  }
  // ---------------- MULAI ----------------
  apply();
  B.set.fit(fit2);
  document.getElementById('game').addEventListener('pointerdown', e => { if (e.target !== B.cv || B.paused || !document.body.classList.contains('l2')) return; try { B.audio(); } catch (er) {} e.stopPropagation(); try { onTap(toWorld(e)); } catch (er) { console.warn(er); } }, true);
  addEventListener('props3d-ready', () => { B.spriteCache.clear(); stat.key = ''; });
  fit2(); setTimeout(fit2, 300);
  function tintRect(g) { g.fillRect(-B.PADX - 2, -B.PADY - 2, W + 2 * B.PADX + 4, FLOOR_B + B.PADY + 4); }
  window.L2 = { SLOTS, ENDCAPS, AIS, ROW_Y, route, shelfRect: shelfRect2, endcapCat, onTap, fit: fit2, KAS, PH, PWP, N, MAXS, DEP, FIX_H, HGT, fixOf, catOf, VL, VM, VR, tintRect, RX0, RX1, WB, IB, EC_W, WEND, WX, IX, SHOWCASE, floorLayout };
})();

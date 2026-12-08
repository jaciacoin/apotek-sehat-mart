// Karakter manusia digambar prosedural di Canvas (karya orisinal, tanpa aset pihak ketiga).
window.People = (() => {
  const SKINS = ['#f6d5bd', '#ecbf9c', '#dca47f', '#c98a62', '#a8704c', '#865438'];
  const HAIR = ['#1b1b1b', '#2e1d12', '#4a2f1d', '#6b4426', '#1f1f2e'];
  const HIJAB = ['#e57373', '#64b5f6', '#81c784', '#ba68c8', '#ffb74d', '#4db6ac', '#f06292', '#9575cd', '#a1887f', '#37474f'];
  const SHIRT = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#26c6da', '#ff7043', '#8d6e63', '#ec407a', '#5c6bc0'];
  const PANTS = ['#37474f', '#263238', '#3e2723', '#1a237e', '#455a64', '#4e342e'];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function make(type, opt = {}) {
    const L = { type, skin: pick(SKINS), hair: pick(HAIR), shirt: pick(SHIRT), pants: pick(PANTS), shoes: '#222', scale: 1 };
    switch (type) {
      case 'ibu_hijab': Object.assign(L, { hijab: pick(HIJAB), dress: true, shirt: pick(SHIRT) }); break;
      case 'bapak_kantor': Object.assign(L, { hairStyle: 'short', shirt: pick(['#ffffff', '#bbdefb', '#e3f2fd', '#cfd8dc']), tie: pick(['#c62828', '#1565c0', '#2e7d32', '#4a148c']), glasses: Math.random() < 0.35, pants: '#263238' }); break;
      case 'mahasiswa': Object.assign(L, Math.random() < 0.5 ? { hairStyle: 'long', dress: false } : { hairStyle: 'short' }, { bag: pick(['#5d4037', '#1e88e5', '#212121']) }); break;
      case 'pemuda': Object.assign(L, { hairStyle: pick(['short', 'spiky']), hoodie: true }); break;
      case 'nenek': Object.assign(L, Math.random() < 0.6 ? { hijab: pick(['#8d6e63', '#6d4c41', '#78909c', '#5d4037']) } : { hairStyle: 'bun', hair: '#bdbdbd' }, { dress: true, shirt: pick(['#8d6e63', '#7b1fa2', '#00695c', '#bf360c']), batik: true, cane: true }); break;
      case 'kakek': Object.assign(L, { hairStyle: 'bald', hair: '#cfcfcf', glasses: true, cane: true, peci: Math.random() < 0.5, shirt: pick(['#8d6e63', '#546e7a', '#6d4c41']), batik: true }); break;
      case 'ibu_bayi': Object.assign(L, Math.random() < 0.7 ? { hijab: pick(HIJAB) } : { hairStyle: 'long' }, { dress: true, baby: pick(['#bbdefb', '#f8bbd0', '#fff9c4']) }); break;
      case 'hamil': Object.assign(L, Math.random() < 0.7 ? { hijab: pick(HIJAB) } : { hairStyle: 'long' }, { dress: true, pregnant: true }); break;
      case 'anak': Object.assign(L, { scale: 0.74, hairStyle: pick(['short', 'long']), shirt: '#ffffff', pants: '#c62828', school: true, bag: '#1565c0' }); break;
      case 'apoteker': Object.assign(L, { hijab: '#ffffff', coat: true, glasses: true, shirt: '#4db6ac', skin: '#ecbf9c' }); break;
      case 'pendamping': Object.assign(L, Object.assign({ coat: true, tag: true, glasses: true, steth: true, shirt: opt.uniform || '#1565c0', trim: opt.trim || '#90caf9', skin: opt.skin || '#ecbf9c' }, opt.hair ? { hairStyle: opt.hair } : { hijab: opt.hijab || '#ffffff' })); break;
      case 'kasir': Object.assign(L, { hairStyle: 'short', shirt: '#0b7a5a', skin: '#c98a62', cap: '#0b7a5a' }); break;
      case 'spg': Object.assign(L, Math.random() < 0.5 ? { hijab: shade(opt.uniform || '#e91e63', 0.75) } : { hairStyle: 'long', hair: pick(HAIR) }, { shirt: opt.uniform || '#e91e63', pants: '#263238', sash: '#ffffff', tag: true, skin: pick(SKINS.slice(0, 4)) }); break;
      case 'cleaner': Object.assign(L, { hairStyle: 'short', shirt: '#607d8b', pants: '#37474f', cap: '#455a64', mop: true, tag: true }); break;
      default: L.hairStyle = 'short';
    }
    if (!L.hijab && !L.hairStyle) L.hairStyle = 'short';
    return L;
  }
  const RANDOM_TYPES = ['ibu_hijab', 'ibu_hijab', 'bapak_kantor', 'mahasiswa', 'pemuda', 'nenek', 'kakek', 'ibu_bayi', 'anak', 'mahasiswa', 'bapak_kantor', 'hamil'];
  function random() { return make(pick(RANDOM_TYPES)); }

  function rr(ctx, x, y, w, h, r, fill) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); }
  function shade(hex, f) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.max(0, Math.min(255, r * f)); g = Math.max(0, Math.min(255, g * f)); b = Math.max(0, Math.min(255, b * f)); return `rgb(${r | 0},${g | 0},${b | 0})`; }

  // (x, y) = posisi kaki. phase = fase langkah; moving = sedang berjalan.
  function draw(ctx, L, x, y, phase = 0, moving = false, opts = {}) {
    const s = L.scale * (opts.size || 1);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const sw = moving ? Math.sin(phase) : 0;
    // bayangan
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    // tongkat
    if (L.cane) { ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(15, -30); ctx.lineTo(17 + sw, 0); ctx.stroke(); }
    // kaki
    if (!opts.noLegs) {
      const legH = 22;
      [[-5, sw], [5, -sw]].forEach(([lx, k]) => {
        rr(ctx, lx - 3.5, -legH, 7, legH - 2 + k * 2, 3, L.dress ? L.skin : L.pants);
        rr(ctx, lx - 4.5 + k * 1.5, -4 + k * 2, 9, 4.5, 2, L.shoes);
      });
    }
    // badan
    const top = -46;
    if (L.dress) { ctx.fillStyle = L.shirt; ctx.beginPath(); ctx.moveTo(-11, top + 4); ctx.lineTo(11, top + 4); ctx.lineTo(15, -8); ctx.lineTo(-15, -8); ctx.closePath(); ctx.fill(); }
    if (L.coat) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-13, top + 3); ctx.lineTo(13, top + 3); ctx.lineTo(14, -10); ctx.lineTo(-14, -10); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 1; ctx.stroke(); }
    rr(ctx, -12, top + 2, 24, 25, 7, L.coat ? '#ffffff' : L.hoodie ? shade(L.shirt, 0.9) : L.shirt);
    if (L.coat) { rr(ctx, -4, top + 3, 8, 14, 2, L.shirt); ctx.strokeStyle = '#b0bec5'; ctx.beginPath(); ctx.moveTo(0, top + 17); ctx.lineTo(0, -12); ctx.stroke(); rr(ctx, 4, top + 10, 6, 4, 1, '#1e88e5'); }
    if (L.trim) { ctx.strokeStyle = L.trim; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-13, top + 3); ctx.lineTo(-14, -10); ctx.moveTo(13, top + 3); ctx.lineTo(14, -10); ctx.stroke(); rr(ctx, -12, -13, 24, 3, 1.5, L.trim); }
    if (L.steth) { ctx.strokeStyle = '#37474f'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-6, top + 3); ctx.quadraticCurveTo(-8, top + 22, 0, top + 24); ctx.quadraticCurveTo(8, top + 22, 6, top + 3); ctx.stroke(); ctx.fillStyle = '#90a4ae'; ctx.beginPath(); ctx.arc(0, top + 24.5, 2.4, 0, 7); ctx.fill(); }
    if (L.batik) { ctx.fillStyle = 'rgba(255,255,255,.28)'; for (let i = -9; i < 10; i += 6) for (let j = top + 6; j < top + 24; j += 6) { ctx.beginPath(); ctx.arc(i, j, 1.6, 0, 7); ctx.fill(); } }
    if (L.tie) { ctx.fillStyle = L.tie; ctx.beginPath(); ctx.moveTo(-2.5, top + 4); ctx.lineTo(2.5, top + 4); ctx.lineTo(3, top + 18); ctx.lineTo(0, top + 21); ctx.lineTo(-3, top + 18); ctx.closePath(); ctx.fill(); }
    if (L.school) { ctx.fillStyle = '#c62828'; ctx.fillRect(-12, top + 22, 24, 4); }
    if (L.hoodie) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-3, top + 4); ctx.lineTo(-3, top + 12); ctx.moveTo(3, top + 4); ctx.lineTo(3, top + 12); ctx.stroke(); rr(ctx, -7, top + 15, 14, 6, 2, shade(L.shirt, 0.78)); }
    if (L.pregnant) { ctx.fillStyle = shade(L.shirt, 1.08); ctx.beginPath(); ctx.ellipse(0, top + 22, 12, 10, 0, 0, Math.PI * 2); ctx.fill(); }
    if (L.bag) { rr(ctx, 9, top + 6, 7, 16, 2, L.bag); }
    if (L.sash) { ctx.save(); ctx.beginPath(); ctx.roundRect(-12, top + 2, 24, 25, 7); ctx.clip(); ctx.strokeStyle = L.sash; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-12, top + 2); ctx.lineTo(12, top + 26); ctx.stroke(); ctx.restore(); }
    if (L.tag) { rr(ctx, 3, top + 7, 7, 4, 1, '#ffffff'); }
    if (L.mop) { ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-16, top + 10); ctx.lineTo(-24 + sw * 3, -2); ctx.stroke(); rr(ctx, -32 + sw * 3, -5, 16, 5, 2, '#90caf9'); }
    // lengan
    const armCol = L.coat ? '#ffffff' : L.shirt;
    if (L.baby) {
      rr(ctx, -15, top + 5, 6, 15, 3, armCol); rr(ctx, 9, top + 5, 6, 15, 3, armCol);
      ctx.fillStyle = L.baby; ctx.beginPath(); ctx.ellipse(0, top + 18, 12, 7, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = L.skin; ctx.beginPath(); ctx.arc(-7, top + 15, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#333'; ctx.fillRect(-8.5, top + 14, 1.2, 1.2); ctx.fillRect(-5.8, top + 14, 1.2, 1.2);
      rr(ctx, -14, top + 17, 6, 5, 2, L.skin); rr(ctx, 8, top + 17, 6, 5, 2, L.skin);
    } else {
      ctx.save(); ctx.translate(-13, top + 5); ctx.rotate(-sw * 0.35); rr(ctx, -3, 0, 6, 19, 3, armCol); rr(ctx, -3, 17, 6, 5, 3, L.skin); ctx.restore();
      ctx.save(); ctx.translate(13, top + 5); ctx.rotate(opts.reach ? -2.5 : sw * 0.35); rr(ctx, -3, 0, 6, 19, 3, armCol); rr(ctx, -3, 17, 6, 5, 3, L.skin); ctx.restore();
    }
    if (opts.basket) { // keranjang belanja merah dengan isi
      const bx = -24, by = top + 16;
      opts.basket.slice(0, 5).forEach((c, i) => rr(ctx, bx + 2 + i * 3.5, by - 6 - (i % 2) * 2, 5, 8, 1, c));
      ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 20, by); ctx.lineTo(bx + 17, by + 11); ctx.lineTo(bx + 3, by + 11); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b71c1c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx + 10, by, 7, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(bx + 4, by + 3, 12, 1.5); ctx.fillRect(bx + 5, by + 7, 10, 1.5);
    }
    // leher + kepala
    const hy = top - 9;
    rr(ctx, -3.5, top - 2, 7, 6, 2, L.skin);
    if (L.hijab) {
      ctx.fillStyle = L.hijab; ctx.beginPath(); ctx.moveTo(-14, top + 12); ctx.quadraticCurveTo(0, top + 20, 14, top + 12); ctx.lineTo(10, hy); ctx.lineTo(-10, hy); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, hy, 12.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = L.skin; ctx.beginPath(); ctx.ellipse(0, hy + 2, 7.5, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      if (L.hairStyle === 'long') { rr(ctx, -11, hy - 6, 22, 24, 8, L.hair); }
      ctx.fillStyle = L.skin; ctx.beginPath(); ctx.arc(0, hy, 10.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = L.skin; ctx.beginPath(); ctx.arc(-10.5, hy + 1, 2.5, 0, 7); ctx.arc(10.5, hy + 1, 2.5, 0, 7); ctx.fill();
      ctx.fillStyle = L.hair;
      if (L.hairStyle === 'short' || L.hairStyle === 'long') { ctx.beginPath(); ctx.arc(0, hy - 1, 11, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(10, hy - 3); ctx.quadraticCurveTo(0, hy - 7, -10, hy - 3); ctx.fill(); }
      if (L.hairStyle === 'spiky') { ctx.beginPath(); ctx.moveTo(-11, hy - 2); for (let i = 0; i <= 6; i++) ctx.lineTo(-11 + i * 3.7, hy - (i % 2 ? 14 : 8)); ctx.lineTo(11, hy - 2); ctx.closePath(); ctx.fill(); }
      if (L.hairStyle === 'bun') { ctx.beginPath(); ctx.arc(0, hy - 1, 11, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, hy - 12, 5, 0, 7); ctx.fill(); }
      if (L.hairStyle === 'bald') { ctx.beginPath(); ctx.arc(-9, hy, 3, 0, 7); ctx.arc(9, hy, 3, 0, 7); ctx.fill(); }
      if (L.peci) { rr(ctx, -10, hy - 13, 20, 8, 2, '#212121'); }
      if (L.cap) { rr(ctx, -11, hy - 12, 22, 7, 4, L.cap); rr(ctx, -2, hy - 7, 15, 3, 2, shade(L.cap, 0.8)); }
    }
    // wajah
    ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(-3.5, hy + 1, 1.4, 0, 7); ctx.arc(3.5, hy + 1, 1.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8d4b3b'; ctx.lineWidth = 1.2; ctx.beginPath();
    if (opts.mood === 'sad' || opts.mood === 'angry') ctx.arc(0, hy + 8, 3, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(0, hy + 4, 3, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,120,.25)'; ctx.beginPath(); ctx.arc(-6, hy + 4, 2, 0, 7); ctx.arc(6, hy + 4, 2, 0, 7); ctx.fill();
    if (L.glasses) { ctx.strokeStyle = '#333'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(-3.7, hy + 1, 3, 0, 7); ctx.moveTo(6.7, hy + 1); ctx.arc(3.7, hy + 1, 3, 0, 7); ctx.moveTo(-0.7, hy + 1); ctx.lineTo(0.7, hy + 1); ctx.stroke(); }
    if (opts.mood === 'angry') { ctx.strokeStyle = '#333'; ctx.beginPath(); ctx.moveTo(-6, hy - 3); ctx.lineTo(-2, hy - 1.5); ctx.moveTo(6, hy - 3); ctx.lineTo(2, hy - 1.5); ctx.stroke(); }
    ctx.restore();
  }
  return { make, random, draw, HEIGHT: 70 };
})();

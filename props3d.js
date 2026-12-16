// Apotek Sehat Mart v5.16 — prop 3D (rak, gondola, meja, pintu, tanaman, produk) hasil render Blender (dibuat sendiri, CC0).
// Atlas dimuat SETELAH halaman tampil (lazy). Sebelum siap, layout2.js menggambar versi datar sederhana.
(() => {
  if (window.Props3D) return;
  const VER = (document.querySelector('script[src*="props3d.js"]') || {}).src || '';
  const Q = (VER.match(/\?v=[^&]+/) || [''])[0];
  const P = { state: 'idle', meta: null, img: null, mask: null, tint: new Map(), alpha: {} };
  // v5.16.1: tiap jenis kemasan punya bentuk 3D sendiri (tidak lagi kotak yang cuma beda warna)
  const SHAPE = { box: 'box', flatbox: 'flatbox', blister: 'blister', device: 'device', toy: 'toy', brush: 'brush', bottle: 'bottle', dropper: 'dropper', tube: 'tube', inhaler: 'inhaler', jar: 'jar', tin: 'tin',
    pack: 'pouch', pouch: 'pouch', sachet: 'sachet', key: 'key', pet: 'drink', drink: 'drink', carton: 'carton', pump: 'pump', spray: 'spray', multipack: 'multipack', cane: 'cane', bird: 'bird' };
  // bentuk per produk: jenis gambar lama + nama produk → kemasan yang masuk akal
  const SPR = [['semprot|spray', 'spray'], ['tetes|serum|essence', 'dropper'], ['mist', 'spray'], ['sampon|sampo|losion|sanitizer|kondisioner', 'pump'], ['popok', 'multipack'],
    ['susu|oatmilk|kedelai', 'carton'], ['minuman kaleng|soda', 'tin'], ['masker(?!kain)|plester|tisu|kasa', 'flatbox'], ['yakult', 'multipack'], ['eskrim|es lilin|mochi', 'jar']];
  const CATSHAPE = { eskrim: { jar: 'jar', pack: 'pouch', box: 'flatbox' }, susuyog: { jar: 'jar' } };
  function shapeOf(p) {
    const L = (window.GAME_DATA && window.GAME_DATA.looks && window.GAME_DATA.looks[p.id]) || ['box'], k = L[0], t = (p.id + ' ' + (p.name || '')).toLowerCase();
    const cs = CATSHAPE[p.cat]; if (cs && cs[k]) return cs[k];
    if (k === 'bottle' || k === 'box' || k === 'pack' || k === 'jar') for (const [re, sh] of SPR) { if (new RegExp(re).test(t)) { if (sh === 'carton' && k === 'jar') continue; if (sh === 'dropper' && k !== 'bottle') continue; if (sh === 'pump' && k !== 'bottle' && k !== 'tube') continue; if (sh === 'spray' && k !== 'bottle') continue; return sh; } }
    return SHAPE[k] ? k : 'box';
  }
  function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
  function load() {
    if (P.state !== 'idle') return; P.state = 'loading';
    Promise.all([fetch('sprites3d/props3d.json' + Q).then(r => { if (!r.ok) throw new Error('meta'); return r.json(); }), loadImg('sprites3d/props3d.png' + Q), loadImg('sprites3d/props3d_mask.png' + Q)])
      .then(([m, a, k]) => { P.meta = m; P.img = a; P.mask = k; P.state = 'ready'; try { window.dispatchEvent(new Event('props3d-ready')); } catch (e) {} })
      .catch(e => { P.state = 'fail'; console.warn('props3d: atlas gagal dimuat, pakai gambar datar', e && e.message); });
  }
  // muat setelah first paint (tidak berebut jaringan dengan pembukaan game)
  // rIC diberi batas waktu: di HP layar tajam (DPR 2-3) loop game jarang idle sehingga rIC tanpa timeout bisa tidak pernah jalan
  const later = () => setTimeout(() => window.requestIdleCallback ? requestIdleCallback(load, { timeout: 1500 }) : load(), 400);
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
  setTimeout(load, 8000); // pengaman bila event load tertahan
  const sp = n => P.meta && P.meta.sprites[n];
  // gambar sprite: (x, y) = titik jangkar dunia (depan-kiri-bawah, di lantai)
  function draw(g, n, x, y, o) {
    const s = sp(n); if (!s || P.state !== 'ready') return false; const k = s.s;
    if (o && o.alpha != null) { const a = g.globalAlpha; g.globalAlpha = a * o.alpha; g.drawImage(P.img, s.x, s.y, s.w, s.h, x - s.ax / k, y - s.ay / k, s.w / k, s.h / k); g.globalAlpha = a; }
    else g.drawImage(P.img, s.x, s.y, s.w, s.h, x - s.ax / k, y - s.ay / k, s.w / k, s.h / k);
    return true;
  }
  // titik bantu (mis. permukaan rak) dalam koordinat dunia
  function pt(n, key, x, y) { const s = sp(n); if (!s || !s.pts || !s.pts[key]) return null; const k = s.s, p = s.pts[key]; return { x: x - s.ax / k + p[0] / k, y: y - s.ay / k + p[1] / k }; }
  function size(n) { const s = sp(n); return s ? { w: s.w / s.s, h: s.h / s.s, ax: s.ax / s.s, ay: s.ay / s.s } : null; }
  function alphaMask(shape) { // masker abu-abu → kanvas alpha
    if (P.alpha[shape]) return P.alpha[shape]; const s = sp('p_' + shape); if (!s) return null;
    const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(P.mask, s.x, s.y - P.meta.mask_y0, s.w, s.h, 0, 0, s.w, s.h); const d = g.getImageData(0, 0, s.w, s.h), a = d.data;
    for (let i = 0; i < a.length; i += 4) { a[i + 3] = a[i]; a[i] = a[i + 1] = a[i + 2] = 255; }
    g.putImageData(d, 0, 0); return (P.alpha[shape] = c);
  }
  function tinted(shape, color) {
    const id = shape + '|' + color; let c = P.tint.get(id); if (c) return c;
    const s = sp('p_' + shape); if (!s) return null; const m = alphaMask(shape);
    c = document.createElement('canvas'); c.width = s.w; c.height = s.h; const g = c.getContext('2d');
    g.drawImage(P.img, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);
    const t = document.createElement('canvas'); t.width = s.w; t.height = s.h; const tg = t.getContext('2d');
    tg.fillStyle = color; tg.fillRect(0, 0, s.w, s.h); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(m, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.drawImage(t, 0, 0); g.drawImage(t, 0, 0); g.globalCompositeOperation = 'destination-in'; // v5.16.1: warna produk lebih pekat g.drawImage(P.img, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);
    if (P.tint.size > 400) P.tint.clear(); P.tint.set(id, c); return c;
  }
  // produk 3D: (x, y) = tengah-bawah di permukaan rak; sc = skala tampilan
  function prod(g, kind, color, x, y, sc) {
    if (P.state !== 'ready') return false; const shape = SHAPE[kind] || 'box', s = sp('p_' + shape); if (!s) return false;
    const c = tinted(shape, color || '#90a4ae'); if (!c) return false; const k = s.s / (sc || 1);
    g.drawImage(c, x - s.ax / k, y - s.ay / k, s.w / k, s.h / k); return true;
  }
  function prodW(kind, sc) { const s = sp('p_' + (SHAPE[kind] || 'box')); return s ? s.w / s.s * (sc || 1) : 8; }
  window.Props3D = { get ready() { return P.state === 'ready'; }, get state() { return P.state; }, load, draw, pt, size, prod, prodW, SHAPE, shapeOf };
})();

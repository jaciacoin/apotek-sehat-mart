// Karakter 3D: sprite hasil render model 3D (Kenney "Animated Characters 1", CC0) di-tint di browser.
// Membungkus People.draw dari people.js. Kalau sprite belum termuat / gagal, otomatis pakai gambar Canvas lama.
(() => {
  const P = window.People; if (!P || P.__3d) return;
  const orig = P.draw;
  const VER = (document.querySelector('script[src*="people3d.js"]') || {}).src || '';
  const Q = (VER.match(/\?v=[^&]+/) || [''])[0];
  const S = { state: 'idle', meta: null, base: null, mask: null, W: 0, H: 0 };
  const cache = new Map(); const CACHE_MAX = 64;
  let off = false; try { off = localStorage.getItem('asm_3d_off') === '1'; } catch (e) {}

  function hex(c, d) { if (!c || typeof c !== 'string') return d; if (c[0] === '#' && c.length === 7) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; } const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/); return m ? [+m[1], +m[2], +m[3]] : d; }
  function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
  function pixels(img) { const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return g.getImageData(0, 0, c.width, c.height); }
  function load() {
    if (S.state !== 'idle' || off) return; S.state = 'loading';
    Promise.all([fetch('sprites3d/people3d_meta.json' + Q).then(r => { if (!r.ok) throw new Error('meta'); return r.json(); }),
      loadImg('sprites3d/people3d.png' + Q), loadImg('sprites3d/people3d_mask.png' + Q)])
      .then(([meta, b, m]) => { S.meta = meta; S.base = pixels(b); S.mask = pixels(m); S.W = S.base.width; S.H = S.base.height; S.state = 'ready'; })
      .catch(e => { S.state = 'fail'; console.warn('people3d: sprite gagal dimuat, pakai gambar lama', e && e.message); });
  }

  function keyOf(L) {
    const t = L.type, hij = !!L.hijab, hs = L.hairStyle;
    const longish = hs === 'long' || hs === 'bun';
    switch (t) {
      case 'ibu_hijab': return 'ibu_hijab';
      case 'bapak_kantor': return 'bapak_kantor';
      case 'mahasiswa': return hs === 'long' ? 'mahasiswa_long' : 'mahasiswa_short';
      case 'pemuda': return 'pemuda';
      case 'nenek': return hij ? 'nenek_hijab' : 'nenek_bun';
      case 'kakek': return L.peci ? 'kakek_peci' : 'kakek_short';
      case 'ibu_bayi': return hij ? 'ibu_bayi_hijab' : 'ibu_bayi_long';
      case 'hamil': return hij ? 'hamil_hijab' : 'hamil_long';
      case 'anak': return hs === 'long' ? 'anak_long' : 'anak_short';
      case 'apoteker': return hij ? 'apoteker_hijab' : longish ? 'apoteker_long' : 'apoteker_short';
      case 'pendamping': return hij ? 'pendamping_hijab' : longish ? 'pendamping_long' : 'pendamping_short';
      case 'kasir': return hij ? 'kasir_hijab' : longish ? 'kasir_long' : 'kasir_short';
      case 'spg': return hij ? 'spg_hijab' : 'spg_long';
      case 'cleaner': return 'cleaner';
    }
    return null;
  }

  // satu kanvas per kombinasi (sheet + warna baju/celana/hijab), di-cache (LRU kecil)
  function tinted(k, sh, L) {
    const cr = hex(L.shirt, [200, 200, 200]), cg = hex(sh.g === 'baby' ? L.baby : L.pants, [60, 70, 80]), cb = hex(L.hijab, [220, 220, 220]);
    const id = k + '|' + cr + '|' + cg + '|' + cb;
    let c = cache.get(id); if (c) { cache.delete(id); cache.set(id, c); return c; }
    const y0 = sh.y, h = sh.mood ? sh.mood.y + sh.mood.h - sh.y : sh.ch, w = S.W, REF = S.meta.ref || 225;
    const out = new ImageData(w, h), o = out.data, b = S.base.data, m = S.mask.data, cols = [cr, cg, cb];
    for (let i = 0, j = y0 * w * 4, n = w * h * 4; i < n; i += 4, j += 4) {
      const a = b[j + 3]; if (!a) continue;
      let r = b[j], g = b[j + 1], bl = b[j + 2];
      const wr = m[j] / 255, wg = m[j + 1] / 255, wb = m[j + 2] / 255, ws = wr + wg + wb;
      if (ws > 0.04) {
        const k0 = Math.max(0, 1 - ws); let nr = r * k0, ng = g * k0, nb = bl * k0; const ww = [wr, wg, wb];
        for (let q = 0; q < 3; q++) { const wq = ww[q]; if (wq <= 0) continue; const cc = cols[q]; nr += wq * Math.min(255, r * cc[0] / REF); ng += wq * Math.min(255, g * cc[1] / REF); nb += wq * Math.min(255, bl * cc[2] / REF); }
        r = nr; g = ng; bl = nb;
      }
      o[i] = r; o[i + 1] = g; o[i + 2] = bl; o[i + 3] = a;
    }
    c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(out, 0, 0);
    cache.set(id, c); if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
    return c;
  }

  // v5.14.1: pewarnaan berat dikerjakan bertahap (≤1 kombinasi per ~frame) di latar; selama belum siap pakai gambar lama
  const queue = new Map(); let qT = 0;
  function pump() { qT = 0; const t0 = performance.now(); while (queue.size && performance.now() - t0 < 8) { const [id, a] = queue.entries().next().value; queue.delete(id); if (!cache.has(id)) { try { tinted(a[0], a[1], a[2]); } catch (e) {} } } if (queue.size) qT = setTimeout(pump, 16); }
  function tintedOrQueue(k, sh, L) {
    const id = k + '|' + hex(L.shirt, [200, 200, 200]) + '|' + hex(sh.g === 'baby' ? L.baby : L.pants, [60, 70, 80]) + '|' + hex(L.hijab, [220, 220, 220]);
    if (cache.has(id)) return tinted(k, sh, L);
    if (!queue.has(id) && queue.size < 64) queue.set(id, [k, sh, { shirt: L.shirt, pants: L.pants, baby: L.baby, hijab: L.hijab }]);
    if (!qT) qT = setTimeout(pump, 16); return null;
  }
  // v5.14.1: sprite 3D baru dimuat setelah game tampil & bisa dimainkan (tidak berebut CPU/jaringan saat app dibuka)
  let schT = 0;
  function schedule() { if (schT || S.state !== 'idle' || off) return; schT = setTimeout(() => { const go = () => load(); if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 }); else go(); }, 1500); }
  function rr(ctx, x, y, w, h, r, fill) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); }
  const TAU = Math.PI * 2;
  P.draw = function (ctx, L, x, y, phase = 0, moving = false, opts = {}) {
    if (S.state === 'idle') schedule();
    if (off || S.state !== 'ready' || !L || opts.noLegs) return orig.apply(this, arguments);
    const k = keyOf(L), sh = k && S.meta.sheets[k];
    if (!sh) return orig.apply(this, arguments);
    let cv; try { cv = tintedOrQueue(k, sh, L); } catch (e) { cv = null; } if (!cv) return orig.apply(this, arguments);
    const s = (L.scale || 1) * (opts.size || 1) / (sh.bs || 1);
    let f = 0;
    if (moving) { const t = ((phase / TAU) % 1 + 1) % 1; f = 1 + (Math.floor(t * 6) % 6); }
    else if (opts.reach) f = 7;
    const K = S.meta.k || 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 0, 15 * (sh.bs || 1), 5 * (sh.bs || 1), 0, 0, TAU); ctx.fill(); // bayangan seperti versi lama
    ctx.save(); ctx.scale(1 / K, 1 / K); // atlas digambar K× lebih tajam (layar 2×)
    ctx.drawImage(cv, f * sh.cw, 0, sh.cw, sh.ch, -sh.ax, -sh.ay, sh.cw, sh.ch);
    const md = opts.mood === 'sad' ? 0 : opts.mood === 'angry' ? 1 : -1;
    if (md >= 0 && sh.mood && f < 7) { const M = sh.mood, ci = md * 7 + f; ctx.drawImage(cv, ci * (M.sx || M.w), M.y - sh.y, M.w, M.h, -sh.ax + M.x, -sh.ay + M.hy, M.w, M.h); }
    ctx.restore();
    if (opts.basket) { // keranjang belanja (sama dengan versi Canvas), dipegang di sisi kiri
      const b = sh.bs || 1, bx = -24 * b, by = -32 * b;
      ctx.save(); ctx.scale(b, b); const X = bx / b, Y = by / b;
      opts.basket.slice(0, 5).forEach((c, i) => rr(ctx, X + 2 + i * 3.5, Y - 6 - (i % 2) * 2, 5, 8, 1, c));
      ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + 20, Y); ctx.lineTo(X + 17, Y + 11); ctx.lineTo(X + 3, Y + 11); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b71c1c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X + 10, Y, 7, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(X + 4, Y + 3, 12, 1.5); ctx.fillRect(X + 5, Y + 7, 10, 1.5);
      ctx.restore();
    }
    ctx.restore();
  };
  P.__3d = { state: () => S.state, keyOf, cacheSize: () => cache.size, off: (v) => { off = !!v; try { localStorage.setItem('asm_3d_off', v ? '1' : '0'); } catch (e) {} } };
  if (document.readyState === 'complete') schedule(); else window.addEventListener('load', schedule);
})();

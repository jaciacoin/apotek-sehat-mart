// Ilustrasi produk digambar dengan Canvas (konsisten di semua HP, tanpa emoji/aset luar).
window.Art = (() => {
  function shade(hex, f) { const n = parseInt(hex.slice(1), 16); const c = v => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; }
  function rr(g, x, y, w, h, r, fill) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); }
  // (x, yb) = tengah-bawah; s = tinggi
  function product(g, shape, color, x, yb, s) {
    const dark = shade(color, 0.72), light = shade(color, 1.18);
    switch (shape) {
      case 'box': { const w = s * 0.72, h = s; rr(g, x - w / 2, yb - h, w, h, s * 0.06, color); g.fillStyle = dark; g.fillRect(x + w / 2 - w * 0.18, yb - h, w * 0.18, h); rr(g, x - w / 2 + w * 0.1, yb - h * 0.62, w * 0.62, h * 0.26, 1, '#ffffff'); g.fillStyle = dark; g.fillRect(x - w / 2 + w * 0.16, yb - h * 0.53, w * 0.4, h * 0.07); g.fillStyle = light; g.fillRect(x - w / 2, yb - h, w, h * 0.12); break; }
      case 'blister': { const w = s * 1.0, h = s * 0.62; rr(g, x - w / 2, yb - h, w, h, s * 0.06, '#cfd8dc'); g.fillStyle = color; g.fillRect(x - w / 2, yb - h, w, h * 0.22); g.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.ellipse(x - w * 0.33 + i * w * 0.22, yb - h * 0.55 + j * h * 0.28, w * 0.07, h * 0.1, 0, 0, 7); g.fill(); } break; }
      case 'bottle': { const w = s * 0.56, h = s * 0.74; rr(g, x - w / 2, yb - h, w, h, s * 0.12, color); g.fillStyle = dark; g.fillRect(x + w * 0.22, yb - h + 2, w * 0.12, h - 4); rr(g, x - w * 0.22, yb - s * 0.86, w * 0.44, s * 0.14, 1, shade(color, 0.9)); rr(g, x - w * 0.3, yb - s, w * 0.6, s * 0.16, s * 0.04, '#37474f'); rr(g, x - w / 2 + 1, yb - h * 0.66, w - 2, h * 0.36, 1, '#ffffff'); g.fillStyle = dark; g.fillRect(x - w * 0.3, yb - h * 0.52, w * 0.5, h * 0.08); break; }
      case 'pet': { const w = s * 0.4; g.fillStyle = color; g.globalAlpha *= 0.85; rr(g, x - w / 2, yb - s * 0.8, w, s * 0.8, w * 0.35, color); g.globalAlpha /= 0.85; g.beginPath(); g.moveTo(x - w / 2, yb - s * 0.72); g.lineTo(x - w * 0.18, yb - s * 0.9); g.lineTo(x + w * 0.18, yb - s * 0.9); g.lineTo(x + w / 2, yb - s * 0.72); g.fill(); rr(g, x - w * 0.2, yb - s, w * 0.4, s * 0.12, 1, '#1565c0'); rr(g, x - w / 2, yb - s * 0.55, w, s * 0.2, 0, '#ffffff'); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - w * 0.32, yb - s * 0.78, w * 0.12, s * 0.6); break; }
      case 'jar': { const w = s * 0.8, h = s * 0.78; rr(g, x - w / 2, yb - h, w, h, s * 0.16, color); rr(g, x - w * 0.46, yb - s, w * 0.92, s * 0.22, s * 0.05, '#5d4037'); rr(g, x - w * 0.36, yb - h * 0.68, w * 0.72, h * 0.38, 2, '#fff8e1'); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - w * 0.38, yb - h + 3, w * 0.1, h - 8); break; }
      case 'tube': { const w = s * 0.46; g.fillStyle = color; g.beginPath(); g.moveTo(x - w * 0.6, yb - s); g.lineTo(x + w * 0.6, yb - s); g.lineTo(x + w * 0.42, yb - s * 0.2); g.lineTo(x - w * 0.42, yb - s * 0.2); g.closePath(); g.fill(); g.fillStyle = shade(color, 0.85); g.fillRect(x - w * 0.6, yb - s, w * 1.2, s * 0.08); rr(g, x - w * 0.3, yb - s * 0.22, w * 0.6, s * 0.22, 2, '#eceff1'); rr(g, x - w * 0.36, yb - s * 0.72, w * 0.72, s * 0.24, 1, '#ffffff'); break; }
      case 'sachet': { const w = s * 0.7, h = s * 0.86; rr(g, x - w / 2, yb - h, w, h, s * 0.08, color); g.fillStyle = light; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(x - w / 2 + i * w / 6, yb - h - (i % 2 ? 2 : 0)); g.lineTo(x + w / 2, yb - h + 3); g.lineTo(x - w / 2, yb - h + 3); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, yb - h * 0.48, w * 0.22, 0, 7); g.fill(); g.fillStyle = color; g.fillRect(x - w * 0.04, yb - h * 0.62, w * 0.08, h * 0.28); g.fillRect(x - w * 0.14, yb - h * 0.52, w * 0.28, h * 0.08); break; }
      case 'pack': { const w = s * 0.76, h = s * 0.9; g.fillStyle = color; g.beginPath(); g.moveTo(x - w * 0.42, yb - h); g.lineTo(x + w * 0.42, yb - h); g.lineTo(x + w / 2, yb); g.lineTo(x - w / 2, yb); g.closePath(); g.fill(); g.fillStyle = dark; g.fillRect(x - w * 0.42, yb - h, w * 0.84, h * 0.12); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(x, yb - h * 0.45, w * 0.24, h * 0.18, 0, 0, 7); g.fill(); break; }
      case 'device': { const w = s * 0.62, h = s * 0.92; rr(g, x - w / 2, yb - h, w, h, s * 0.1, color); rr(g, x - w * 0.36, yb - h * 0.86, w * 0.72, h * 0.34, 2, '#263238'); g.fillStyle = '#69f0ae'; g.fillRect(x - w * 0.26, yb - h * 0.74, w * 0.52, h * 0.1); g.fillStyle = shade(color, 0.7); g.beginPath(); g.arc(x, yb - h * 0.3, w * 0.14, 0, 7); g.fill(); break; }
      case 'inhaler': { rr(g, x - s * 0.18, yb - s, s * 0.36, s * 0.72, s * 0.08, color); rr(g, x - s * 0.18, yb - s * 0.4, s * 0.62, s * 0.3, s * 0.08, shade(color, 0.8)); rr(g, x - s * 0.12, yb - s * 1.02, s * 0.24, s * 0.12, 2, '#eceff1'); break; }
      case 'key': { g.strokeStyle = '#9e9e9e'; g.lineWidth = Math.max(1, s * 0.06); g.beginPath(); g.arc(x, yb - s * 0.82, s * 0.14, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, yb - s * 0.68); g.lineTo(x, yb - s * 0.56); g.stroke(); rr(g, x - s * 0.18, yb - s * 0.58, s * 0.36, s * 0.56, s * 0.18, color); g.fillStyle = shade(color, 0.7); g.fillRect(x - s * 0.18, yb - s * 0.3, s * 0.36, s * 0.04); if (color === '#ffffff') { g.strokeStyle = '#90a4ae'; g.lineWidth = 1; g.strokeRect(x - s * 0.18, yb - s * 0.58, s * 0.36, s * 0.56); } break; }
      default: rr(g, x - s * 0.35, yb - s, s * 0.7, s, 2, color);
    }
  }
  const cache = {};
  function cardImage(id, bg) {
    if (cache[id]) return cache[id];
    const L = window.GAME_DATA.looks[id] || ['box', '#90a4ae'];
    const c = document.createElement('canvas'); c.width = 240; c.height = 150; const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 150); grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, bg || '#e8f5f0'); g.fillStyle = grd; g.fillRect(0, 0, 240, 150);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(120, 132, 60, 10, 0, 0, 7); g.fill();
    product(g, L[0], L[1], 120, 132, 112);
    return (cache[id] = c.toDataURL());
  }
  return { product, cardImage, shade };
})();

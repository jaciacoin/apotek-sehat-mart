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
      case 'brush': { g.save(); g.translate(x, yb); g.rotate(-0.25); rr(g, -s * 0.06, -s, s * 0.12, s * 0.95, s * 0.05, color); rr(g, -s * 0.09, -s * 1.0, s * 0.18, s * 0.22, s * 0.03, '#ffffff'); g.fillStyle = shade(color, 0.7); for (let i = 0; i < 4; i++) g.fillRect(-s * 0.08 + i * s * 0.045, -s * 1.04, s * 0.025, s * 0.06); g.restore(); break; }
      case 'toy': { const w = s * 0.8, h = s * 0.8; rr(g, x - w / 2, yb - h, w, h, s * 0.08, color); g.fillStyle = '#ffffff'; g.fillRect(x - w / 2 + w * 0.1, yb - h + h * 0.12, w * 0.8, h * 0.4); [['#e53935', -0.22], ['#1e88e5', 0], ['#fdd835', 0.22]].forEach(([c, o]) => rr(g, x + o * w - s * 0.09, yb - h + h * 0.2, s * 0.18, s * 0.18, s * 0.03, c)); g.fillStyle = shade(color, 0.7); g.fillRect(x - w / 2, yb - h * 0.25, w, h * 0.08); break; }
      case 'cane': { g.strokeStyle = color; g.lineWidth = Math.max(1.5, s * 0.09); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, yb); g.lineTo(x, yb - s * 0.78); g.arc(x - s * 0.14, yb - s * 0.78, s * 0.14, 0, Math.PI, true); g.stroke(); g.fillStyle = '#212121'; g.fillRect(x - s * 0.05, yb - s * 0.08, s * 0.1, s * 0.08); g.lineCap = 'butt'; break; }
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
  // ---- v5: bingkai & logo eksklusif pemain (digambar, tanpa aset luar) ----
  function star(g, x, y, r1, r2, n, rot = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
  function logo(g, id, x, y, r) {
    const L = (window.GAME_DATA.logos || []).find(l => l.id === id), c = L ? L.color : '#0b7a5a';
    g.save(); g.lineJoin = 'round';
    switch (id) {
      case 'kapsul': g.translate(x, y); g.rotate(-0.6); rr(g, -r * 0.7, -r * 0.3, r * 1.4, r * 0.6, r * 0.3, '#ffffff'); g.beginPath(); g.roundRect(-r * 0.7, -r * 0.3, r * 0.7, r * 0.6, [r * 0.3, 0, 0, r * 0.3]); g.fillStyle = c; g.fill(); break;
      case 'daun': g.fillStyle = c; g.beginPath(); g.moveTo(x - r * 0.6, y + r * 0.6); g.quadraticCurveTo(x - r * 0.7, y - r * 0.7, x + r * 0.7, y - r * 0.7); g.quadraticCurveTo(x + r * 0.6, y + r * 0.6, x - r * 0.6, y + r * 0.6); g.fill(); g.strokeStyle = '#e8f5e9'; g.lineWidth = r * 0.08; g.beginPath(); g.moveTo(x - r * 0.55, y + r * 0.55); g.lineTo(x + r * 0.5, y - r * 0.5); g.stroke(); break;
      case 'hati': g.fillStyle = c; g.beginPath(); g.moveTo(x, y + r * 0.7); g.bezierCurveTo(x - r * 1.1, y - r * 0.1, x - r * 0.5, y - r * 0.9, x, y - r * 0.35); g.bezierCurveTo(x + r * 0.5, y - r * 0.9, x + r * 1.1, y - r * 0.1, x, y + r * 0.7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = r * 0.1; g.beginPath(); g.moveTo(x - r * 0.45, y); g.lineTo(x - r * 0.15, y); g.lineTo(x, y - r * 0.25); g.lineTo(x + r * 0.15, y + r * 0.2); g.lineTo(x + r * 0.45, y); g.stroke(); break;
      case 'bintang': star(g, x, y, r * 0.8, r * 0.35, 5); g.fillStyle = c; g.fill(); g.strokeStyle = shade(c, 0.7); g.lineWidth = r * 0.06; g.stroke(); break;
      case 'mahkota': g.fillStyle = c; g.beginPath(); g.moveTo(x - r * 0.7, y + r * 0.45); g.lineTo(x - r * 0.75, y - r * 0.4); g.lineTo(x - r * 0.35, y); g.lineTo(x, y - r * 0.6); g.lineTo(x + r * 0.35, y); g.lineTo(x + r * 0.75, y - r * 0.4); g.lineTo(x + r * 0.7, y + r * 0.45); g.closePath(); g.fill(); g.fillStyle = '#e53935'; [-0.4, 0, 0.4].forEach(o => { g.beginPath(); g.arc(x + o * r, y + r * 0.22, r * 0.09, 0, 7); g.fill(); }); break;
      case 'petir': g.fillStyle = c; g.beginPath(); g.moveTo(x + r * 0.15, y - r * 0.8); g.lineTo(x - r * 0.45, y + r * 0.1); g.lineTo(x - r * 0.02, y + r * 0.1); g.lineTo(x - r * 0.2, y + r * 0.8); g.lineTo(x + r * 0.45, y - r * 0.15); g.lineTo(x + r * 0.03, y - r * 0.15); g.closePath(); g.fill(); g.strokeStyle = '#ff6f00'; g.lineWidth = r * 0.06; g.stroke(); break;
      case 'kupu': g.fillStyle = c; [[-1, -1], [1, -1]].forEach(([sx]) => { g.beginPath(); g.ellipse(x + sx * r * 0.38, y - r * 0.2, r * 0.38, r * 0.45, sx * 0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + sx * r * 0.3, y + r * 0.35, r * 0.26, r * 0.3, -sx * 0.4, 0, 7); g.fill(); }); g.fillStyle = '#4a148c'; rr(g, x - r * 0.06, y - r * 0.55, r * 0.12, r * 1.1, r * 0.06, '#4a148c'); break;
      case 'perisai': g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r * 0.8); g.lineTo(x + r * 0.65, y - r * 0.5); g.quadraticCurveTo(x + r * 0.6, y + r * 0.5, x, y + r * 0.85); g.quadraticCurveTo(x - r * 0.6, y + r * 0.5, x - r * 0.65, y - r * 0.5); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - r * 0.1, y - r * 0.45, r * 0.2, r * 0.8); g.fillRect(x - r * 0.38, y - r * 0.15, r * 0.76, r * 0.2); break;
      case 'lumpang': g.fillStyle = c; g.beginPath(); g.moveTo(x - r * 0.65, y - r * 0.05); g.lineTo(x + r * 0.65, y - r * 0.05); g.quadraticCurveTo(x + r * 0.55, y + r * 0.75, x, y + r * 0.75); g.quadraticCurveTo(x - r * 0.55, y + r * 0.75, x - r * 0.65, y - r * 0.05); g.fill(); g.save(); g.translate(x + r * 0.2, y - r * 0.3); g.rotate(0.6); rr(g, -r * 0.1, -r * 0.6, r * 0.2, r * 0.8, r * 0.1, shade(c, 1.3)); g.restore(); break;
      case 'roket': g.save(); g.translate(x, y); g.rotate(0.6); g.fillStyle = '#eceff1'; g.beginPath(); g.moveTo(0, -r * 0.85); g.quadraticCurveTo(r * 0.35, -r * 0.4, r * 0.25, r * 0.4); g.lineTo(-r * 0.25, r * 0.4); g.quadraticCurveTo(-r * 0.35, -r * 0.4, 0, -r * 0.85); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(-r * 0.25, r * 0.15); g.lineTo(-r * 0.5, r * 0.55); g.lineTo(-r * 0.22, r * 0.42); g.fill(); g.beginPath(); g.moveTo(r * 0.25, r * 0.15); g.lineTo(r * 0.5, r * 0.55); g.lineTo(r * 0.22, r * 0.42); g.fill(); g.fillStyle = '#29b6f6'; g.beginPath(); g.arc(0, -r * 0.25, r * 0.13, 0, 7); g.fill(); g.fillStyle = '#ffab00'; g.beginPath(); g.moveTo(-r * 0.15, r * 0.42); g.lineTo(0, r * 0.85); g.lineTo(r * 0.15, r * 0.42); g.fill(); g.restore(); break;
      default: g.fillStyle = '#fff'; g.fillRect(x - r * 0.14, y - r * 0.55, r * 0.28, r * 1.1); g.fillRect(x - r * 0.55, y - r * 0.14, r * 1.1, r * 0.28); // palang apotek (bawaan)
    }
    g.restore();
  }
  function frame(g, id, x, y, r) {
    const F = (window.GAME_DATA.frames || []).find(f => f.id === id);
    if (!F) { g.lineWidth = r * 0.12; g.strokeStyle = '#ffffff'; g.beginPath(); g.arc(x, y, r * 0.94, 0, 7); g.stroke(); return; }
    const gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, F.c1); gr.addColorStop(1, F.c2);
    g.save(); g.lineWidth = r * 0.2; g.strokeStyle = gr;
    if (F.style === 'rainbow') { ['#ff5252', '#ffab40', '#ffee58', '#69f0ae', '#40c4ff', '#7c4dff'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = r * 0.2; g.beginPath(); g.arc(x, y, r * 0.9, i * Math.PI / 3, (i + 1) * Math.PI / 3 + 0.02); g.stroke(); }); }
    else if (F.style === 'neon') { g.shadowColor = F.c1; g.shadowBlur = r * 0.5; g.beginPath(); g.arc(x, y, r * 0.9, 0, 7); g.stroke(); g.shadowColor = F.c2; g.strokeStyle = F.c2; g.lineWidth = r * 0.07; g.beginPath(); g.arc(x, y, r * 0.78, 0, 7); g.stroke(); }
    else { g.beginPath(); g.arc(x, y, r * 0.9, 0, 7); g.stroke(); }
    g.shadowBlur = 0;
    if (F.style === 'gem') { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.save(); g.translate(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); g.rotate(a); g.fillStyle = i % 2 ? F.c2 : '#ffffff'; g.beginPath(); g.moveTo(0, -r * 0.13); g.lineTo(r * 0.1, 0); g.lineTo(0, r * 0.13); g.lineTo(-r * 0.1, 0); g.fill(); g.restore(); } }
    if (F.style === 'batik') { g.fillStyle = '#fff3e0'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, r * 0.05, 0, 7); g.fill(); } g.strokeStyle = '#3e2723'; g.lineWidth = r * 0.03; g.beginPath(); g.arc(x, y, r * 0.99, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.stroke(); }
    if (F.style === 'petal') { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; g.fillStyle = i % 2 ? F.c1 : '#ffffff'; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92, r * 0.16, r * 0.1, a, 0, 7); g.fill(); } }
    if (F.style === 'flame') { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; g.fillStyle = i % 2 ? F.c1 : F.c2; g.save(); g.translate(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(-r * 0.09, 0); g.quadraticCurveTo(0, -r * 0.3, r * 0.09, 0); g.fill(); g.restore(); } }
    if (F.style === 'galaxy') { g.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) { const a = i * 2.39, d = r * (0.84 + (i % 3) * 0.06); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (i % 4 ? 0.025 : 0.05), 0, 7); g.fill(); } }
    if (F.style === 'crown') { g.fillStyle = F.c1; g.strokeStyle = F.c2; g.lineWidth = r * 0.04; const cy = y - r * 1.0; g.beginPath(); g.moveTo(x - r * 0.4, cy + r * 0.22); g.lineTo(x - r * 0.45, cy - r * 0.12); g.lineTo(x - r * 0.2, cy + r * 0.05); g.lineTo(x, cy - r * 0.22); g.lineTo(x + r * 0.2, cy + r * 0.05); g.lineTo(x + r * 0.45, cy - r * 0.12); g.lineTo(x + r * 0.4, cy + r * 0.22); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
  }
  function badge(g, x, y, r, frameId, logoId, bg) {
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); gr.addColorStop(0, shade(bg || '#0b7a5a', 1.25)); gr.addColorStop(1, bg || '#0b7a5a');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 0.86, 0, 7); g.fill();
    logo(g, logoId, x, y, r * 0.62); frame(g, frameId, x, y, r);
  }
  const bcache = {};
  function badgeImage(frameId, logoId, size = 96, bg) {
    const k = [frameId, logoId, size, bg].join('|'); if (bcache[k]) return bcache[k];
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
    badge(g, size / 2, size / 2 + (frameId === 'mahkota' ? size * 0.08 : 0), size * (frameId === 'mahkota' ? 0.36 : 0.44), frameId, logoId, bg);
    return (bcache[k] = c.toDataURL());
  }
  return { product, cardImage, shade, badge, badgeImage, logo, frame };
})();

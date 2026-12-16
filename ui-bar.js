// Apotek Sehat Mart v5.16 — BAR MENU BAWAH: semua tombol aksi dalam satu strip di bawah area toko (tidak menutupi lantai).
// Memakai dok lama (#dock59, data-d59 tetap ada untuk tutorial/badge) + tombol baru. HUD atas tetap ramping.
(() => {
  'use strict';
  const B = window.__L2B; if (!B || !window.L2) return;
  const $ = s => document.querySelector(s);
  const BTN = [ // urutan bar
    ['restok', '📦', 'Restok', null],
    ['toko', '🏪', 'Toko', () => B.openToko()],
    ['tim', '👥', 'Tim', () => B.openSPG()],
    ['misi', '🎯', 'Misi', () => B.openMissions57()],
    ['hq', '🏛️', 'Kantor', null],
    ['life', '🌴', 'Gaya Hidup', () => { const f = window.__lf513 && window.__lf513.openLife513; if (f) f(); }],
    ['lemari', '👔', 'Lemari', () => { const L = window.Life515; if (L && L.wardrobe) L.wardrobe(); }],
    ['topup', '💎', 'Top Up', null],
    ['menu', '☰', 'Menu', null]];
  function build() {
    const dock = $('#dock59'); if (!dock || dock.dataset.l2) return !!dock; dock.dataset.l2 = '1';
    const old = {}; dock.querySelectorAll('[data-d59]').forEach(b => old[b.dataset.d59] = b);
    BTN.forEach(([k, ic, nm, fn]) => {
      let b = old[k];
      if (!b) { b = document.createElement('button'); b.className = 'dk59 l2b ' + k; b.dataset.l2 = k; b.setAttribute('aria-label', nm); b.innerHTML = '<i></i><b></b><s class="bd59"></s>'; b.onclick = () => { try { B.SFX.click(); B.audio(); } catch (e) {} fn(); }; }
      b.querySelector('i').textContent = ic; b.querySelector('b').textContent = nm; dock.appendChild(b);
    });
    tick(); return true;
  }
  function badge(k, v, hot) { const b = $('#dock59 [data-l2="' + k + '"] .bd59'); if (!b) return; const t = v ? String(v) : ''; if (b.textContent !== t) b.textContent = t; b.classList.toggle('warn', !!hot); }
  function tick() {
    const on = document.body.classList.contains('l2');
    const lem = $('#dock59 [data-l2="lemari"]'); if (lem) lem.classList.toggle('hidden', !(window.Life515 && window.Life515.wardrobe));
    const ms = $('#ms513'); badge('misi', ms && ms.classList.contains('ready') ? '!' : '', false);
    const mb = $('#dock59 [data-l2="misi"]'); if (mb && ms) { const t = (ms.textContent || '').match(/(\d+\s*\/\s*\d+)/); const sub = t ? t[1].replace(/\s/g, '') : 'Misi'; const lb = mb.querySelector('b'), rd = ms.classList.contains('ready'), want = rd ? 'Ambil hadiah!' : (t ? 'Misi ' + sub : 'Misi'); if (lb.textContent !== want) lb.textContent = want; const tt = (ms.textContent || '').trim(); if (mb.title !== tt) mb.title = tt; }
    const ch = $('#ch515'); let gr = 0; try { gr = window.__lf513 && window.__lf513.gardenReady513 ? window.__lf513.gardenReady513() : 0; } catch (e) {}
    badge('life', ch && ch.classList.contains('ready') ? '!' : gr ? gr : '', false);
    document.body.classList.toggle('l2hasMs', !!(ms && !ms.classList.contains('hidden')));
    if (!on) return;
  }
  let tries = 0; const iv = setInterval(() => { if (build() || ++tries > 600) { clearInterval(iv); setInterval(tick, 700); } }, 100);
  window.L2UI = { build, tick };
})();

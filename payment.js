// ============================================================
// HOOK PEMBAYARAN (satu-satunya titik integrasi pembayaran)
// ------------------------------------------------------------
// Saat ini MODE DEMO: tidak ada pembayaran sungguhan, tidak ada SDK.
// Nanti untuk Midtrans / Xendit:
//   1. Buat backend (server) yang membuat transaksi (Midtrans Snap token / Xendit Invoice).
//   2. Di purchase(): panggil backend -> buka halaman bayar -> tunggu status SUKSES
//      yang diverifikasi SERVER (webhook), baru kembalikan { ok: true, diamonds }.
//   3. Jangan pernah menambah diamond hanya berdasarkan klien (mudah dicurangi).
// ============================================================
window.Payment = {
  DEMO_MODE: true,
  async purchase(pkg) {
    if (this.DEMO_MODE) {
      return { ok: true, demo: true, diamonds: pkg.diamonds, coins: pkg.coins || 0 };
    }
    // TODO: integrasi Midtrans/Xendit di sini.
    throw new Error('Pembayaran belum aktif');
  }
};

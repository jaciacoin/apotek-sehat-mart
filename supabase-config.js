// ================================================================
// SERVER CADANGAN (Supabase, gratis) — dipakai otomatis bila Firebase penuh/sibuk.
// Isi dari Supabase Dashboard → Project Settings → API:
//   url      = Project URL (https://xxxx.supabase.co)
//   anonKey  = publishable / anon key (boleh publik; keamanan diatur RLS di supabase.sql)
// Selama masih "PASTE_...", failover hanya ke antrean lokal di HP (lalu disinkron ulang).
// ================================================================
export const supabaseConfig = {
  url: 'PASTE_SUPABASE_URL',
  anonKey: 'PASTE_SUPABASE_ANON_KEY'
};

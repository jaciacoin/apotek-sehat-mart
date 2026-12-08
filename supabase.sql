-- =====================================================================
-- Apotek Sehat Mart v5 — SERVER CADANGAN (Supabase, paket gratis)
-- Jalankan di Supabase Dashboard → SQL Editor → New query → Run.
-- Login pemain TETAP lewat Firebase Auth; Supabase menerima token Firebase
-- (Authentication → Sign In / Providers → Third-Party Auth → Firebase, Project ID: apotek-sehat-mart).
-- Firebase UID bukan UUID → kolom uid bertipe TEXT dan dicek dengan auth.jwt()->>'sub'.
-- =====================================================================

-- 1) Tabel progres pemain (cermin players/{uid} di Firestore)
create table if not exists public.players (
  uid              text primary key,
  state_json       text not null,
  apotek_name      text not null default '',
  name             text not null default '',
  level            int  not null default 1,
  client_saved_at  bigint not null default 0,
  version          text not null default '',
  claimed          jsonb not null default '{}'::jsonb,
  dev_grant_1m     boolean not null default false,
  updated_at       timestamptz not null default now(),
  constraint players_state_size check (length(state_json) < 400000),
  constraint players_name_len check (length(apotek_name) <= 24 and length(name) <= 24)
);

-- 2) Papan peringkat bulanan (cermin leaderboard/{YYYY-MM}/entries/{uid})
create table if not exists public.leaderboard_entries (
  month        text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  uid          text not null,
  name         text not null default '',
  apotek_name  text not null default '',
  omset        bigint not null default 0 check (omset >= 0 and omset <= 200000000000),
  level        int not null default 1,
  frame_id     text not null default '',
  logo_id      text not null default '',
  dev          boolean not null default false,
  updated_at   timestamptz not null default now(),
  primary key (month, uid)
);
create index if not exists leaderboard_month_omset on public.leaderboard_entries (month, omset desc);

-- 3) Row Level Security
alter table public.players enable row level security;
alter table public.leaderboard_entries enable row level security;

-- Fungsi bantu: token berasal dari project Firebase kita?
create or replace function public.is_asm_firebase_jwt() returns boolean
  language sql stable
  return (auth.jwt()->>'iss' = 'https://securetoken.google.com/apotek-sehat-mart'
          and auth.jwt()->>'aud' = 'apotek-sehat-mart');

-- CATATAN PERAN: Supabase memakai klaim "role" pada token. Token Firebase TIDAK punya klaim role
-- kecuali ditambah (custom claim role:'authenticated' via Cloud Functions/Admin SDK — butuh paket Blaze
-- atau skrip Admin). Tanpa klaim itu, permintaan berjalan sebagai peran "anon" — karena itu kebijakan
-- di bawah berlaku untuk "anon, authenticated" TETAPI selalu mewajibkan token Firebase yang valid
-- (sub = uid pemain, iss/aud = project kita). Permintaan tanpa token (anon murni) tidak punya sub → ditolak.

-- players: hanya pemilik
drop policy if exists "pemain baca milik sendiri" on public.players;
create policy "pemain baca milik sendiri" on public.players for select to anon, authenticated
  using (public.is_asm_firebase_jwt() and uid = (select auth.jwt()->>'sub'));
drop policy if exists "pemain buat milik sendiri" on public.players;
create policy "pemain buat milik sendiri" on public.players for insert to anon, authenticated
  with check (public.is_asm_firebase_jwt() and uid = (select auth.jwt()->>'sub'));
drop policy if exists "pemain ubah milik sendiri" on public.players;
create policy "pemain ubah milik sendiri" on public.players for update to anon, authenticated
  using (public.is_asm_firebase_jwt() and uid = (select auth.jwt()->>'sub'))
  with check (public.is_asm_firebase_jwt() and uid = (select auth.jwt()->>'sub'));

-- dev_grant_1m hanya boleh TRUE untuk email DEV yang terverifikasi
drop policy if exists "dev grant hanya akun dev" on public.players;
create policy "dev grant hanya akun dev" on public.players as restrictive for all to anon, authenticated
  using (true)
  with check (dev_grant_1m = false or (lower(auth.jwt()->>'email') = 'dekasaputra1197@gmail.com' and (auth.jwt()->>'email_verified')::boolean));

-- leaderboard: semua pemain berakun boleh baca; tulis hanya baris milik sendiri
drop policy if exists "peringkat dibaca pemain" on public.leaderboard_entries;
create policy "peringkat dibaca pemain" on public.leaderboard_entries for select to anon, authenticated
  using (public.is_asm_firebase_jwt());
drop policy if exists "peringkat tulis milik sendiri" on public.leaderboard_entries;
create policy "peringkat tulis milik sendiri" on public.leaderboard_entries for insert to anon, authenticated
  with check (public.is_asm_firebase_jwt() and uid = (select auth.jwt()->>'sub'));
drop policy if exists "peringkat ubah milik sendiri" on public.leaderboard_entries;
create policy "peringkat ubah milik sendiri" on public.leaderboard_entries for update to anon, authenticated
  using (public.is_asm_firebase_jwt() and uid = (select auth.jwt()->>'sub'))
  with check (public.is_asm_firebase_jwt() and uid = (select auth.jwt()->>'sub'));
drop policy if exists "badge dev hanya akun dev" on public.leaderboard_entries;
create policy "badge dev hanya akun dev" on public.leaderboard_entries as restrictive for all to anon, authenticated
  using (true)
  with check (dev = false or (lower(auth.jwt()->>'email') = 'dekasaputra1197@gmail.com' and (auth.jwt()->>'email_verified')::boolean));

-- Tidak ada kebijakan DELETE → klien tidak bisa menghapus. (Bersih-bersih lewat SQL Editor oleh admin.)
-- Izin tabel dasar untuk peran API:
grant select, insert, update on public.players to anon, authenticated;
grant select, insert, update on public.leaderboard_entries to anon, authenticated;

-- =============================================================================
-- SapaHukum — skema Supabase (Putaran 7)
-- Jalankan di SQL Editor Supabase, atau:
--   psql "$SUPABASE_DB_URL" -f supabase/schema.sql
--
-- Prinsip keamanan:
--  * Tidak ada API key di kode frontend.
--  * Anon/publik hanya boleh: baca aset galeri (bucket publik) dan cek status
--    tiket lewat RPC `get_ticket_status(customer_code)` (kolom terbatas).
--  * Admin penuh hanya lewat Supabase Auth + baris di `admin_users`.
-- Idempoten: aman dijalankan ulang.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. admin_users
-- -----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  email       text,
  role        text not null default 'viewer'
              check (role in ('super_admin', 'admin', 'moderator', 'viewer')),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. client_tickets
-- -----------------------------------------------------------------------------
create table if not exists public.client_tickets (
  id            uuid primary key default gen_random_uuid(),
  customer_code text not null unique
                check (customer_code ~ '^SH-[0-9]{4,8}$'),
  client_name   text not null,
  category      text not null default 'Hukum'
                check (category in ('Hukum','Perdata','Pidana','Bisnis','Properti','Administrasi')),
  status        text not null default 'Menunggu'
                check (status in ('Menunggu','Diproses','Selesai')),
  priority      text not null default 'Sedang'
                check (priority in ('Tinggi','Sedang','Rendah')),
  assigned_to   text,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists client_tickets_status_idx on public.client_tickets (status);
create index if not exists client_tickets_category_idx on public.client_tickets (category);

-- -----------------------------------------------------------------------------
-- 3. ai_settings
--    api_key adalah rahasia server: RLS tidak memberi akses baca ke anon,
--    Edge Function membaca via service role atau NEOXR_API_KEY.
-- -----------------------------------------------------------------------------
create table if not exists public.ai_settings (
  id             uuid primary key default gen_random_uuid(),
  provider       text not null check (provider in ('gemini_chat', 'chatgpt_3')),
  label          text not null,
  endpoint       text not null,
  api_key        text not null default '',
  is_active      boolean not null default true,
  timeout_ms     integer not null default 20000,
  system_prompt  text not null default '',
  updated_at     timestamptz not null default now()
);

create unique index if not exists ai_settings_provider_key on public.ai_settings (provider);

insert into public.ai_settings (provider, label, endpoint, is_active, timeout_ms)
values
  ('gemini_chat', 'Gemini Chat (primary)',
   'https://api.neoxr.eu/run/R29vZ2xlIEdlbWluaSBDaGF0', true, 20000),
  ('chatgpt_3', 'Chat GPT-3 (fallback)',
   'https://api.neoxr.eu/run/Q2hhdCBHUFQtMw==', true, 20000)
on conflict (provider) do nothing;

-- -----------------------------------------------------------------------------
-- 4. api_health_logs
-- -----------------------------------------------------------------------------
create table if not exists public.api_health_logs (
  id            bigint generated always as identity primary key,
  provider      text not null check (provider in ('gemini_chat', 'chatgpt_3')),
  http_status   integer,
  latency_ms    integer,
  is_fallback   boolean not null default false,
  error_message text,
  checked_at    timestamptz not null default now()
);

create index if not exists api_health_logs_checked_idx on public.api_health_logs (checked_at desc);

-- -----------------------------------------------------------------------------
-- 5. chat_logs
-- -----------------------------------------------------------------------------
create table if not exists public.chat_logs (
  id          bigint generated always as identity primary key,
  question    text,
  provider    text,
  is_fallback boolean not null default false,
  latency_ms  integer,
  created_at  timestamptz not null default now()
);

create index if not exists chat_logs_created_idx on public.chat_logs (created_at desc);

-- -----------------------------------------------------------------------------
-- 6. Helper: apakah pemanggil admin aktif?
--    SECURITY DEFINER agar bisa membaca admin_users di dalam policy.
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid() and is_active
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- -----------------------------------------------------------------------------
-- 7. RPC status tiket publik (customer_code → kolom terbatas)
-- -----------------------------------------------------------------------------
create or replace function public.get_ticket_status(p_code text)
returns table (
  customer_code text,
  status        text,
  category      text,
  updated_at    timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select t.customer_code, t.status, t.category, t.updated_at
  from public.client_tickets t
  where upper(trim(t.customer_code)) = upper(trim(p_code))
  limit 1;
$$;

revoke all on function public.get_ticket_status(text) from public;
grant execute on function public.get_ticket_status(text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 8. RLS
-- -----------------------------------------------------------------------------
alter table public.admin_users     enable row level security;
alter table public.client_tickets  enable row level security;
alter table public.ai_settings     enable row level security;
alter table public.api_health_logs  enable row level security;
alter table public.chat_logs       enable row level security;

-- admin_users: user hanya bisa melihat barisnya sendiri; admin bisa melihat semua.
drop policy if exists "admin_users self read" on public.admin_users;
create policy "admin_users self read" on public.admin_users
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- client_tickets: TIDAK ada akses anon ke tabel. Publik lewat RPC di atas.
drop policy if exists "client_tickets admin all" on public.client_tickets;
create policy "client_tickets admin all" on public.client_tickets
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ai_settings: hanya admin yang boleh membaca; api_key tetap tidak dikirim ke browser.
drop policy if exists "ai_settings admin read" on public.ai_settings;
create policy "ai_settings admin read" on public.ai_settings
  for select to authenticated
  using (public.is_admin());

drop policy if exists "ai_settings admin write" on public.ai_settings;
create policy "ai_settings admin write" on public.ai_settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- api_health_logs & chat_logs: tulis oleh Edge Function (service role, bypass RLS),
-- baca oleh admin.
drop policy if exists "api_health_logs admin read" on public.api_health_logs;
create policy "api_health_logs admin read" on public.api_health_logs
  for select to authenticated using (public.is_admin());

drop policy if exists "chat_logs admin read" on public.chat_logs;
create policy "chat_logs admin read" on public.chat_logs
  for select to authenticated using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 9. Storage bucket galeri (public read, tulis hanya admin)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('sapahukum-media', 'sapahukum-media', true)
on conflict (id) do nothing;

drop policy if exists "sapahukum-media public read" on storage.objects;
create policy "sapahukum-media public read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'sapahukum-media');

drop policy if exists "sapahukum-media admin write" on storage.objects;
create policy "sapahukum-media admin write" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'sapahukum-media' and public.is_admin());

drop policy if exists "sapahukum-media admin update" on storage.objects;
create policy "sapahukum-media admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'sapahukum-media' and public.is_admin());

drop policy if exists "sapahukum-media admin delete" on storage.objects;
create policy "sapahukum-media admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'sapahukum-media' and public.is_admin());

-- -----------------------------------------------------------------------------
-- 10. Seed contoh tiket (fiktif, aman dihapus)
-- -----------------------------------------------------------------------------
insert into public.client_tickets (customer_code, client_name, category, status, priority, assigned_to, notes)
values
  ('SH-1001', 'Klien Demo A', 'Hukum', 'Diproses', 'Tinggi', 'Advokat Demo 1', 'Contoh: pemetaan kronologi.'),
  ('SH-1002', 'Klien Demo B', 'Perdata', 'Menunggu', 'Sedang', null, 'Contoh: sengketa utang piutang usaha.'),
  ('SH-1003', 'Klien Demo C', 'Bisnis', 'Selesai', 'Rendah', 'Advokat Mitra Demo', 'Contoh: telaah kontrak selesai.')
on conflict (customer_code) do nothing;

-- -----------------------------------------------------------------------------
-- Catatan setelah menjalankan skema ini:
--  1. Buat user admin di Authentication > Users.
--  2. Masukkan user itu ke admin_users:
--     insert into public.admin_users (user_id, email, role)
--     select id, email, 'super_admin' from auth.users where email = 'admin@contoh.id';
--  3. Isi ai_settings.api_key lewat SQL Editor (jangan lewat frontend), atau
--     set secret Edge Function NEOXR_API_KEY.
-- =============================================================================

-- =============================================================================
-- Layanan / katalog publik. Struktur miring dengan `articles` (tabel konten
-- admin). Fase ini menyediakan tabel + akses supaya admin bisa mengisi katalog;
-- publik belum membaca tabel ini (cahayakan publik terpuntuk, lihat catatan).
--
-- RLS: admin menulis semua; publik hanya SELECT layanan aktif.
-- =============================================================================

create table if not exists public.services (
  slug text primary key,
  title text not null,
  category_id text not null,
  tagline text,
  summary text,
  common_situations text[] not null default '{}',
  scope text[] not null default '{}',
  steps jsonb not null default '[]'::jsonb,
  preparation text[] not null default '{}',
  price_from integer,
  keywords text[] not null default '{}',
  popular boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'publish')),
  cover_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists services_slug_idx on public.services (slug);
create index if not exists services_status_idx on public.services (status);

alter table public.services enable row level security;

drop policy if exists "services admin all" on public.services;
create policy "services admin all" on public.services for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "services public read" on public.services;
create policy "services public read" on public.services for select to anon, authenticated
  using (status = 'publish');

alter table public.services replica identity full;
-- clients, advocates, articles, invoices + realtime
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  display_name text not null,
  type text not null default 'individu' check (type in ('individu','badan-usaha')),
  client_since date not null default current_date,
  account_email_label text,
  active_matters integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.advocates (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  initials text,
  specialization text,
  capacity integer not null default 6,
  is_active boolean not null default true,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.articles (
  slug text primary key,
  title text not null,
  category text not null,
  excerpt text,
  body jsonb not null default '[]'::jsonb,
  author_name text,
  status text not null default 'draft' check (status in ('draft','publish')),
  cover_url text,
  keywords text[] not null default '{}',
  reading_minutes integer not null default 3,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  client_id uuid references public.clients(id) on delete set null,
  client_name text not null,
  matter_ref text,
  amount numeric(14,2) not null default 0,
  status text not null default 'pending' check (status in ('pending','paid','expired')),
  qr_url text,
  invoice_url text,
  items jsonb not null default '[]'::jsonb,
  issued_at timestamptz not null default now(),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists invoices_client_idx on public.invoices (client_id);
create index if not exists invoices_status_idx on public.invoices (status);

alter table public.clients   enable row level security;
alter table public.advocates enable row level security;
alter table public.articles  enable row level security;
alter table public.invoices  enable row level security;

drop policy if exists "clients admin all" on public.clients;
create policy "clients admin all" on public.clients for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "advocates admin all" on public.advocates;
create policy "advocates admin all" on public.advocates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "articles admin all" on public.articles;
create policy "articles admin all" on public.articles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "articles public read" on public.articles;
create policy "articles public read" on public.articles for select to anon, authenticated
  using (status = 'publish');
drop policy if exists "invoices admin all" on public.invoices;
create policy "invoices admin all" on public.invoices for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Pengecekan invoice ter-masking untuk publik (tanpa membuka data klien)
create or replace function public.get_invoice_status(p_ref text)
returns table (reference text, status text, amount numeric, masked_client text, updated_at timestamptz)
language sql stable security definer set search_path = public
as $$
  select i.reference, i.status, i.amount,
         left(i.client_name, 2) || '***',
         i.updated_at
  from public.invoices i
  where upper(trim(i.reference)) = upper(trim(p_ref))
  limit 1;
$$;
revoke all on function public.get_invoice_status(text) from public;
grant execute on function public.get_invoice_status(text) to anon, authenticated;

alter table public.clients   replica identity full;
alter table public.advocates replica identity full;
alter table public.articles  replica identity full;
alter table public.invoices  replica identity full;
do $$
declare t text;
begin
  foreach t in array array['clients','advocates','articles','invoices'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

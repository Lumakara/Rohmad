-- =============================================================================
-- Portal klien per akun: hubungkan auth.users → clients, dan buka akses baca
-- baris milik sendiri lewat RLS. Tanpa ini, halaman /profil tidak bisa
-- mengambil data nyata per akun (semua policy lama hanya untuk admin).
--
-- Aturan: klien hanya boleh SELECT baris miliknya. Semua tulis tetap admin
-- (public.is_admin()). Kolom internal (catatan internal, PIC, dsb.) tidak
-- pernah masuk policy baca klien.
-- =============================================================================

-- 1. Tautan akun -------------------------------------------------------------
alter table public.clients
  add column if not exists user_id uuid unique references auth.users(id) on delete set null;

create index if not exists clients_user_idx on public.clients (user_id);
create index if not exists matters_client_ref_idx on public.matters (client_id);

-- Klien baru mendaftar → baris clients otomatis. Reference dibuat acak supaya
-- tidak bisa ditebak dan tidak memakai data pribadi.
create or replace function public.handle_new_client_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.clients (reference, display_name, type, user_id, account_email_label)
  values (
    'SH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)),
    'individu',
    new.id,
    new.email
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_client on auth.users;
create trigger on_auth_user_created_client
  after insert on auth.users
  for each row execute function public.handle_new_client_user();

-- Akun lama yang belum punya baris clients: hubungkan berdasarkan email.
update public.clients c
   set user_id = u.id
  from auth.users u
 where c.user_id is null
   and c.account_email_label is not null
   and lower(c.account_email_label) = lower(u.email);

insert into public.clients (reference, display_name, type, user_id, account_email_label)
select
  'SH-' || upper(substr(replace(u.id::text, '-', ''), 1, 8)),
  coalesce(nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''), split_part(u.email, '@', 1)),
  'individu',
  u.id,
  u.email
from auth.users u
where not exists (select 1 from public.clients c where c.user_id = u.id);

-- 2. Helper kepemilikan ------------------------------------------------------
create or replace function public.my_client_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.clients where user_id = auth.uid() limit 1;
$$;

revoke all on function public.my_client_id() from public;
grant execute on function public.my_client_id() to authenticated;

-- 3. Tabel pendukung portal klien -------------------------------------------
create table if not exists public.documents (
  id         uuid primary key default gen_random_uuid(),
  matter_id  uuid references public.matters(id) on delete cascade,
  label      text not null,
  status     text not null default 'belum-diunggah'
             check (status in ('belum-diunggah','menunggu-verifikasi','terverifikasi','perlu-perbaikan')),
  note       text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists documents_matter_idx on public.documents (matter_id);

create table if not exists public.client_progress_notes (
  id           uuid primary key default gen_random_uuid(),
  matter_id    uuid references public.matters(id) on delete cascade,
  title        text not null,
  body         text not null default '',
  author_label text not null default 'Tim SapaHukum',
  approval     text not null default 'menunggu-persetujuan'
               check (approval in ('disetujui','menunggu-persetujuan')),
  created_at   timestamptz not null default now()
);
create index if not exists client_progress_notes_matter_idx on public.client_progress_notes (matter_id);

-- Hanya pesan yang memang untuk klien. Pesan internal tetap di tabel lain.
create table if not exists public.client_messages (
  id         uuid primary key default gen_random_uuid(),
  matter_id  uuid references public.matters(id) on delete cascade,
  sender     text not null default 'sapahukum' check (sender in ('klien','sapahukum')),
  channel    text not null default 'portal' check (channel in ('portal','whatsapp','email')),
  subject    text not null,
  body       text not null default '',
  sent_at    timestamptz not null default now()
);
create index if not exists client_messages_matter_idx on public.client_messages (matter_id);

alter table public.documents              enable row level security;
alter table public.client_progress_notes  enable row level security;
alter table public.client_messages        enable row level security;

-- 4. Policy baca klien -------------------------------------------------------
drop policy if exists "clients self read" on public.clients;
create policy "clients self read" on public.clients for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "matters self read" on public.matters;
create policy "matters self read" on public.matters for select to authenticated
  using (client_id = public.my_client_id());

drop policy if exists "invoices self read" on public.invoices;
create policy "invoices self read" on public.invoices for select to authenticated
  using (client_id = public.my_client_id());

drop policy if exists "appointments self read" on public.appointments;
create policy "appointments self read" on public.appointments for select to authenticated
  using (client_id = public.my_client_id() or matter_id in (
    select id from public.matters where client_id = public.my_client_id()));

drop policy if exists "documents self read" on public.documents;
create policy "documents self read" on public.documents for select to authenticated
  using (matter_id in (select id from public.matters where client_id = public.my_client_id()));
drop policy if exists "documents admin all" on public.documents;
create policy "documents admin all" on public.documents for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "client_progress_notes self read" on public.client_progress_notes;
create policy "client_progress_notes self read" on public.client_progress_notes for select to authenticated
  using (
    approval = 'disetujui'
    and matter_id in (select id from public.matters where client_id = public.my_client_id())
  );
drop policy if exists "client_progress_notes admin all" on public.client_progress_notes;
create policy "client_progress_notes admin all" on public.client_progress_notes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "client_messages self read" on public.client_messages;
create policy "client_messages self read" on public.client_messages for select to authenticated
  using (matter_id in (select id from public.matters where client_id = public.my_client_id()));
drop policy if exists "client_messages admin all" on public.client_messages;
create policy "client_messages admin all" on public.client_messages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 5. Realtime: klien perlu menerima perubahan baris miliknya sendiri.
alter table public.clients               replica identity full;
alter table public.matters               replica identity full;
alter table public.invoices              replica identity full;
alter table public.appointments          replica identity full;
alter table public.documents             replica identity full;
alter table public.client_progress_notes replica identity full;
alter table public.client_messages       replica identity full;

do $$
declare t text;
begin
  foreach t in array array['clients','matters','invoices','appointments','documents','client_progress_notes','client_messages'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

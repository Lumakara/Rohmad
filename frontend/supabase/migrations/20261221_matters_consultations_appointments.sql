-- Perkara, permintaan konsultasi, jadwal + realtime.
-- Sumber data admin: matters, consultation_requests, appointments.
-- RLS: hanya admin (public.is_admin()) yang boleh baca/tulis.
create table if not exists public.matters (
  id                   uuid primary key default gen_random_uuid(),
  reference            text not null unique,
  client_id            uuid references public.clients(id) on delete set null,
  service_slug         text not null,
  title                text not null,
  status               text not null default 'baru'
                       check (status in ('baru','menunggu-konfirmasi','terjadwal','dalam-penanganan','menunggu-informasi','selesai','dibatalkan')),
  advocate_id          uuid references public.advocates(id) on delete set null,
  opened_at            date not null default current_date,
  last_update          date not null default current_date,
  next_step            text not null default '',
  client_visible_summary text not null default '',
  registration_status  text not null default 'baru'
                       check (registration_status in ('baru','menunggu-konfirmasi','terjadwal','selesai','dibatalkan')),
  progress_percent     integer not null default 0 check (progress_percent between 0 and 100),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index if not exists matters_client_idx on public.matters (client_id);
create index if not exists matters_status_idx on public.matters (status);
create index if not exists matters_advocate_idx on public.matters (advocate_id);

create table if not exists public.consultation_requests (
  id             uuid primary key default gen_random_uuid(),
  reference      text not null unique,
  contact_label  text not null,
  contact_channel text not null default 'formulir'
                 check (contact_channel in ('formulir','whatsapp','booking')),
  category_id    text not null default 'hukum',
  situation      text not null default '',
  status         text not null default 'baru'
                 check (status in ('baru','menunggu-konfirmasi','terjadwal','selesai','dibatalkan')),
  submitted_at   date not null default current_date,
  assigned_to    uuid references public.advocates(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists consultation_requests_status_idx on public.consultation_requests (status);

create table if not exists public.appointments (
  id               uuid primary key default gen_random_uuid(),
  reference        text not null unique,
  matter_id        uuid references public.matters(id) on delete cascade,
  client_id        uuid references public.clients(id) on delete set null,
  title            text not null,
  mode             text not null default 'online' check (mode in ('online','kantor')),
  scheduled_at     timestamptz not null,
  duration_minutes integer not null default 30,
  location_label   text not null default '',
  status           text not null default 'menunggu-konfirmasi'
                   check (status in ('terjadwal','menunggu-konfirmasi','selesai','dibatalkan')),
  pic              text not null default '',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists appointments_matter_idx on public.appointments (matter_id);
create index if not exists appointments_scheduled_idx on public.appointments (scheduled_at);

/* RLS */
alter table public.matters               enable row level security;
alter table public.consultation_requests enable row level security;
alter table public.appointments          enable row level security;

drop policy if exists "matters admin all" on public.matters;
create policy "matters admin all" on public.matters for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "consultation_requests admin all" on public.consultation_requests;
create policy "consultation_requests admin all" on public.consultation_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "appointments admin all" on public.appointments;
create policy "appointments admin all" on public.appointments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

/* Realtime */
alter table public.matters               replica identity full;
alter table public.consultation_requests replica identity full;
alter table public.appointments          replica identity full;

do $$
declare t text;
begin
  foreach t in array array['matters','consultation_requests','appointments'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- =============================================================================
-- Putaran 30 — Backend production hardening (bagian 1/2)
--
-- Isi:
--   1. Index pada kolom query utama (email, user_id, reference, slug)
--   2. Tabel audit_logs + RLS ketat (insert server/service, select admin)
--   3. Kuota chat 25 pesan/hari per akun, tersimpan di DB (tidak bisa di-reset
--      dari sisi klien karena RPC hanya bisa dipanggil service_role)
--   4. Kunci persetujuan catatan progres: hanya admin yang boleh mengubah
--      kolom `approval`
--   5. Storage: batas 10 MB + MIME aman, unggah oleh klien diblokir tegas
--
-- Idempoten: aman dijalankan ulang.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Index kolom query utama
-- -----------------------------------------------------------------------------
create index if not exists clients_user_id_idx        on public.clients (user_id);
create index if not exists clients_reference_idx      on public.clients (reference);
create index if not exists clients_email_label_idx    on public.clients (lower(account_email_label));

create index if not exists matters_reference_idx      on public.matters (reference);
create index if not exists matters_finished_idx       on public.matters (status, last_update)
  where status in ('selesai', 'dibatalkan');

create index if not exists invoices_reference_idx     on public.invoices (reference);
create index if not exists invoices_matter_ref_idx    on public.invoices (matter_ref);

create index if not exists articles_slug_idx          on public.articles (slug);
create index if not exists articles_status_published_idx on public.articles (status, published_at desc);

create index if not exists admin_users_email_idx      on public.admin_users (lower(email));

create index if not exists consultation_ref_idx       on public.consultation_requests (reference);
create index if not exists appointments_reference_idx on public.appointments (reference);
create index if not exists advocates_active_idx       on public.advocates (is_active) where is_active;

-- -----------------------------------------------------------------------------
-- 2. audit_logs
--    Jejak audit untuk perubahan perkara, konfirmasi invoice, perubahan role,
--    dan pemanggilan invoice-proxy. Append-only: tidak ada policy update/delete.
-- -----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id           bigint generated always as identity primary key,
  actor_id     uuid,                       -- auth.users.id pelaku (null = sistem)
  actor_label  text not null default 'sistem',
  action       text not null,              -- mis. 'matter.status_change', 'invoice.proxy_called'
  entity_table text,                       -- tabel yang disentuh
  entity_id    text,                       -- id/reference baris terkait
  summary      text not null default '',   -- ringkasan manusiawi, tanpa data pribadi sensitif
  payload      jsonb not null default '{}'::jsonb,
  payload_hash text,                       -- sha256 kanonik payload, untuk uji integritas
  ip           text,
  created_at   timestamptz not null default now()
);

create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_entity_idx  on public.audit_logs (entity_table, entity_id);
create index if not exists audit_logs_action_idx  on public.audit_logs (action, created_at desc);
create index if not exists audit_logs_actor_idx   on public.audit_logs (actor_id);

alter table public.audit_logs enable row level security;

-- Baca: admin-layanan & super-admin (semua baris di admin_users aktif).
drop policy if exists "audit_logs admin read" on public.audit_logs;
create policy "audit_logs admin read" on public.audit_logs
  for select to authenticated
  using (public.is_admin());

-- Tidak ada policy insert untuk anon/authenticated: hanya service_role yang
-- menulis, lewat Edge Function atau RPC di bawah. Ini yang membuat log tidak
-- bisa dipalsukan dari browser.

-- RPC tulis audit dari server (dipanggil Edge Function dengan service key).
-- Tidak di-grant ke authenticated: klien tidak boleh mengarang entri audit.
create or replace function public.write_audit_log(
  p_action       text,
  p_actor_id     uuid    default null,
  p_actor_label  text    default 'sistem',
  p_entity_table text    default null,
  p_entity_id    text    default null,
  p_summary      text    default '',
  p_payload      jsonb   default '{}'::jsonb,
  p_ip           text    default null
) returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id    bigint;
  v_hash  text;
begin
  v_hash := encode(
    extensions.digest(
      coalesce(p_action, '')        || '|' ||
      coalesce(p_entity_table, '')  || '|' ||
      coalesce(p_entity_id, '')     || '|' ||
      coalesce(p_payload::text, '') || '|' ||
      coalesce(p_actor_id::text, ''),
      'sha256'
    ),
    'hex'
  );

  insert into public.audit_logs (
    actor_id, actor_label, action, entity_table, entity_id,
    summary, payload, payload_hash, ip
  ) values (
    p_actor_id, coalesce(nullif(p_actor_label, ''), 'sistem'), p_action,
    p_entity_table, p_entity_id, coalesce(p_summary, ''),
    coalesce(p_payload, '{}'::jsonb), v_hash, p_ip
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.write_audit_log(text, uuid, text, text, text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.write_audit_log(text, uuid, text, text, text, text, jsonb, text) to service_role;

-- Trigger audit otomatis: perubahan status perkara, konfirmasi invoice,
-- perubahan role admin. Berjalan sebagai pemilik tabel sehingga tetap menulis
-- walau RLS tabel audit_logs menolak insert dari authenticated.
create or replace function public.audit_matter_changes()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if tg_op = 'INSERT' then
    perform public.write_audit_log(
      'matter.created', auth.uid(), coalesce(auth.jwt() ->> 'email', 'sistem'),
      'matters', new.reference, 'Perkara dibuat', to_jsonb(new) - 'client_visible_summary'
    );
  elsif new.status is distinct from old.status then
    perform public.write_audit_log(
      'matter.status_change', auth.uid(), coalesce(auth.jwt() ->> 'email', 'sistem'),
      'matters', new.reference, format('Status %s → %s', old.status, new.status),
      jsonb_build_object('from', old.status, 'to', new.status, 'progress', new.progress_percent)
    );
  end if;
  return null;
end $$;

drop trigger if exists audit_matters_trg on public.matters;
create trigger audit_matters_trg
  after insert or update of status on public.matters
  for each row execute function public.audit_matter_changes();

create or replace function public.audit_invoice_changes()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if new.status is distinct from old.status then
    perform public.write_audit_log(
      'invoice.status_change', auth.uid(), coalesce(auth.jwt() ->> 'email', 'sistem'),
      'invoices', new.reference, format('Status %s → %s', old.status, new.status),
      jsonb_build_object('from', old.status, 'to', new.status, 'amount', new.amount)
    );
  end if;
  return null;
end $$;

drop trigger if exists audit_invoices_trg on public.invoices;
create trigger audit_invoices_trg
  after update of status on public.invoices
  for each row execute function public.audit_invoice_changes();

create or replace function public.audit_admin_role_changes()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if tg_op = 'INSERT' then
    perform public.write_audit_log(
      'admin.role_granted', auth.uid(), coalesce(auth.jwt() ->> 'email', 'sistem'),
      'admin_users', new.user_id::text, format('Role %s', new.role),
      jsonb_build_object('role', new.role, 'is_active', new.is_active)
    );
  elsif new.role is distinct from old.role or new.is_active is distinct from old.is_active then
    perform public.write_audit_log(
      'admin.role_change', auth.uid(), coalesce(auth.jwt() ->> 'email', 'sistem'),
      'admin_users', new.user_id::text,
      format('Role %s → %s (aktif: %s)', old.role, new.role, new.is_active),
      jsonb_build_object('from', old.role, 'to', new.role,
                         'is_active_from', old.is_active, 'is_active_to', new.is_active)
    );
  end if;
  return null;
end $$;

drop trigger if exists audit_admin_users_trg on public.admin_users;
create trigger audit_admin_users_trg
  after insert or update on public.admin_users
  for each row execute function public.audit_admin_role_changes();

-- -----------------------------------------------------------------------------
-- 3. Kuota chat 25 pesan/hari per akun
--    Disimpan di tabel, bukan di memori Edge Function: restart/deploy tidak
--    mengosongkannya. RPC hanya untuk service_role, jadi klien tidak bisa
--    memanggilnya langsung atau memalsukan user_id.
-- -----------------------------------------------------------------------------
create table if not exists public.chat_quota (
  user_id    uuid not null references auth.users (id) on delete cascade,
  day        date not null default (now() at time zone 'utc')::date,
  used       integer not null default 0 check (used >= 0),
  limit_per_day integer not null default 25 check (limit_per_day between 1 and 1000),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create index if not exists chat_quota_day_idx on public.chat_quota (day);

-- chat_logs perlu kolom user_id supaya log chat terhubung ke akun (chat-proxy
-- menulisnya). Tanpa ini insert dari Edge Function gagal diam-diam.
alter table public.chat_logs add column if not exists user_id uuid;
create index if not exists chat_logs_user_idx on public.chat_logs (user_id, created_at desc);

alter table public.chat_quota enable row level security;

-- Pemilik boleh melihat sisa kuotanya sendiri (UI bisa menampilkan).
drop policy if exists "chat_quota self read" on public.chat_quota;
create policy "chat_quota self read" on public.chat_quota
  for select to authenticated
  using (user_id = auth.uid() and day = (now() at time zone 'utc')::date);

-- Konsumsi satu pesan. Atomik: aman terhadap request paralel.
-- Mengembalikan allowed=false bila kuota habis; pemanggil menolak request.
-- Nama kolom OUT diberi prefix `out_`: tanpa itu PL/pgSQL menganggap `day`
-- ambigu antara parameter OUT dan kolom tabel.
drop function if exists public.consume_chat_quota(uuid, integer);
create or replace function public.consume_chat_quota(p_user_id uuid, p_limit integer default 25)
returns table (out_allowed boolean, out_used integer, out_remaining integer, out_limit integer, out_day date)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_day   date := (now() at time zone 'utc')::date;
  v_used  integer;
  v_limit integer := greatest(1, coalesce(p_limit, 25));
begin
  insert into public.chat_quota as q (user_id, day, used, limit_per_day)
  values (p_user_id, v_day, 1, v_limit)
  on conflict (user_id, day) do update
    set used = q.used + 1,
        limit_per_day = v_limit,
        updated_at = now()
    where q.used < v_limit
  returning q.used into v_used;

  -- Tidak ada baris yang ter-update = kuota sudah penuh.
  if v_used is null then
    select q.used into v_used from public.chat_quota q
     where q.user_id = p_user_id and q.day = v_day;
    return query select false, coalesce(v_used, v_limit), 0, v_limit, v_day;
    return;
  end if;

  return query select true, v_used, greatest(0, v_limit - v_used), v_limit, v_day;
end;
$$;

-- Supabase memberi grant default ke anon/authenticated untuk fungsi baru, jadi
-- `revoke ... from public` saja tidak cukup.
revoke all on function public.consume_chat_quota(uuid, integer) from public, anon, authenticated;
grant execute on function public.consume_chat_quota(uuid, integer) to service_role;

-- -----------------------------------------------------------------------------
-- 4. Kunci persetujuan catatan progres
--    Policy baca klien sudah membatasi `approval = 'disetujui'`. Di sini
--    ditegaskan bahwa hanya admin yang boleh MENGUBAH kolom approval, dan
--    setiap persetujuan tercatat di audit_logs.
-- -----------------------------------------------------------------------------
create or replace function public.guard_progress_note_approval()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  if new.approval is distinct from old.approval then
    if not public.is_admin() then
      raise exception 'Hanya admin yang boleh mengubah status persetujuan catatan'
        using errcode = '42501';
    end if;
    perform public.write_audit_log(
      'progress_note.approval_change', auth.uid(), coalesce(auth.jwt() ->> 'email', 'sistem'),
      'client_progress_notes', new.id::text,
      format('Persetujuan %s → %s', old.approval, new.approval),
      jsonb_build_object('from', old.approval, 'to', new.approval, 'matter_id', new.matter_id)
    );
  end if;
  return new;
end $$;

drop trigger if exists guard_progress_note_approval_trg on public.client_progress_notes;
create trigger guard_progress_note_approval_trg
  before update on public.client_progress_notes
  for each row execute function public.guard_progress_note_approval();

-- -----------------------------------------------------------------------------
-- 4b. invoice_proxy_calls — jejak dokumen mengikat secara hukum
--     Menyimpan payload yang divalidasi, hash request, dan hash output Neoxr.
--     Idempotency key unik: request ulang tidak memanggil Neoxr lagi.
-- -----------------------------------------------------------------------------
create table if not exists public.invoice_proxy_calls (
  id               bigint generated always as identity primary key,
  idempotency_key  text not null unique,
  request_hash     text not null,
  invoice_ref      text not null,
  operator_id      uuid,
  operator_label   text not null default 'operator',
  audit_log_id     bigint references public.audit_logs (id) on delete set null,
  payload          jsonb not null default '{}'::jsonb,
  response_status  integer,
  response_url     text,
  response_hash    text,
  error            text,
  created_at       timestamptz not null default now(),
  completed_at     timestamptz
);

create index if not exists invoice_proxy_calls_ref_idx on public.invoice_proxy_calls (invoice_ref);
create index if not exists invoice_proxy_calls_created_idx on public.invoice_proxy_calls (created_at desc);

alter table public.invoice_proxy_calls enable row level security;

drop policy if exists "invoice_proxy_calls admin read" on public.invoice_proxy_calls;
create policy "invoice_proxy_calls admin read" on public.invoice_proxy_calls
  for select to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. Storage hardening
--    Bucket hanya untuk aset publik situs (foto kantor, sampul artikel).
--    Dokumen asli klien TIDAK diunggah ke web — dikirim lewat WhatsApp.
-- -----------------------------------------------------------------------------
update storage.buckets
   set file_size_limit    = 10485760, -- 10 MB
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
       public             = true
 where id = 'sapahukum-media';

-- Policy RESTRICTIVE: berlaku AND dengan policy lain, sehingga tidak ada satu
-- pun jalur yang membiarkan non-admin menulis ke bucket ini.
-- Catatan: is_admin() hanya di-grant ke `authenticated`, jadi policy ini
-- dipisah per role — memanggilnya sebagai anon akan error permission.
drop policy if exists "sapahukum-media admin only writes" on storage.objects;
create policy "sapahukum-media admin only writes" on storage.objects
  as restrictive
  for all to authenticated
  using (bucket_id <> 'sapahukum-media' or public.is_admin())
  with check (bucket_id <> 'sapahukum-media' or public.is_admin());

-- anon tidak punya jalur tulis sama sekali ke bucket ini (dan ke bucket lain).
drop policy if exists "sapahukum-media no anon writes" on storage.objects;
create policy "sapahukum-media no anon writes" on storage.objects
  as restrictive
  for insert to anon
  with check (false);

-- Jalur unggah dokumen klien sengaja tidak dibuat. Bila suatu saat dibutuhkan,
-- buat bucket privat terpisah + signed URL berbatas waktu; jangan longgarkan
-- bucket publik ini.

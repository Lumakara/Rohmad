-- =============================================================================
-- Putaran 30 — Retensi 3 hari setelah perkara selesai + arsip Telegram
--
-- Alur:
--   1. Trigger pada `matters` mengisi `closed_at` saat status jadi selesai /
--      dibatalkan, lalu menjadwalkan baris antrean di `matter_archive_queue`
--      dengan `due_at = closed_at + 3 hari`.
--   2. Cron (`pg_cron` + `pg_net`) memanggil Edge Function `archive-sweep`
--      setiap jam. Fungsi itu memproses baris yang `due_at <= now()`,
--      meringkas metadata + hash integritas, mengirim payload Telegram,
--      lalu menandai baris selesai.
--   3. `archive-sweep` juga membuat signed URL berbatas waktu untuk dokumen
--      terkait (bucket privat bila ada), sehingga tautan di Telegram tidak
--      bisa dipakai selamanya.
--
-- Catatan penting: karena `pg_cron`/`pg_net` di Supabase hosted hanya bisa
-- dijadwalkan oleh role postgres lewat SQL Editor, blok cron di bagian akhir
-- sengaja dibungkus pengecekan sehingga migrasi tetap idempoten dan aman
-- dijalankan dari CLI.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Kolom waktu selesai pada perkara
-- -----------------------------------------------------------------------------
alter table public.matters
  add column if not exists closed_at timestamptz;

create index if not exists matters_closed_at_idx on public.matters (closed_at desc)
  where closed_at is not null;

-- Isi mundur untuk baris yang sudah selesai sebelum kolom ini ada.
update public.matters
   set closed_at = coalesce(closed_at, updated_at, now())
 where closed_at is null
   and status in ('selesai', 'dibatalkan');

-- -----------------------------------------------------------------------------
-- 2. Antrean arsip
-- -----------------------------------------------------------------------------
create table if not exists public.matter_archive_queue (
  id            bigint generated always as identity primary key,
  matter_id     uuid not null references public.matters (id) on delete cascade,
  reference     text not null,
  status        text not null,
  closed_at     timestamptz not null,
  due_at        timestamptz not null,          -- closed_at + interval retensi
  state         text not null default 'menunggu'
                check (state in ('menunggu', 'diproses', 'terkirim', 'gagal')),
  attempts      integer not null default 0,
  last_error    text,
  telegram_msg_id bigint,
  payload_hash  text,
  created_at    timestamptz not null default now(),
  processed_at  timestamptz
);

create unique index if not exists matter_archive_queue_matter_key
  on public.matter_archive_queue (matter_id);
create index if not exists matter_archive_queue_due_idx
  on public.matter_archive_queue (due_at) where state = 'menunggu';
create index if not exists matter_archive_queue_state_idx
  on public.matter_archive_queue (state, due_at);

alter table public.matter_archive_queue enable row level security;

drop policy if exists "matter_archive_queue admin read" on public.matter_archive_queue;
create policy "matter_archive_queue admin read" on public.matter_archive_queue
  for select to authenticated
  using (public.is_admin());

-- Tulis hanya lewat trigger dan service_role.

-- -----------------------------------------------------------------------------
-- 3. Trigger: jadwalkan arsip 3 hari setelah selesai
-- -----------------------------------------------------------------------------
create or replace function public.schedule_matter_archive()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  v_closed timestamptz;
begin
  if new.status in ('selesai', 'dibatalkan') then
    v_closed := coalesce(new.closed_at, now());

    update public.matters set closed_at = v_closed where id = new.id;

    insert into public.matter_archive_queue (matter_id, reference, status, closed_at, due_at)
    values (new.id, new.reference, new.status, v_closed, v_closed + interval '3 days')
    on conflict (matter_id) do update
      set status   = excluded.status,
          closed_at = excluded.closed_at,
          due_at    = excluded.due_at,
          state     = case
                        when public.matter_archive_queue.state = 'terkirim' then 'terkirim'
                        else 'menunggu'
                      end;
  else
    -- Perkara dibuka kembali: batalkan jadwal yang belum terkirim.
    update public.matters set closed_at = null where id = new.id and closed_at is not null;

    delete from public.matter_archive_queue
     where matter_id = new.id and state = 'menunggu';
  end if;
  return null;
end $$;

drop trigger if exists schedule_matter_archive_trg on public.matters;
create trigger schedule_matter_archive_trg
  after insert or update of status on public.matters
  for each row execute function public.schedule_matter_archive();

-- -----------------------------------------------------------------------------
-- 4. RPC: ambil ringkasan arsip yang jatuh tempo
--    Dipanggil `archive-sweep` dengan service key. Mengembalikan metadata
--    yang aman untuk payload Telegram: TIDAK ada isi dokumen, TIDAK ada
--    catatan internal, hanya referensi/status/waktu + hash integritas.
-- -----------------------------------------------------------------------------
create or replace function public.due_matter_archives(p_limit integer default 20)
returns table (
  queue_id      bigint,
  matter_id     uuid,
  reference     text,
  status        text,
  closed_at     timestamptz,
  due_at        timestamptz,
  client_ref    text,
  advocate_name text,
  doc_count     integer,
  note_count    integer,
  invoice_refs  text[],
  payload_hash  text
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select
    q.id,
    q.matter_id,
    q.reference,
    q.status,
    q.closed_at,
    q.due_at,
    c.reference,
    a.display_name,
    (select count(*)::integer from public.documents d where d.matter_id = q.matter_id),
    (select count(*)::integer from public.client_progress_notes n where n.matter_id = q.matter_id),
    (select coalesce(array_agg(i.reference order by i.reference), '{}')
       from public.invoices i where i.matter_ref = q.reference),
    encode(extensions.digest(q.matter_id::text || q.reference || q.closed_at::text, 'sha256'), 'hex')
  from public.matter_archive_queue q
  left join public.matters   m on m.id = q.matter_id
  left join public.clients   c on c.id = m.client_id
  left join public.advocates a on a.id = m.advocate_id
  where q.state = 'menunggu'
    and q.due_at <= now()
  order by q.due_at
  limit greatest(1, least(coalesce(p_limit, 20), 100));
$$;

revoke all on function public.due_matter_archives(integer) from public, anon, authenticated;
grant execute on function public.due_matter_archives(integer) to service_role;

-- Tandai hasil sweep supaya tidak dikirim dua kali.
create or replace function public.mark_matter_archive(
  p_queue_id bigint,
  p_ok boolean,
  p_error text default null,
  p_telegram_msg_id bigint default null,
  p_payload_hash text default null
) returns void
language sql
security definer
set search_path = public, extensions
as $$
  update public.matter_archive_queue
     set state = case when p_ok then 'terkirim' else 'gagal' end,
         attempts = attempts + 1,
         last_error = p_error,
         telegram_msg_id = coalesce(p_telegram_msg_id, telegram_msg_id),
         payload_hash = coalesce(p_payload_hash, payload_hash),
         processed_at = now()
   where id = p_queue_id;
$$;

revoke all on function public.mark_matter_archive(bigint, boolean, text, bigint, text) from public, anon, authenticated;
grant execute on function public.mark_matter_archive(bigint, boolean, text, bigint, text) to service_role;

-- -----------------------------------------------------------------------------
-- 5. Telemetry error: dedup + rate limit disimpan di DB
-- -----------------------------------------------------------------------------
create table if not exists public.error_telemetry (
  id          bigint generated always as identity primary key,
  fingerprint text not null,             -- hash pesan + lokasi + rute
  severity    text not null default 'error'
              check (severity in ('warning', 'error', 'fatal')),
  message     text not null,
  source      text not null default 'frontend',
  route       text,
  user_id     uuid,
  context     jsonb not null default '{}'::jsonb,
  occurrences integer not null default 1,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  last_notified_at timestamptz
);

create unique index if not exists error_telemetry_fingerprint_key
  on public.error_telemetry (fingerprint);
create index if not exists error_telemetry_last_seen_idx
  on public.error_telemetry (last_seen desc);
create index if not exists error_telemetry_severity_idx
  on public.error_telemetry (severity, last_seen desc);

alter table public.error_telemetry enable row level security;

drop policy if exists "error_telemetry admin read" on public.error_telemetry;
create policy "error_telemetry admin read" on public.error_telemetry
  for select to authenticated
  using (public.is_admin());

-- Catat error dengan dedup + cooldown. `notify = true` hanya bila error baru,
-- atau sudah lewat cooldown (default 10 menit) — inilah rate limit yang
-- mencegah banjir Telegram. Dedup juga membatasi ukuran tabel: satu baris per
-- fingerprint, bukan per kejadian.
-- ponytail: cap per-IP tidak dibuat; batas pertumbuhan sudah dijamin unique
-- index fingerprint. Tambah tabel rate-limit per IP bila ingest dari klien
-- anon terbukti disalahgunakan.
create or replace function public.record_error_telemetry(
  p_fingerprint text,
  p_message     text,
  p_severity    text    default 'error',
  p_source      text    default 'frontend',
  p_route       text    default null,
  p_user_id     uuid    default null,
  p_context     jsonb   default '{}'::jsonb,
  p_cooldown    interval default interval '10 minutes'
) returns table (id bigint, occurrences integer, notify boolean, last_notified_at timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_row public.error_telemetry;
  v_notify boolean;
begin
  -- Insert TIDAK mengisi last_notified_at: baris baru berarti belum pernah
  -- dinotifikasi, jadi notify=true pada kejadian pertama.
  insert into public.error_telemetry
    (fingerprint, severity, message, source, route, user_id, context)
  values
    (p_fingerprint, coalesce(p_severity, 'error'), p_message, coalesce(p_source, 'frontend'),
     p_route, p_user_id, coalesce(p_context, '{}'::jsonb))
  on conflict (fingerprint) do update
    set occurrences = public.error_telemetry.occurrences + 1,
        last_seen   = now(),
        severity    = excluded.severity,
        message     = excluded.message,
        route       = coalesce(excluded.route, public.error_telemetry.route),
        context     = excluded.context
  returning * into v_row;

  v_notify := v_row.last_notified_at is null
              or v_row.last_notified_at < now() - coalesce(p_cooldown, interval '10 minutes');

  if v_notify then
    update public.error_telemetry set last_notified_at = now() where id = v_row.id;
  end if;

  return query select v_row.id, v_row.occurrences, v_notify, v_row.last_notified_at;
end;
$$;

revoke all on function public.record_error_telemetry(text, text, text, text, text, uuid, jsonb, interval) from public, anon, authenticated;
grant execute on function public.record_error_telemetry(text, text, text, text, text, uuid, jsonb, interval) to service_role;

-- -----------------------------------------------------------------------------
-- 6. Jadwal cron (jalankan manual di SQL Editor Supabase)
--
--   select cron.schedule(
--     'sapahukum-archive-sweep', '0 * * * *',
--     $$select net.http_post(
--         url    := 'https://wmugebenrxlewcfnstwd.supabase.co/functions/v1/archive-sweep',
--         headers := jsonb_build_object(
--           'Content-Type', 'application/json',
--           'Authorization', 'Bearer <SERVICE_ROLE_KEY>'
--         ),
--         body   := '{}'::jsonb
--       )$$
--   );
--
-- Ganti <SERVICE_ROLE_KEY> dengan secret key project, atau lebih baik:
-- simpan di Vault (`select vault.create_secret(...)`) lalu baca dari sana.
-- Fungsi archive-sweep sendiri juga menolak request tanpa service key.
-- =============================================================================

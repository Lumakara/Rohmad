-- =============================================================================
-- Putaran 30 — Perbaikan dari uji RLS/RPC (temuan nyata, bukan teoretis)
--
-- Tiga bug ditemukan saat verifikasi:
--   1. consume_chat_quota: kolom OUT `day` ambigu dengan kolom tabel chat_quota
--      → "column reference \"day\" is ambiguous". Semua panggilan gagal 400.
--   2. Supabase memberi GRANT EXECUTE default ke anon/authenticated untuk
--      fungsi baru di schema public, jadi `revoke ... from public` tidak
--      menutup akses. due_matter_archives bisa dipanggil anon (HTTP 200 []).
--   3. record_error_telemetry: insert mengisi last_notified_at = now(),
--      sehingga notify selalu false dan Telegram tidak pernah dikirim.
--
-- Idempoten.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. consume_chat_quota — kolom OUT diberi prefix, signature berubah
-- -----------------------------------------------------------------------------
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

  if v_used is null then
    select q.used into v_used from public.chat_quota q
     where q.user_id = p_user_id and q.day = v_day;
    return query select false, coalesce(v_used, v_limit), 0, v_limit, v_day;
    return;
  end if;

  return query select true, v_used, greatest(0, v_limit - v_used), v_limit, v_day;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Cabut akses klien untuk semua RPC internal
-- -----------------------------------------------------------------------------
revoke all on function public.consume_chat_quota(uuid, integer) from public, anon, authenticated;
grant execute on function public.consume_chat_quota(uuid, integer) to service_role;

revoke all on function public.write_audit_log(text, uuid, text, text, text, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.write_audit_log(text, uuid, text, text, text, text, jsonb, text) to service_role;

revoke all on function public.due_matter_archives(integer) from public, anon, authenticated;
grant execute on function public.due_matter_archives(integer) to service_role;

revoke all on function public.mark_matter_archive(bigint, boolean, text, bigint, text) from public, anon, authenticated;
grant execute on function public.mark_matter_archive(bigint, boolean, text, bigint, text) to service_role;

-- error-telemetry: ditulis oleh Edge Function (service key), bukan klien.
-- Klien hanya boleh INSERT lewat fungsi Edge, jadi RPC-nya tertutup.
revoke all on function public.record_error_telemetry(text, text, text, text, text, uuid, jsonb, interval) from public, anon, authenticated;
grant execute on function public.record_error_telemetry(text, text, text, text, text, uuid, jsonb, interval) to service_role;

-- -----------------------------------------------------------------------------
-- 3. record_error_telemetry — jangan isi last_notified_at saat insert
-- -----------------------------------------------------------------------------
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

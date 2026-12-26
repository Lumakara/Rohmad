-- =============================================================================
-- Putaran 30 — Perbaikan kedua (temuan uji)
--
-- record_error_telemetry masih gagal: kolom OUT `id`, `occurrences`,
-- `notify`, `last_notified_at` ambigu dengan kolom tabel error_telemetry
-- ("column reference \"id\" is ambiguous"). Semua kolom OUT diberi prefix
-- `out_` seperti pada consume_chat_quota.
-- =============================================================================

drop function if exists public.record_error_telemetry(text, text, text, text, text, uuid, jsonb, interval);

create or replace function public.record_error_telemetry(
  p_fingerprint text,
  p_message     text,
  p_severity    text    default 'error',
  p_source      text    default 'frontend',
  p_route       text    default null,
  p_user_id     uuid    default null,
  p_context     jsonb   default '{}'::jsonb,
  p_cooldown    interval default interval '10 minutes'
) returns table (out_id bigint, out_occurrences integer, out_notify boolean, out_last_notified_at timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_row    public.error_telemetry;
  v_notify boolean;
begin
  -- Insert TIDAK mengisi last_notified_at: baris baru berarti belum pernah
  -- dinotifikasi, jadi out_notify = true pada kejadian pertama.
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
    update public.error_telemetry set last_notified_at = now() where error_telemetry.id = v_row.id;
  end if;

  return query select v_row.id, v_row.occurrences, v_notify, v_row.last_notified_at;
end;
$$;

revoke all on function public.record_error_telemetry(text, text, text, text, text, uuid, jsonb, interval) from public, anon, authenticated;
grant execute on function public.record_error_telemetry(text, text, text, text, text, uuid, jsonb, interval) to service_role;

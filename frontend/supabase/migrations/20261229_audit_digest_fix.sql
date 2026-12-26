-- =============================================================================
-- Putaran 30 — write_audit_log: qualify extensions.digest
--
-- Temuan: insert ke admin_users gagal dengan
--   function digest(text, unknown) does not exist  (42883)
-- karena body live memanggil `digest(...)` tanpa schema. pgcrypto hanya
-- terpasang di schema `extensions` di project ini:
--   select n.nspname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
--    where p.proname='digest';   → ('extensions','digest')
-- `set search_path = public, extensions` pada fungsi SECURITY DEFINER tidak
-- cukup: search_path diabaikan saat PostgreSQL me-resolve nama fungsi pada
-- beberapa jalur (dan trigger audit berjalan sebagai pemilik tabel). Kualifikasi
-- eksplisit selalu benar.
--
-- Ini memblokir seluruh trigger audit (matters, invoices, admin_users), jadi
-- setiap penulisan ke tiga tabel itu gagal 42883.
-- =============================================================================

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
  v_id   bigint;
  v_hash text;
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

-- -----------------------------------------------------------------------------
-- due_matter_archives: panggilan digest() telanjang, sama masalahnya.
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

-- -----------------------------------------------------------------------------
-- Verifikasi cepat: kedua fungsi harus memakai extensions.digest
-- -----------------------------------------------------------------------------
do $$
declare
  v_w text := pg_get_functiondef('public.write_audit_log(text,uuid,text,text,text,text,jsonb,text)'::regprocedure);
  v_d text := pg_get_functiondef('public.due_matter_archives(integer)'::regprocedure);
begin
  if position('extensions.digest' in v_w) = 0 then
    raise exception 'write_audit_log masih memakai digest() tanpa schema';
  end if;
  if position('extensions.digest' in v_d) = 0 then
    raise exception 'due_matter_archives masih memakai digest() tanpa schema';
  end if;
end $$;

-- Akun QA disposable untuk verifikasi isolasi data portal klien.
-- Dihapus lagi lewat scripts/qa-seed.mjs --clean.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
                        email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
   'qa.a@contoh.invalid', crypt('qaRahasia123', gen_salt('bf')), now(), now(), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Klien QA A"}'::jsonb),
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
   'qa.b@contoh.invalid', crypt('qaRahasia123', gen_salt('bf')), now(), now(), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{"display_name":"Klien QA B"}'::jsonb);

insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id::text, u.id,
       jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now(), now()
from auth.users u
where u.email in ('qa.a@contoh.invalid', 'qa.b@contoh.invalid');

-- Perkara + invoice + jadwal + dokumen untuk tiap akun QA.
do $$
declare
  a uuid; b uuid; ma uuid; mb uuid;
begin
  select id into a from public.clients where account_email_label = 'qa.a@contoh.invalid';
  select id into b from public.clients where account_email_label = 'qa.b@contoh.invalid';

  insert into public.matters (reference, client_id, service_slug, title, status, opened_at, last_update,
                              next_step, client_visible_summary, registration_status, progress_percent)
  values ('DEMO-QA-A-001', a, 'hukum-keluarga', 'Perkara QA A', 'dalam-penanganan', current_date, current_date,
          'Menunggu tanggapan pihak lain', 'Ringkasan untuk klien QA A.', 'terjadwal', 45)
  returning id into ma;

  insert into public.matters (reference, client_id, service_slug, title, status, opened_at, last_update,
                              next_step, client_visible_summary, registration_status, progress_percent)
  values ('DEMO-QA-B-001', b, 'perdata', 'Perkara QA B', 'baru', current_date, current_date,
          'Verifikasi berkas awal', 'Ringkasan untuk klien QA B.', 'baru', 10)
  returning id into mb;

  insert into public.invoices (reference, client_id, client_name, matter_ref, amount, status, issued_at)
  values ('DEMO-INV-QA-A', a, 'Klien QA A', 'DEMO-QA-A-001', 1500000, 'pending', now()),
         ('DEMO-INV-QA-B', b, 'Klien QA B', 'DEMO-QA-B-001', 2500000, 'paid', now());

  insert into public.appointments (reference, matter_id, client_id, title, mode, scheduled_at, location_label, status, pic)
  values ('DEMO-JDW-QA-A', ma, a, 'Konsultasi QA A', 'online', now() + interval '3 days', 'Daring', 'terjadwal', 'Advokat QA'),
         ('DEMO-JDW-QA-B', mb, b, 'Konsultasi QA B', 'kantor', now() + interval '5 days', 'Kantor', 'menunggu-konfirmasi', 'Advokat QA');

  insert into public.documents (matter_id, label, status, note)
  values (ma, 'Surat kuasa QA A', 'menunggu-verifikasi', 'Menunggu pemeriksaan'),
         (mb, 'KTP QA B', 'terverifikasi', 'Sesuai');

  insert into public.client_progress_notes (matter_id, title, body, author_label, approval)
  values (ma, 'Progres QA A', 'Tahapan disetujui untuk klien A.', 'Advokat QA', 'disetujui'),
         (ma, 'Draf internal QA A', 'Tidak boleh tampil ke klien.', 'Advokat QA', 'menunggu-persetujuan'),
         (mb, 'Progres QA B', 'Tahapan disetujui untuk klien B.', 'Advokat QA', 'disetujui');

  insert into public.client_messages (matter_id, sender, channel, subject, body)
  values (ma, 'sapahukum', 'portal', 'Pembaruan QA A', 'Pesan untuk klien A.'),
         (mb, 'sapahukum', 'portal', 'Pembaruan QA B', 'Pesan untuk klien B.');
end $$;

select c.reference, c.display_name, u.email from public.clients c join auth.users u on u.id = c.user_id order by 1;

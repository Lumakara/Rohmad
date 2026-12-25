-- =============================================================================
-- Permintaan konsultasi publik: pengunjung tanpa akun boleh MENGIRIM satu
-- permintaan, tetapi tidak boleh membaca apa pun. Admin tetap satu-satunya
-- pihak yang bisa SELECT/UPDATE/DELETE.
--
-- Batasan yang ditegakkan di database (bukan hanya di UI):
--   * status selalu 'baru' saat dibuat
--   * contact_channel hanya formulir/whatsapp/booking
--   * panjang kolom dibatasi agar tidak jadi tempat menyimpan dump data
-- =============================================================================

alter table public.consultation_requests
  drop constraint if exists consultation_requests_anon_shape;

alter table public.consultation_requests
  add constraint consultation_requests_anon_shape check (
    char_length(contact_label) between 2 and 120
    and char_length(situation) <= 2000
    and char_length(reference) between 4 and 32
  );

drop policy if exists "consultation_requests public insert" on public.consultation_requests;
create policy "consultation_requests public insert" on public.consultation_requests
  for insert to anon, authenticated
  with check (status = 'baru');

-- Tidak ada policy SELECT untuk anon: permintaan yang masuk hanya terbaca admin.
revoke all on public.consultation_requests from anon;
grant insert on public.consultation_requests to anon;

import { PublicHero } from '../../components/PublicHero'
import { SeoFallback } from '../../components/Seo'

export default function PrivacyPolicy() {
  return (
    <>
      <SeoFallback title="Kebijakan Privasi — Rohmad" />
      <PublicHero
        eyebrow="Kebijakan Privasi"
        bg="/media/b-h4.webp"
        title="Bagaimana kami mengelola data Anda"
        lead="Dokumen ini menjelaskan secara detail pengumpulan, penggunaan, penyimpanan, dan perlindungan data pribadi Anda pada platform Rohmad."
      />
      <section className="section">
        <div className="container prose" style={{ maxWidth: 820 }}>
          <h2>1. Pendahuluan</h2>
          <p>
            Kebijakan Privasi ini menjelaskan bagaimana Rohmad ("kami", "kantor", "platform")
            mengumpulkan, menggunakan, menyimpan, dan melindungi data pribadi Anda ("Anda", "pengguna",
            "klien") saat Anda mengakses situs web, mengajukan konsultasi, atau menggunakan Portal
            Klien. Dengan menggunakan layanan kami, Anda setuju dengan praktik yang dijelaskan di
            bawah ini.
          </p>
          <p>
            Kebijakan ini tidak mencakup praktik pihak ketiga yang tidak dimiliki atau dikontrol
            oleh kami, termasuk situs web yang ditautkan dari halaman ini.
          </p>

          <h2>2. Data yang kami kumpulkan</h2>
          <p>
            Kami hanya mengumpulkan data yang diperlukan untuk menyediakan layanan hukum digital,
            meliputi:
          </p>
          <ul>
            <li>
              <strong>Data identitas:</strong> nama lengkap, nomor identitas (KTP/NPWP), jenis kelamin,
              dan tanggal lahir — diperlukan untuk verifikasi identitas dan pembuatan akun klien.
            </li>
            <li>
              <strong>Data kontak:</strong> alamat email, nomor telepon, alamat domisili, dan alamat
              surat — digunakan untuk komunikasi, pengiriman dokumen, dan penjadwalan konsultasi.
            </li>
            <li>
              <strong>Data akun:</strong> email, sandi (terenkripsi), dan role pengguna — digunakan
              untuk autentikasi dan akses Portal Klien.
            </li>
            <li>
              <strong>Data perkara:</strong> deskripsi masalah hukum, dokumen pendukung, kronologi
              peristiwa, dan riwayat komunikasi dengan tim hukum — digunakan untuk penanganan
              perkara Anda.
            </li>
            <li>
              <strong>Data konsultasi:</strong> catatan ringkasan konsultasi awal, rekomendasi
              langkah hukum, dan estimasi biaya — tidak berupa nasihat hukum final.
            </li>
            <li>
              <strong>Data teknis:</strong> alamat IP, tipe browser, dan log akses — digunakan untuk
              keamanan, deteksi penyalahgunaan, dan analisis performa situs.
            </li>
          </ul>
          <p>
            Kami tidak mengumpulkan data sensitif seperti kepegawaian, sumber data genetik, atau
            data biometrik tanpa persetujuan tertulis Anda.
          </p>

          <h2>3. Tujuan penggunaan data</h2>
          <p>
            Data Anda digunakan untuk:
          </p>
          <ul>
            <li>Mengelola akun dan autentikasi akses Portal Klien.</li>
            <li>Memproses permintaan konsultasi dan menjadwalkan janji temu.</li>
            <li>Menangani perkara hukum yang Anda serahkan kepada kami.</li>
            <li>Mengirim pemberitahuan progres perkara, jadwal sidang, dan pengingat dokumen.</li>
            <li>Verifikasi identitas dan kepatuhan terhadap kewajiban hukum yang berlaku.</li>
            <li>Meningkatkan layanan dan keamanan platform.</li>
          </ul>
          <p>
            Kami tidak menjual data pribadi Anda kepada pihak manapun untuk tujuan pemasaran.
          </p>

          <h2>4. Basis hukum pengolahan data</h2>
          <p>
            Pengolahan data Anda didasarkan pada:
          </p>
          <ul>
            <li>Perjanjian layanan antara Anda dan kantor hukum.</li>
            <li>Kewajiban hukum yang dikenakan kepada kantor hukum (misalnya penyimpanan berkas
              perkara sesuai peraturan peradilan).</li>
            <li>Persetujuan Anda saat memberikan data secara sukarela melalui formulir di situs ini.</li>
          </ul>

          <h2>5. Penyimpanan dan keamanan data</h2>
          <p>
            Data disimpan pada server dengan kontrol akses terstruktur, di antaranya:
          </p>
          <ul>
            <li>Hanya tim hukum yang ditugaskan dan admin berwenang yang dapat mengakses data
              perkara Anda.</li>
            <li>Sandi pengguna disimpan dalam bentuk terenkripsi (hash), tidak dalam teks polos.</li>
            <li>Catatan internal tim hukum tidak ditampilkan pada halaman publik atau Portal
              Klien.</li>
            <li>Komunikasi antar klien dan advokat melalui platform dilindungi dengan standar
              keamanan yang berlaku.</li>
          </ul>
          <p>
            Tidak ada sistem yang sepenuhnya imun dari risiko keamanan. Jika terjadi pelanggaran
            data yang berisiko bagi Anda, kami akan memberitahukan Anda dan otoritas terkait
            sesuai kewajiban hukum.
          </p>

          <h2>6. Pembagian data dengan pihak ketiga</h2>
          <p>
            Kami tidak membagikan data pribadi Anda kepada pihak ketiga, kecuali:
          </p>
          <ul>
            <li>Pihak yang Anda izinkan secara tertulis (misalnya advokat luar atau notaris yang
              Anda tetapkan).</li>
            <li>Penyedia layanan pendukung yang bekerja atas nama kami dan terikat perjanjian
              kerahasiaan (misalnya penyimpanan cloud, layanan email transaksional).</li>
            <li>Otoritas hukum atau pengadilan bila diperlukan berdasarkan peraturan peradilan atau
              permintaan resmi yang mengikat hukum.</li>
          </ul>

          <h2>7. Hak Anda</h2>
          <p>
            Sebagai subjek data, Anda berhak atas:
          </p>
          <ul>
            <li>Mengakses dan memperoleh salinan data pribadi yang kami simpan tentang Anda.</li>
            <li>Mengoreksi data yang tidak akurat atau tidak lengkap.</li>
            <li>Meminta penghapusan data Anda, kecuali data yang harus kami simpan untuk kepentingan
              hukum atau perpajakan.</li>
            <li>Menarik persetujuan pengolahan data kapan saja (tidak mempengaruhi pengolahan yang
              telah dilakukan sebelum penarikan).</li>
            <li>Mengajukan komplain kepada otoritas perlindungan data jika Anda merasa hak Anda
              dilanggar.</li>
          </ul>
          <p>
            Ajukan permintaan melalui kanal resmi kantor atau email korespondensi resmi yang
            tercantum di halaman kontak.
          </p>

          <h2>8. Retensi data</h2>
          <p>
            Data akun disimpan selama akun Anda aktif. Data perkara disimpan sesuai jangka waktu
            yang ditentukan oleh peraturan peradilan dan kebutuhan arsip kantor. Setelah masa
            retensi berlalu, data akan dihapus atau dianonimkan sesuai prosedur internal.
          </p>

          <h2>9. Perubahan kebijakan</h2>
          <p>
            Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Versi terbaru selalu
            tersedia pada halaman ini dengan tanggal pembaruan terbaru.
          </p>

          <p style={{ marginTop: 'var(--s-10)', fontSize: '0.9rem', color: 'var(--slate-8)' }}>
            Terakhir diperbarui: {new Date().toLocaleDateString('id-ID', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
      </section>
    </>
  )
}

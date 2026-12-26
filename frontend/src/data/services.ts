import type { ServiceCategory, Service } from './types'

export const serviceCategories: ServiceCategory[] = [
  {
    id: 'hukum',
    name: 'Hukum',
    summary:
      'Perceraian, hak asuh anak, harta bersama, penetapan ahli waris, dan pendampingan hukum umum.',
    keywords: ['cerai', 'anak', 'warisan', 'nikah', 'keluarga', 'harta gono gini', 'hukum'],
  },
  {
    id: 'perdata',
    name: 'Perdata & Sengketa',
    summary:
      'Sengketa perjanjian, utang piutang, wanprestasi, dan gugatan ganti rugi.',
    keywords: ['utang', 'piutang', 'perjanjian', 'gugat', 'sengketa', 'ganti rugi'],
  },
  {
    id: 'pidana',
    name: 'Pidana & Pendampingan',
    summary:
      'Pendampingan pemeriksaan, penyusunan laporan, dan bantuan hukum awal.',
    keywords: ['laporan polisi', 'pidana', 'pendampingan', 'bantuan hukum', 'tersangka'],
  },
  {
    id: 'bisnis',
    name: 'Bisnis & Perusahaan',
    summary:
      'Pendirian badan usaha, kontrak bisnis, ketenagakerjaan, dan kepatuhan dasar.',
    keywords: ['pt', 'cv', 'kontrak', 'karyawan', 'bisnis', 'usaha', 'nib'],
  },
  {
    id: 'properti',
    name: 'Properti & Tanah',
    summary:
      'Jual beli tanah, sewa menyewa, sengketa batas, dan pengecekan sertifikat.',
    keywords: ['tanah', 'sertifikat', 'rumah', 'sewa', 'batas', 'sengketa tanah'],
  },
  {
    id: 'administrasi',
    name: 'Administrasi & Legalitas',
    summary:
      'Pendampingan klaim administratif, somasi, dan penyusunan surat resmi.',
    keywords: ['somasi', 'surat', 'legalisasi', 'klaim', 'administrasi'],
  },
]

export const services: Service[] = [
  {
    slug: 'konsultasi-perceraian',
    title: 'Konsultasi Perceraian & Akibat Hukumnya',
    categoryId: 'hukum',
    tagline: 'Pahami pilihan, tahapan, dan konsekuensinya sebelum mengambil putusan.',
    summary:
      'Pendampingan untuk memahami jalur perceraian di pengadilan, pembagian harta bersama, dan pengaturan hak asuh anak secara umum.',
    commonSituations: [
      'Sudah tidak ada kesepakatan dengan pasangan dan bingung langkah awalnya.',
      'Ingin tahu perbedaan perceraian di pengadilan agama dan pengadilan negeri.',
      'Ingin memahami bagaimana harta bersama dibagi.',
      'Perlu gambaran umum soal hak asuh dan nafkah anak.',
    ],
    scope: [
      'Konsultasi awal mengenai situasi dan tujuan Anda.',
      'Penjelasan jalur hukum yang tersedia secara umum.',
      'Penyusunan kerangka dokumen yang perlu disiapkan.',
      'Pendampingan proses sesuai kesepakatan layanan.',
    ],
    steps: [
      {
        title: 'Konsultasi awal',
        detail:
          'Anda menceritakan situasi secara umum. Kami menjelaskan pilihan dan tahapan tanpa menilai siapa benar atau salah.',
      },
      {
        title: 'Penentuan jalur',
        detail:
          'Admin bersama advokat menentukan jalur yang sesuai dan menyampaikan kerangka kerja serta estimasi waktu.',
      },
      {
        title: 'Penyiapan dokumen',
        detail:
          'Anda menyiapkan dokumen yang relevan. Portal menampilkan status dokumen, bukan isi berkasnya.',
      },
      {
        title: 'Proses hukum',
        detail:
          'Pendampingan berjalan sesuai jadwal. Setiap perkembangan yang telah disetujui tampil di portal klien.',
      },
    ],
    preparation: [
      'Buku nikah atau akta perkawinan.',
      'Kartu tanda penduduk dan kartu keluarga.',
      'Akta kelahiran anak, bila ada.',
      'Daftar aset yang ingin dibicarakan.',
    ],
    priceFrom: 2500000,
    keywords: ['cerai', 'perceraian', 'hak asuh', 'harta bersama', 'nafkah'],
    popular: true,
  },
  {
    slug: 'penetapan-ahli-waris',
    title: 'Penetapan Ahli Waris & Pembagian Warisan',
    categoryId: 'hukum',
    tagline: 'Tata cara penetapan ahli waris dan pembagian harta warisan.',
    summary:
      'Pendampingan untuk memahami siapa yang berhak, bagaimana bagian dihitung secara umum, dan bagaimana penetapan dilakukan.',
    commonSituations: [
      'Orang tua meninggal dan belum ada pembagian yang jelas.',
      'Ada perbedaan pendapat antar saudara mengenai bagian.',
      'Perlu penetapan pengadilan untuk mengurus administrasi bank atau tanah.',
    ],
    scope: [
      'Pemetaan ahli waris berdasarkan informasi yang Anda berikan.',
      'Penjelasan mekanisme penetapan secara umum.',
      'Penyusunan kerangka permohonan.',
      'Pendampingan proses sesuai kesepakatan.',
    ],
    steps: [
      {
        title: 'Pemetaan keluarga',
        detail: 'Kami menyusun gambaran struktur keluarga dan hubungan hukumnya.',
      },
      {
        title: 'Penjelasan bagian',
        detail: 'Penjelasan umum mengenai dasar pembagian, tanpa menghitung secara final pada tahap awal.',
      },
      {
        title: 'Permohonan penetapan',
        detail: 'Penyiapan dan pengajuan permohonan ke pengadilan yang berwenang.',
      },
      {
        title: 'Tindak lanjut administrasi',
        detail: 'Pendampingan penggunaan penetapan untuk keperluan administrasi.',
      },
    ],
    preparation: [
      'Akta kematian.',
      'Kartu keluarga dan akta kelahiran para ahli waris.',
      'Daftar harta warisan secara umum.',
    ],
    priceFrom: 3000000,
    keywords: ['warisan', 'ahli waris', 'penetapan', 'pembagian', 'harta'],
  },
  {
    slug: 'sengketa-utang-piutang',
    title: 'Sengketa Utang Piutang & Wanprestasi',
    categoryId: 'perdata',
    tagline: 'Langkah tertib menagih hak tanpa memperkeruh hubungan.',
    summary:
      'Pendampingan untuk menilai kekuatan bukti, menyusun somasi, dan menentukan langkah hukum berikutnya.',
    commonSituations: [
      'Pihak lain tidak membayar utang padahal sudah diperingatkan.',
      'Perjanjian kerja sama dilanggar sepihak.',
      'Butuh somasi sebelum menempuh jalur pengadilan.',
    ],
    scope: [
      'Penilaian awal atas bukti dan dokumen yang ada.',
      'Penyusunan surat somasi.',
      'Penjelasan opsi penyelesaian di luar dan di dalam pengadilan.',
      'Pendampingan proses sesuai kesepakatan.',
    ],
    steps: [
      { title: 'Telaah bukti', detail: 'Kami memeriksa dokumen perjanjian dan bukti komunikasi.' },
      { title: 'Somasi', detail: 'Penyusunan dan pengiriman somasi sebagai langkah awal.' },
      { title: 'Negosiasi', detail: 'Pendampingan perundingan bila pihak lain bersedia membuka dialog.' },
      { title: 'Jalur pengadilan', detail: 'Bila diperlukan, penyusunan gugatan diajukan sesuai kewenangan.' },
    ],
    preparation: [
      'Perjanjian atau bukti tertulis kesepakatan.',
      'Bukti pembayaran atau transfer.',
      'Riwayat komunikasi yang relevan.',
    ],
    priceFrom: 2000000,
    keywords: ['utang', 'piutang', 'somasi', 'wanprestasi', 'gugatan'],
    popular: true,
  },
  {
    slug: 'pendampingan-pemeriksaan-pidana',
    title: 'Pendampingan Pemeriksaan Pidana',
    categoryId: 'pidana',
    tagline: 'Hak Anda dalam pemeriksaan, dijelaskan dengan bahasa yang tenang.',
    summary:
      'Pendampingan awal bagi Anda atau keluarga yang dipanggil untuk diperiksa, dengan penjelasan hak dan langkah yang wajar.',
    commonSituations: [
      'Menerima surat panggilan pemeriksaan dan belum paham artinya.',
      'Ingin tahu hak apa yang bisa digunakan saat diperiksa.',
      'Perlu memahami perbedaan status saksi, korban, dan tersangka.',
    ],
    scope: [
      'Penjelasan umum tentang hak dalam pemeriksaan.',
      'Pendampingan menghadiri pemeriksaan sesuai penugasan.',
      'Penyusunan kronologi kejadian versi Anda.',
      'Koordinasi dengan pihak terkait sesuai kewenangan.',
    ],
    steps: [
      { title: 'Konsultasi awal', detail: 'Anda menjelaskan kronologi secara umum.' },
      { title: 'Penjelasan hak', detail: 'Kami menjelaskan hak dan kewajiban dalam pemeriksaan.' },
      { title: 'Pendampingan', detail: 'Advokat mendampingi pada jadwal pemeriksaan.' },
      { title: 'Tindak lanjut', detail: 'Penjelasan langkah berikutnya sesuai perkembangan perkara.' },
    ],
    preparation: [
      'Surat panggilan yang diterima.',
      'Kronologi kejadian yang Anda susun sendiri.',
      'Identitas diri.',
    ],
    priceFrom: null,
    keywords: ['pidana', 'polisi', 'pemeriksaan', 'tersangka', 'saksi', 'bantuan hukum'],
  },
  {
    slug: 'pendirian-badan-usaha',
    title: 'Pendirian Badan Usaha',
    categoryId: 'bisnis',
    tagline: 'Badan usaha yang sah dan siap beroperasi.',
    summary:
      'Pendampingan penyiapan akta pendirian, kepatuhan dokumen, dan struktur dasar badan usaha.',
    commonSituations: [
      'Ingin mendirikan PT atau CV dengan beberapa mitra.',
      'Bingung pembagian saham dan perannya dalam akta.',
      'Butuh struktur dasar supaya usaha siap bekerja sama dengan pihak lain.',
    ],
    scope: [
      'Penentuan bentuk badan usaha yang sesuai.',
      'Penyusunan kerangka akta dan struktur kepemilikan.',
      'Pengurusan dokumen pendirian sesuai kewenangan.',
      'Penjelasan kewajiban kepatuhan dasar.',
    ],
    steps: [
      { title: 'Penentuan struktur', detail: 'Penentuan bentuk usaha, pemilik, dan pengurus.' },
      { title: 'Penyusunan akta', detail: 'Akta pendirian disusun dan dibaca bersama para pihak.' },
      { title: 'Pengurusan legalitas', detail: 'Pendampingan proses administratif yang diperlukan.' },
      { title: 'Serah terima dokumen', detail: 'Dokumen diserahkan beserta penjelasan kewajiban berikutnya.' },
    ],
    preparation: [
      'Kartu tanda penduduk para pendiri.',
      'Rencana struktur kepemilikan.',
      'Gambaran kegiatan usaha.',
    ],
    priceFrom: 4500000,
    keywords: ['pt', 'cv', 'akta', 'pendirian', 'badan usaha', 'legalitas'],
  },
  {
    slug: 'telaah-kontrak-bisnis',
    title: 'Telaah Kontrak Bisnis',
    categoryId: 'bisnis',
    tagline: 'Baca dulu risikonya sebelum tanda tangan.',
    summary:
      'Pemeriksaan klausul perjanjian bisnis untuk memetakan risiko dan hal yang perlu dinegosiasikan.',
    commonSituations: [
      'Akan menandatangani kontrak kerja sama dengan nilai besar.',
      'Kontrak sudah berjalan dan terasa merugikan satu pihak.',
      'Ingin memahami konsekuensi klausul yang rumit.',
    ],
    scope: [
      'Pemeriksaan klausul inti perjanjian.',
      'Catatan risiko dan usulan perbaikan.',
      'Penjelasan akibat hukum dari klausul tertentu.',
      'Pendampingan negosiasi tahap awal.',
    ],
    steps: [
      { title: 'Serah terima draft', detail: 'Anda menyerahkan draft kepada tim untuk ditelaah.' },
      { title: 'Telaah klausul', detail: 'Pemeriksaan klausul yang berisiko dan yang tidak berimbang.' },
      { title: 'Catatan perbaikan', detail: 'Ringkasan risiko dan usulan perubahan klausul.' },
      { title: 'Pendampingan negosiasi', detail: 'Pendampingan menyampaikan usulan ke pihak lain.' },
    ],
    preparation: [
      'Draft perjanjian.',
      'Latar belakang kesepakatan secara umum.',
      'Identitas pihak yang bertanda tangan.',
    ],
    priceFrom: 1500000,
    keywords: ['kontrak', 'perjanjian', 'klausul', 'risiko', 'bisnis'],
    popular: true,
  },
  {
    slug: 'sengketa-tanah',
    title: 'Sengketa Batas & Kepemilikan Tanah',
    categoryId: 'properti',
    tagline: 'Klaim atas tanah, ditata dari bukti dan kronologi.',
    summary:
      'Pendampingan memahami status kepemilikan, kekuatan bukti, dan langkah penyelesaian sengketa tanah.',
    commonSituations: [
      'Batas tanah bergeser atau diklaim pihak lain.',
      'Ada dua sertifikat untuk satu bidang tanah.',
      'Pembeli merasa tertipu karena status tanah berbeda dari yang dijanjikan.',
    ],
    scope: [
      'Telaah awal dokumen kepemilikan.',
      'Penjelasan jalur penyelesaian yang tersedia.',
      'Penyusunan kronologi dan pemetaan bukti.',
      'Pendampingan proses sesuai kesepakatan.',
    ],
    steps: [
      { title: 'Telaah dokumen', detail: 'Pemeriksaan sertifikat dan dokumen pendukung.' },
      { title: 'Pemetaan kronologi', detail: 'Penyusunan urutan peristiwa perolehan dan penguasaan tanah.' },
      { title: 'Pilihan penyelesaian', detail: 'Penjelasan opsi mediasi, somasi, atau gugatan.' },
      { title: 'Proses', detail: 'Pendampingan proses sesuai jalur yang dipilih.' },
    ],
    preparation: [
      'Salinan sertifikat atau dokumen kepemilikan.',
      'Bukti perolehan tanah.',
      'Foto kondisi bidang tanah.',
    ],
    priceFrom: 3000000,
    keywords: ['tanah', 'sertifikat', 'batas', 'kepemilikan', 'sengketa'],
  },
  {
    slug: 'pendampingan-somasi',
    title: 'Penyusunan Surat Somasi',
    categoryId: 'administrasi',
    tagline: 'Surat resmi yang jelas, tertib, dan tercatat.',
    summary:
      'Penyusunan surat somasi atau peringatan tertulis yang tertib sebagai langkah awal penyelesaian.',
    commonSituations: [
      'Butuh peringatan tertulis resmi kepada pihak lain.',
      'Ingin langkah awal tercatat sebelum menempuh jalur hukum.',
      'Perusahaan membutuhkan surat peringatan sesuai prosedur.',
    ],
    scope: [
      'Penyusunan surat dengan bahasa yang tertib.',
      'Penentuan dasar dan tuntutan yang wajar.',
      'Pencatatan pengiriman surat.',
      'Penjelasan langkah lanjutan bila tidak direspons.',
    ],
    steps: [
      { title: 'Klarifikasi', detail: 'Anda menjelaskan pokok persoalan secara umum.' },
      { title: 'Penyusunan', detail: 'Surat disusun dengan dasar dan tuntutan yang jelas.' },
      { title: 'Pencatatan pengiriman', detail: 'Pencatatan bukti pengiriman sebagai arsip.' },
      { title: 'Langkah lanjutan', detail: 'Penjelasan opsi bila pihak lain tidak merespons.' },
    ],
    preparation: [
      'Kronologi persoalan secara ringkas.',
      'Bukti pendukung yang relevan.',
      'Identitas pihak yang dituju.',
    ],
    priceFrom: 1200000,
    keywords: ['somasi', 'surat', 'peringatan', 'administrasi', 'teguran'],
  },
]

export const serviceBySlug = (slug: string) => services.find((s) => s.slug === slug)

export const categoryById = (id: string) =>
  serviceCategories.find((c) => c.id === id)

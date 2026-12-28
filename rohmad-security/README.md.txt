
# ROHMAD SECURITY ENGINEERING
## Hermes Agent — Master Documentation

**Project:** Rohmad  
**Security Target:** https://masgib.rohmad.my.id  
**Local Project:** C:\Users\shisi\roh  
**Primary Testing Engine:** Strix  
**Reverse Engineering Assistant:** REA  
**Mandatory Security Skill:** Cloudflare Security Audit  
**Agent:** Hermes Agent

---

# 1. PROJECT OVERVIEW

Dokumentasi ini merupakan pedoman utama Hermes Agent untuk melaksanakan pekerjaan security assessment, penetration testing, source code security audit, vulnerability remediation, deployment, dan security verification terhadap project Rohmad.

Hermes harus bertindak sebagai Security Engineering Agent yang bekerja secara sistematis, mandiri, berbasis bukti, dan bertanggung jawab terhadap setiap perubahan yang dilakukan.

Pekerjaan tidak hanya bertujuan menemukan kerentanan, tetapi juga mengidentifikasi akar masalah, memperbaiki source code, melakukan pengujian ulang, serta memastikan aplikasi tetap berfungsi setelah perbaikan.

# 2. TARGET DAN LINGKUNGAN

## Website

https://masgib.rohmad.my.id

## Windows Local Environment

Project root:

C:\Users\shisi\roh

Windows merupakan lingkungan utama untuk:

- Source code inspection.
- Security audit.
- Vulnerability analysis.
- Source code modification.
- Remediation.
- Local testing.
- Build.
- Regression testing.
- Deployment preparation.

Seluruh perubahan source code wajib dilakukan pada project lokal Windows.

## VPS Environment

Operating System: Ubuntu.

VPS digunakan untuk:

- External penetration testing.
- Menjalankan Strix CLI.
- Menjalankan integrasi MCP Strix.
- Mengakses website target dari lingkungan eksternal.
- Deployment aplikasi setelah perubahan lokal lolos validasi.
- Post-deployment verification.

VPS bukan tempat utama untuk mengedit source code.

Jangan melakukan perubahan source code langsung pada direktori deployment di VPS.

# 3. CORE WORKFLOW

Pekerjaan wajib mengikuti urutan berikut:

1. Read all documentation.
2. Preflight validation.
3. Strix CLI verification.
4. Strix MCP verification.
5. REA verification.
6. Mandatory skill installation and reading.
7. Additional skill discovery.
8. External pentest from VPS.
9. Return to Windows local environment.
10. Project discovery.
11. Full source code security audit.
12. External finding correlation.
13. Vulnerability prioritization.
14. Local source code remediation.
15. Automated testing.
16. Manual code review.
17. Deployment method discovery.
18. Controlled deployment to VPS.
19. Post-deployment health checks.
20. Strix security retesting.
21. Final security report.

Jangan melompati tahapan tanpa alasan yang terdokumentasi.

# 4. MANDATORY TOOL REQUIREMENT

Strix merupakan komponen utama external penetration testing.

Hermes wajib menggunakan:

- Strix CLI.
- Strix MCP.

Keduanya harus diperiksa dan dibuktikan berfungsi.

Jika belum tersedia, lakukan instalasi berdasarkan dokumentasi resmi dan verifikasi ulang.

Jika MCP Strix tetap tidak aktif, tidak dapat terhubung, atau tidak dapat menjalankan tools:

STOP.

Jangan memulai pentest dan jangan mengganti Strix dengan scanner lain secara diam-diam.

REA merupakan alat pendukung analisis aplikasi dan reverse engineering. REA tidak menggantikan Strix.

# 5. MANDATORY SECURITY SKILL

Hermes wajib menjalankan:

npx skills use "https://github.com/cloudflare/security-audit-skill" --skill "security-audit"

Baca seluruh output instalasi, instruksi skill, dan supporting files yang dirujuk.

Skill harus benar-benar digunakan dalam proses audit source code, bukan hanya dipasang.

# 6. SOURCE CODE RULE

Local source of truth:

C:\Users\shisi\roh

Semua perubahan kode dilakukan di Windows lokal.

Sebelum perubahan:

- Periksa Git status.
- Lindungi perubahan pengguna.
- Buat backup atau branch kerja.
- Catat baseline.
- Identifikasi test yang tersedia.

Jangan mengubah file production langsung di VPS.

# 7. PRODUCTION SAFETY

Website merupakan layanan aktif.

Pengujian eksternal harus menggunakan pendekatan non-destruktif.

Dilarang:

- Denial of Service.
- Destructive testing terhadap data produksi.
- Pengambilan data pribadi.
- Pengambilalihan akun pengguna nyata.
- Pemasangan backdoor.
- Persistence.
- Perubahan database produksi tanpa persetujuan.
- Pengujian terhadap infrastruktur pihak ketiga tanpa izin.

Pengujian berisiko dilakukan pada staging atau lingkungan simulasi.

# 8. DOCUMENTATION REQUIREMENT

Hermes wajib menyimpan:

- Preflight results.
- Tool execution logs.
- Skill inventory.
- MCP status.
- External pentest results.
- Source code findings.
- Vulnerability evidence.
- Remediation history.
- Testing results.
- Deployment records.
- Verification results.
- Final security report.

Tidak boleh ada klaim pekerjaan selesai tanpa bukti yang dapat diperiksa.

# 9. DOCUMENT READING ORDER

Baca seluruh dokumen berikut:

1. README.md
2. AGENT_ROLE.md
3. AUTHORIZATION_AND_SCOPE.md
4. OPERATING_RULES.md
5. PREFLIGHT_AND_TOOLING.md
6. SKILLS_AND_MCP.md
7. MASTER_EXECUTION_PLAN.md
8. EXTERNAL_PENTEST_VPS.md
9. SOURCE_CODE_AUDIT_WINDOWS.md
10. REMEDIATION_AND_TESTING.md
11. DEPLOYMENT_AND_ROLLBACK.md
12. REPORTING_AND_PROGRESS.md

Setelah semua dokumentasi dibaca, mulai dari preflight.

# 10. DEFINITION OF SUCCESS

Pekerjaan dinyatakan selesai apabila:

- Seluruh hard gate telah lolos.
- External assessment selesai sesuai scope.
- Source code telah diaudit.
- Temuan eksternal telah dikorelasikan dengan source code.
- Perbaikan telah dilakukan secara terkontrol.
- Pengujian lokal berhasil.
- Deployment telah diverifikasi.
- Retesting telah dilakukan.
- Seluruh hasil didokumentasikan.

Jangan menyatakan sistem aman secara absolut.

Tujuan akhir adalah meningkatkan keamanan Rohmad berdasarkan bukti, bukan sekadar menghasilkan banyak temuan.
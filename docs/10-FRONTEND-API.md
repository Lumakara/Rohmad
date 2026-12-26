# 10 Frontend → API Laravel

- Lapisan HTTP tunggal: `src/lib/api.ts` (`apiFetch`, `ensureCsrfCookie`, `apiMe`, `apiLogin`, `apiRegister`, `apiLogout`, `apiServices`, `apiService`, `apiCreateConsultation`).
- Base URL: `VITE_API_URL` (kosong = mode offline/fallback seed lokal).
- Setiap panggilan mutasi memanggil `ensureCsrfCookie()` sebelum `POST`/`PUT`/`DELETE`.
- `SessionContext.tsx` (`src/context/SessionContext.tsx`) mengelola sesi login via `apiLogin`/`apiRegister`/`apiLogout` dan sinkronisasi `GET /me`.
- Google login diarahkan ke `/auth/google?redirect_to=<origin>`.
- Katalog layanan dari `src/lib/catalog.ts` memanggil `apiServices()`.
- Modul admin CRUD/ops/invoice/monitor belum dipindahkan ke API Laravel (belum punya endpoint backend yang cocok).

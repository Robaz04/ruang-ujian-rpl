# TASKS — Aplikasi RUANG UJIAN RPL

Sumber kebenaran: `docs/PRD.md`. Dokumen ini adalah rencana kerja bertahap untuk agen. Rujukan `PRD §x` menunjuk ke bagian PRD, `BR-xx` ke aturan bisnis di PRD §5.

Legenda: `[x]` selesai · `[ ]` belum · tiap tugas punya ID (mis. `T3.2`) untuk dirujuk di commit.

---

## Protokol Kerja Agen (baca dulu, berlaku untuk semua tugas)

1. **Satu milestone per sesi.** Kerjakan hanya milestone yang diminta. Jangan loncat ke milestone berikutnya.
2. **Plan dulu.** Sebelum mengubah kode, tulis rencana singkat (file yang disentuh, urutan langkah) dan tunggu persetujuan.
3. **Patuhi PRD.** Jangan menambah fitur, library besar, atau mengubah aturan bisnis di luar PRD. Jika PRD ambigu atau bertentangan dengan kenyataan teknis, **berhenti dan tanyakan**, jangan menebak.
4. **Invariant keamanan (tidak boleh dilanggar, PRD §3 dan §11):**
   - `src/server/soal.ts` (SOAL + KUNCI) memakai `import 'server-only'` dan tidak pernah diimpor komponen client.
   - `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `KEY_SECRET` tidak pernah berawalan `NEXT_PUBLIC_` dan tidak pernah dikirim ke client.
   - Semua akses data lewat server (Route Handler). Client tidak memanggil tabel Supabase langsung, kecuali Realtime pada `config_ujian` dengan anon key.
   - Semua tabel: RLS aktif. Grant hanya ke `service_role`; `anon` hanya `select` pada `config_ujian`.
   - Respons yang memuat soal memakai `Cache-Control: no-store`. Skor tidak pernah dikirim ke sisi mahasiswa.
5. **Skema hanya berubah lewat file migration** di `supabase/migrations/`. Supabase MCP dipakai untuk menerapkan migration ke project **dev**, memeriksa hasil (`list_tables`, advisor keamanan), dan membaca log. Jangan ubah skema secara ad-hoc lewat MCP.
6. **Performa:** UI ujian harus ringan. Tanpa animasi berat dan tanpa library UI besar. Gunakan Tailwind dan komponen sederhana.
7. **Definition of Done (tiap tugas):** `npm run typecheck`, `npm run lint`, `npm run test` hijau; acceptance criteria tugas terpenuhi; tidak ada `console.log` debug; commit kecil dengan pesan `T<ID>: <ringkas>`.
8. **Versi framework:** ikuti konvensi versi Next.js yang terpasang. Contoh: pada Next.js 16 ke atas file penjaga rute bernama `proxy.ts` (sebelumnya `middleware.ts`). Cek versi di `package.json` dan dokumentasinya sebelum menulis.
9. Jangan membaca atau mencetak isi `.env.local`. Gunakan `.env.example` sebagai acuan.

---

## M0 — Setup Awal (SELESAI)

- [x] T0.1 Buat project Next.js (App Router, TypeScript) dengan Tailwind dan ESLint
- [x] T0.2 Buat repo GitHub dan push commit awal
- [x] T0.3 Buat project Supabase (dev); pengaturan: Data API aktif, auto-expose tabel baru nonaktif, automatic RLS aktif
- [x] T0.4 Install klien Supabase
- [x] T0.5 Buat env Supabase di `.env.local`
- [x] T0.6 Sambungkan Supabase MCP ke harness

---

## M1 — Fondasi (PRD §3, §8, §11, §18)

> Prompt pembuka: "Kerjakan M1 dari TASKS.md. Baca docs/PRD.md dulu, tulis rencana, tunggu persetujuan saya, lalu kerjakan T1.1 sampai T1.9 berurutan."

- [x] **T1.1 Dokumentasi di repo.** pastikan PRD ada di `docs/PRD.md`, dan `TASKS.md` ada.
- [x] **T1.2 Dependensi dan script.** Install: `jose`, `bcryptjs`, `zod`, `server-only`; dev: `vitest`, `tsx`. Tambahkan script `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `check` (typecheck + lint + test), `seed:mhs`, `seed:admin`. Pastikan path alias `@/` ke `src/`.
- [x] **T1.3 Struktur folder** sesuai PRD §3: `src/server/{soal,auth,kunci,acak,finalize,db}.ts` (boleh kerangka kosong dengan komentar tujuan), `src/lib/`, `src/types/`, `scripts/`, `docs/`.
- [x] **T1.4 Migration awal** `supabase/migrations/0001_init.sql`: seluruh tabel dari PRD §8 + `enable row level security` eksplisit di setiap tabel + policy `select using (true)` pada `config_ujian` + blok grant:
  - `grant select, insert, update, delete` pada semua tabel ke `service_role`;
  - `grant select on public.config_ujian to anon;`
  - `alter publication supabase_realtime add table public.config_ujian;`
  
  Terapkan ke project dev lewat Supabase MCP. *Acceptance:* `list_tables` menunjukkan 5 tabel ber-RLS; advisor keamanan tidak melaporkan tabel tanpa RLS; baris `config_ujian` id=1 ada.
- [x] **T1.5 Env dan validasi.** Buat `.env.example` (PRD §18, tanpa nilai) dan `src/server/env.ts` yang memvalidasi env server dengan zod (gagal cepat jika kurang). Pastikan `.env*` masuk `.gitignore` (kecuali `.env.example`). `JWT_SECRET` dan `KEY_SECRET` berbeda, minimal 32 karakter (catat cara membuatnya di README: `openssl rand -base64 32`).
- [x] **T1.6 Klien Supabase.** `src/server/db.ts` (service role, `server-only`) dan `src/lib/supabase-browser.ts` (anon key, hanya untuk Realtime). Matikan persist session/auto refresh pada klien server.
- [x] **T1.7 Tipe dan soal contoh.** `src/types/` berisi tipe `Soal`, `Pilihan`, status enum, dan skema zod request/response API (PRD §9). `src/server/soal.ts` berisi 5 soal dummy (`{id, pertanyaan, pilihan: [{id, teks}]}`) dan `KUNCI: Record<string, string>`. *Acceptance:* ada tes yang memastikan tiap `KUNCI[id]` merujuk ke id opsi yang valid.
- [x] **T1.8 Script seed.** `scripts/seed-mahasiswa.ts` (baca CSV `npm,nama` lalu insert dengan `password_hash = bcrypt(npm)`, idempoten via upsert) dan `scripts/seed-admin.ts` (username dan password dari argumen/env). Sediakan `scripts/contoh-mahasiswa.csv` dengan 5 data dummy. Jalankan lewat `tsx --env-file=.env.local`.
- [x] **T1.9 Verifikasi RLS.** Tes/skrip yang memakai **anon key** untuk membaca `mahasiswa`, `jawaban_mhs`, `admin`, `log_pelanggaran` dan memastikan ditolak atau kosong, sementara `config_ujian` bisa dibaca. (Acceptance PRD §16 nomor 2.)

---

## M2 — Autentikasi (PRD §5 BR-01 s.d. BR-03, §9)

> Prompt pembuka: "Kerjakan M2 dari TASKS.md (T2.1 sampai T2.6). Ikuti BR-01, BR-02, BR-03. Tulis rencana dulu."

- [ ] **T2.1 `src/server/auth.ts`.** Tanda tangan dan verifikasi JWT (`jose`, HS256) untuk dua cookie berbeda (`mhs_session`, `admin_session`; httpOnly, Secure di production, SameSite=Lax; masa berlaku 6 jam dan 12 jam). Helper `requireMahasiswa()` dan `requireAdmin()` yang memverifikasi JWT **dan** mencocokkan `session_token` dengan DB (mahasiswa). Dipakai di setiap Route Handler, tidak mengandalkan proxy/middleware saja.
- [ ] **T2.2 `POST /api/auth/login`** (BR-01..03): cek `blokir_login_sampai`; bandingkan bcrypt (tetap lakukan perbandingan semu bila NPM tidak ada agar waktu respons seragam); gagal: `gagal_login++`, blokir 60 detik setelah 5 kali; sukses: reset counter, buat `session_token` baru, dan jika `status_mhs = MENGERJAKAN` ubah ke `TERKUNCI` + `jumlah_pelanggaran++` + log `LOGIN_GANDA`. Pesan error generik.
- [ ] **T2.3 Logout** mahasiswa dan admin; `POST /api/admin/login` dengan aturan blokir yang sama (simpan counter admin secara sederhana, mis. kolom tambahan di tabel `admin` lewat migration baru jika dibutuhkan).
- [ ] **T2.4 Penjaga rute.** `proxy.ts`/`middleware.ts` (sesuai versi Next) untuk redirect halaman mahasiswa ke `/login` dan halaman admin ke `/admin/login` bila tidak ada cookie. Ini hanya lapisan UX; keamanan sesungguhnya di T2.1.
- [ ] **T2.5 UI login** mahasiswa (`/login`) dan admin (`/admin/login`): form sederhana, error generik "NPM atau password salah", state loading. Tanpa library UI tambahan.
- [ ] **T2.6 Tes** (Vitest, dengan DB dev atau mock klien): login benar/salah, blokir 60 detik, login kedua membuat token lama invalid, login saat `MENGERJAKAN` menghasilkan `TERKUNCI` + log, `SELESAI` tetap `SELESAI`.

---

## M3 — Siklus Ujian Admin, Penilaian Murni, dan Waiting Room (PRD §5 BR-07..10, §6, §10)

> Catatan urutan: penilaian murni (`finalize`) dikerjakan di sini agar bisa dites sejak awal; endpoint dan UI rekap tetap di M6.
>
> Prompt pembuka: "Kerjakan M3 dari TASKS.md (T3.1 sampai T3.7). Tulis rencana dulu."

- [ ] **T3.1 `finalize.ts` murni.** Fungsi `hitungSkor(jawaban, soal, kunci)` → `{benar, total, skor}` (skor = `round(benar/total*100)`, tanpa pengurangan), `finalizeMahasiswa(npm)` (update kondisional `MENGERJAKAN|TERKUNCI` → `SELESAI`, idempoten), `finalizeAll()` (bulk, hanya status aktif). *Tes:* semua benar=100, semua salah=0, sebagian, jawaban dengan id tidak dikenal diabaikan, pemanggilan ganda tidak mengubah hasil.
- [ ] **T3.2 Helper konfigurasi** `src/server/ujian.ts`: `getConfig()`, `waktuServer()`, dan `cekDeadline()` yang, bila `BERJALAN` dan sekarang ≥ `waktu_berakhir`, mengubah ke `SELESAI` dengan update kondisional lalu memanggil `finalizeAll()` (BR-09). Fungsi ini dipanggil dari `/api/status`, `/api/admin/monitor`, dan endpoint autosave/submit.
- [ ] **T3.3 Endpoint admin siklus ujian:** `POST /api/admin/start` (BR-10; tolak jika `BERJALAN`; validasi durasi), `POST /api/admin/extend` (BR-07; hanya `BERJALAN`), `POST /api/admin/stop` (BR-08, memanggil `finalizeAll`). Semua `requireAdmin()` dan validasi zod.
- [ ] **T3.4 `GET /api/status`** (PRD §9): `{config:{status,waktu_berakhir}, mhs:{nama,status_mhs}, server_now}` + `cekDeadline()`.
- [ ] **T3.5 Hook jam server** `useServerClock`: hitung `offset = server_now - Date.now()`, resync tiap 60 detik dan saat config berubah, keluarkan `sisaMs`. Tes unit untuk perhitungan.
- [ ] **T3.6 Waiting room** (`/`): nama mahasiswa, tombol "Mulai Ujian" nonaktif dengan teks "Ujian Belum Dimulai" sampai `BERJALAN`; berlangganan Realtime `config_ujian` dengan polling fallback 5–10 detik. Mahasiswa `SELESAI` melihat pesan "Anda telah melaksanakan ujian ini…" (PRD §14) dan tombol tidak muncul.
- [ ] **T3.7 Dashboard admin v1** (`/admin/dashboard`): input durasi, tombol Start, Extend (+5, +10, custom), Stop (dialog konfirmasi), countdown memakai `useServerClock`. Tabel mahasiswa menyusul di M6.

---

## M4 — Ruang Ujian (PRD §5 BR-04..06, BR-15..17, §7, §10)

> Prompt pembuka: "Kerjakan M4 dari TASKS.md (T4.1 sampai T4.7). Tulis rencana dulu. Ingat invariant: soal tidak boleh bocor ke bundle client."

- [ ] **T4.1 `acak.ts`** (PRD §10): `mulberry32`, `fisherYates`, `soalUntuk(seed)`. *Tes:* seed sama menghasilkan urutan sama, seed beda menghasilkan urutan beda, hasil tidak pernah memuat kunci, semua soal dan opsi tetap lengkap (tidak ada yang hilang atau duplikat).
- [ ] **T4.2 `POST /api/ujian/mulai`** (BR-04/05): validasi syarat; pertama kali: buat `seed`, `status_mhs = MENGERJAKAN`, `mulai_at`, baris `jawaban_mhs`; resume: kirim ulang soal dengan seed sama + jawaban dan flag tersimpan; `TERKUNCI`: hanya `{status:'TERKUNCI'}` tanpa soal. Header `no-store`. Kode error: `SUDAH_SELESAI`, `BELUM_DIMULAI`, `WAKTU_HABIS`. Race klik ganda aman (update kondisional pada `seed is null`).
- [ ] **T4.3 `PUT /api/ujian/autosave`** (BR-15): validasi id soal dan id opsi terhadap `SOAL`; tolak jika status bukan `MENGERJAKAN` atau waktu lewat; ganti seluruh map; ukuran payload dibatasi.
- [ ] **T4.4 Halaman ujian** (`/ujian`): render soal (opsi ditampilkan sebagai huruf A–D menurut posisi acak, jawaban disimpan dengan **id opsi asli**), Prev/Next, grid nomor (terjawab/kosong/di-flag), tombol Flag, countdown, indikator "Tersimpan/Belum tersimpan". State soal hanya dari respons `/mulai`.
- [ ] **T4.5 Hook autosave** `useAutosave`: debounce ±20 detik bila ada perubahan, retry dengan backoff saat gagal, flush saat submit; indikator status simpan.
- [ ] **T4.6 Submit dan halaman akhir:** tombol Submit; jika ada soal kosong tampilkan konfirmasi (teks PRD §14); `POST /api/ujian/submit` (BR-16: grace 30 detik, idempoten, memanggil `finalizeMahasiswa`); redirect ke `/selesai` tanpa menampilkan skor. Auto-submit saat `sisaMs <= 0`.
- [ ] **T4.7 Tes dan pemeriksaan bundle:** tes API untuk mulai/resume/autosave/submit; skrip `scripts/cek-bundle.ts` yang membangun app dan memastikan teks soal dan string kunci **tidak** ada di `.next/static` (Acceptance PRD §16 nomor 1).

---

## M5 — Anti-Curang dan Kunci Bypass (PRD §5 BR-12..14, §10)

> Prompt pembuka: "Kerjakan M5 dari TASKS.md (T5.1 sampai T5.6). Tulis rencana dulu."

- [ ] **T5.1 `kunci.ts`** (PRD §10): `kodeBypass`, `kodeSaatIni`, `verifikasi` (window sekarang dan sebelumnya, `timingSafeEqual`). *Tes:* kode deterministik per (npm, window), berbeda antar NPM, berubah antar window, diterima di window sebelumnya, ditolak dua window lalu, input panjang/pendek/non-digit ditolak tanpa error.
- [ ] **T5.2 `POST /api/ujian/kunci`** (BR-12): hanya transisi `MENGERJAKAN` → `TERKUNCI` yang menambah `jumlah_pelanggaran` dan menulis `log_pelanggaran`; request beruntun tidak menghitung ganda; menerima jawaban terakhir (opsional) dan menyimpannya.
- [ ] **T5.3 `POST /api/ujian/buka`** (BR-13): cek `blokir_kunci_sampai`; verifikasi kode; salah: `gagal_kunci++` + log `KUNCI_SALAH`, blokir 60 detik setelah 5 kali; benar: reset counter, status `MENGERJAKAN`, kirim soal seperti `/mulai`.
- [ ] **T5.4 Detektor client** `useAntiCurang`: dengarkan `blur`, `visibilitychange` (hidden), `pagehide`; saat terpicu: sembunyikan soal seketika (state lokal), flush autosave, panggil `/kunci`; tangani kegagalan jaringan dengan tetap mengunci secara lokal dan mencoba ulang.
- [ ] **T5.5 Overlay terkunci:** layar penuh tidak bisa ditutup, input 6 digit, pesan error sesuai PRD §14, tidak ada soal di DOM saat terkunci. Refresh saat terkunci menampilkan overlay yang sama (BR-14).
- [ ] **T5.6 Deterrent ringan** pada halaman ujian: `user-select: none` untuk soal dan opsi, blok context menu dan shortcut salin. Tanpa library; jangan memengaruhi input kunci.
- [ ] **T5.7 Tes alur:** pelanggaran → terkunci → refresh tetap terkunci tanpa soal → kunci benar membuka → jawaban lama tetap ada; login ganda saat `MENGERJAKAN` (dari M2) berujung terkunci.

---

## M6 — Monitor, Reset, dan Rekap (PRD §4.2, §7, §9)

> Prompt pembuka: "Kerjakan M6 dari TASKS.md (T6.1 sampai T6.5). Tulis rencana dulu."

- [ ] **T6.1 `GET /api/admin/monitor`:** config, `server_now`, ringkasan jumlah per status, daftar mahasiswa (npm, nama, status, pelanggaran) plus kunci bypass dan sisa detik **hanya** untuk `TERKUNCI`; memanggil `cekDeadline()`.
- [ ] **T6.2 Tabel monitor di dashboard:** polling 3 detik, filter status, pencarian NPM/nama, kunci dan hitung mundur per mahasiswa terkunci, badge jumlah pelanggaran.
- [ ] **T6.3 `POST /api/admin/reset-mahasiswa`** (BR-11): hapus skor, `jumlah_benar`, seed, jawaban, counter, `session_token`; status `BELUM_MULAI`. Dialog konfirmasi di UI, begitu juga untuk Stop.
- [ ] **T6.4 Rekap nilai:** `GET /api/admin/rekap?format=json|csv` dan halaman `/admin/rekap` (NPM, nama, skor, jumlah benar, pelanggaran, waktu mulai dan selesai) dengan tombol Export CSV. CSV aman dari injeksi formula (awali sel berawalan `= + - @` dengan `'`).
- [ ] **T6.5 Tes:** monitor tidak membocorkan kunci untuk status selain `TERKUNCI`; reset mengembalikan mahasiswa ke awal dan menginvalidasi sesi lamanya; Start ulang tidak mengubah mahasiswa `SELESAI`; rekap sesuai hitungan manual.

---

## M7 — Hardening, Uji, dan Deploy (PRD §11, §12, §16)

> Prompt pembuka: "Kerjakan M7 dari TASKS.md (T7.1 sampai T7.7). Tulis rencana dulu, dan laporkan temuan sebelum memperbaiki."

- [ ] **T7.1 Audit keamanan** dan laporan temuan: bundle client bebas soal/kunci; tidak ada secret berawalan `NEXT_PUBLIC_` selain URL dan anon key; semua Route Handler memanggil `requireMahasiswa/requireAdmin`; flag cookie benar; header `no-store` pada respons soal; RLS aktif dan advisor keamanan bersih; akses anon ke tabel selain `config_ujian` ditolak.
- [ ] **T7.2 Performa:** set region function ke Singapore (selaras Supabase), `maxDuration` untuk endpoint yang memanggil `finalizeAll`, periksa ukuran bundle halaman ujian, pastikan tidak ada fetch berulang yang tidak perlu. Catat p95 latensi autosave dan status.
- [ ] **T7.3 Skrip uji beban** `scripts/load-test.ts`: simulasi 100 login serentak, 100 `mulai` serentak, autosave berkala, dan submit/stop massal terhadap lingkungan dev/staging.
- [ ] **T7.4 Dry run skenario** (checklist di `docs/DRY-RUN.md`, dijalankan manual bersama teman): refresh paksa, Wi-Fi mati 1 menit, login ganda, extend saat ada yang terkunci, Stop dengan banyak peserta aktif, Start ulang, Reset satu mahasiswa. Cocokkan skor otomatis dengan hitungan manual.
- [ ] **T7.5 Deploy ke Vercel:** isi env, set region, gunakan project Supabase **produksi** terpisah dari dev (terapkan migration yang sama), pastikan RLS dan grant identik, jalankan seed produksi.
- [ ] **T7.6 Data asli:** ganti `soal.ts` dengan soal asli (cek id unik, id opsi valid, `KUNCI` lengkap), import daftar NPM asli lewat `seed:mhs`, hapus data dummy. Freeze deploy selama ujian (PRD §13).
- [ ] **T7.7 Runbook hari-H** `docs/RUNBOOK.md`: urutan persiapan, cara Start/Extend/Stop/Reset, apa yang dilakukan jika server lambat atau ada mahasiswa tidak bisa login, dan kontak darurat.

---

## Backlog (di luar PRD, hanya dikerjakan jika diminta)

- Penyimpanan soal di database (editor soal)
- Dukungan mobile browser
- Analitik hasil per soal
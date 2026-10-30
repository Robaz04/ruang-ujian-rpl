# PRD — Aplikasi Ujian Online Aman (CAT)

Versi 1.0 · 29 Oktober 2026 · Penyusun: Robaz · Status: Final, siap diimplementasikan

## 1. Ringkasan dan Tujuan

Aplikasi web ujian pilihan ganda real-time untuk ±90–100 mahasiswa yang mengerjakan serentak. Pencegahan curang diterapkan di level web dan penilaian dilakukan otomatis di server. Ujian bersifat sekali pakai; fitur mulai ulang hanya jaring pengaman bagi mahasiswa yang berhalangan hadir atau terkendala teknis.

**Tujuan**

- Ujian serentak dengan timer global yang adil, disinkronkan dengan jam server.
- Soal dan kunci jawaban tidak pernah bocor ke browser.
- Setiap perpindahan tab, jendela, atau aplikasi mengunci layar sampai pengawas memberi kunci bypass.
- Jawaban tersimpan otomatis sehingga aman dari refresh, jaringan putus, atau crash browser.
- Penilaian otomatis, konsisten, dan tidak bisa dimanipulasi dari client.
- Cepat dan ringan, cukup di free tier Supabase dan Vercel.

**Bukan tujuan (out of scope)**

- Editor atau bank soal (soal hard-coded), soal esai, proctoring kamera atau layar.
- Riwayat multi-sesi atau multi-kelas (ujian sekali pakai).
- Mahasiswa melihat skor atau pembahasan.
- Dukungan browser mobile (target: Chrome di laptop atau desktop).

## 2. Aktor dan Hak Akses

- **Mahasiswa**: login dengan NPM, menunggu di waiting room, mengerjakan ujian, submit. Tidak dapat melihat skor.
- **Admin/Pengawas**: login terpisah; mengontrol siklus ujian (mulai, extend, stop), memantau mahasiswa secara live, membaca kunci bypass, mereset mahasiswa, melihat dan mengekspor rekap nilai.

## 3. Arsitektur dan Prinsip Desain

Stack: Next.js (App Router) + TypeScript, Supabase (PostgreSQL + Realtime), Vercel. Region function Vercel disamakan dengan region Supabase (Singapore) agar latensi minimal bagi pengguna di Indonesia.

**Prinsip**

1. **Semua akses data lewat server.** Route Handler memakai service role key. RLS aktif di semua tabel tanpa policy; satu-satunya pengecualian adalah `select` publik pada `config_ujian` agar Supabase Realtime bisa dipakai di waiting room.
2. **Soal dan kunci hanya ada di modul server-only** (`import 'server-only'`). Client menerima soal hanya setelah syarat terpenuhi, tanpa kunci, dengan header `Cache-Control: no-store`.
3. **Jam server adalah sumber waktu tunggal.** Client hanya menghitung offset untuk tampilan countdown.
4. **State ada di server.** Status mahasiswa, seed pengacakan, dan jawaban selalu bisa dipulihkan setelah refresh.
5. **Finalisasi satu pintu.** Submit manual, waktu habis, dan Stop admin memakai fungsi `finalizeMahasiswa` yang sama dan idempoten.

**Struktur folder (usulan)**

```
src/
  app/
    login/  ujian/  selesai/                 (mahasiswa)
    admin/login/  admin/dashboard/  admin/rekap/
    api/auth/*  api/ujian/*  api/admin/*
  server/
    soal.ts       SOAL dan KUNCI (server-only)
    auth.ts       JWT dan pengecekan session_token
    kunci.ts      HMAC bypass key
    acak.ts       PRNG ber-seed dan Fisher-Yates
    finalize.ts   penilaian, finalizeMahasiswa, finalizeAll
    db.ts         Supabase service client
  middleware.ts   proteksi rute
```

## 4. Alur Pengguna

### 4.1 Mahasiswa

1. Login (username NPM, password NPM) lalu masuk waiting room.
2. Waiting room: tombol “Mulai Ujian” nonaktif dengan teks “Ujian Belum Dimulai” sampai status ujian `BERJALAN`. Perubahan diterima lewat Supabase Realtime dengan polling fallback.
3. Klik “Mulai Ujian”: server membuat seed, mengacak soal dan opsi, lalu mengirim soal tanpa kunci. Layar ujian tampil.
4. Mengerjakan: navigasi bebas (Prev, Next, grid nomor), flag soal, autosave, countdown global.
5. Jika keluar dari halaman ujian: layar terkunci, mahasiswa meminta kunci ke pengawas lalu memasukkannya.
6. Submit: jika ada soal kosong tampil konfirmasi “Jawaban belum lengkap, yakin ingin mengakhiri ujian?”. Setelah sukses diarahkan ke halaman “Selamat, ujian Anda telah selesai”.
7. Mahasiswa yang sudah punya skor tidak bisa memulai lagi dan melihat pesan khusus (lihat bagian 14).

### 4.2 Admin

1. Login admin.
2. Dashboard: set durasi (menit), tekan “Start Exam”. Server mengisi `waktu_mulai` dan `waktu_berakhir`.
3. Memantau countdown, jumlah dan daftar mahasiswa per status, jumlah pelanggaran, serta kunci bypass per mahasiswa yang sedang terkunci (berganti tiap 2 menit, dengan penghitung mundur).
4. Aksi: Extend (tambah N menit), Stop (konfirmasi), Reset mahasiswa (konfirmasi), Start ulang setelah selesai.
5. Halaman rekap: tabel nilai dan tombol Export CSV.

## 5. Aturan Bisnis

- **BR-01 Login.** Username dan password sama-sama NPM. Password disimpan sebagai hash bcrypt. Lima kali gagal berturut-turut memblokir login NPM tersebut selama 60 detik.
- **BR-02 Satu sesi aktif.** Login sukses membuat `session_token` baru (uuid) yang disimpan di DB dan ditaruh di JWT (cookie httpOnly, Secure, SameSite=Lax). Sesi lama menjadi tidak valid pada request berikutnya dan diarahkan ke login dengan pesan “akun dipakai di perangkat lain”.
- **BR-03 Login ganda saat mengerjakan.** Jika login terjadi saat `status_mhs = MENGERJAKAN`, status langsung menjadi `TERKUNCI`, pelanggaran bertambah, dan dicatat sebagai `LOGIN_GANDA`. Mahasiswa butuh kunci bypass untuk lanjut. Pada status lain, login baru hanya mengganti sesi.
- **BR-04 Syarat mulai.** Boleh mulai jika status ujian `BERJALAN`, waktu server < `waktu_berakhir`, dan `status_mhs` belum `SELESAI`. Jika `status_mhs` sudah `MENGERJAKAN` atau `TERKUNCI`, request yang sama berfungsi sebagai resume.
- **BR-05 Terlambat.** Mahasiswa yang masuk terlambat tetap boleh mulai selama waktu masih berjalan. Waktu bersifat global, tanpa kompensasi.
- **BR-06 Waktu saat terkunci.** Timer tetap berjalan ketika mahasiswa terkunci.
- **BR-07 Extend.** Admin menambah N menit ke `waktu_berakhir`, hanya saat status `BERJALAN`. Semua client menyesuaikan countdown lewat Realtime atau polling.
- **BR-08 Stop manual.** Status ujian menjadi `SELESAI`. Semua mahasiswa berstatus `MENGERJAKAN` atau `TERKUNCI` difinalisasi (jawaban terakhir dinilai). Mahasiswa `BELUM_MULAI` tidak diberi skor dan tetap bisa ikut jika ujian dimulai ulang.
- **BR-09 Waktu habis.** Perlakuannya sama dengan Stop. Pemicu: request apa pun (mahasiswa atau admin) yang mendapati waktu server melewati `waktu_berakhir` memanggil `finalizeAll` (dijaga update kondisional `BERJALAN` ke `SELESAI` agar hanya jalan sekali). Client juga auto-submit saat countdown 0.
- **BR-10 Start ulang.** Admin mengatur durasi lalu Start. `waktu_mulai = now`, `waktu_berakhir = now + durasi`, status `BERJALAN`. Mahasiswa `SELESAI` tidak tersentuh dan tidak dapat mengerjakan lagi.
- **BR-11 Reset mahasiswa.** Aksi admin per mahasiswa: hapus skor, jawaban, seed, dan `session_token`, status kembali `BELUM_MULAI`. Dipakai untuk kendala teknis.
- **BR-12 Deteksi pelanggaran.** Event `blur`, `visibilitychange` (hidden), dan `pagehide` pada halaman ujian langsung menyembunyikan soal dan memanggil `/api/ujian/kunci`. Server mengubah `MENGERJAKAN` menjadi `TERKUNCI`, menambah `jumlah_pelanggaran`, dan menulis `log_pelanggaran`. Beberapa event beruntun hanya dihitung satu pelanggaran karena penghitungan hanya terjadi pada transisi `MENGERJAKAN` ke `TERKUNCI`.
- **BR-13 Buka kunci.** Mahasiswa memasukkan kode 6 digit. Valid menjadi `MENGERJAKAN` dan soal dikirim ulang. Lima kali salah berturut-turut memblokir percobaan selama 60 detik.
- **BR-14 Persistensi.** Status terkunci disimpan di server. Refresh (F5) tidak menghilangkan kunci, dan saat terkunci server tidak mengirim soal.
- **BR-15 Autosave.** Jawaban dan flag disimpan ke `jawaban_mhs` kira-kira tiap 20 detik jika ada perubahan, saat submit, dan saat melapor pelanggaran. Server menolak simpan jika status bukan `MENGERJAKAN` atau waktu sudah lewat.
- **BR-16 Submit.** Diterima hingga `waktu_berakhir` + grace 30 detik. Idempoten: submit kedua tidak mengubah apa pun.
- **BR-17 Penilaian.** `skor = round(jumlah_benar / jumlah_soal × 100)`, tanpa pengurangan untuk jawaban salah. Dihitung hanya di server dari jawaban tersimpan dan kunci.
- **BR-18 Kerahasiaan skor.** Skor tidak pernah dikirim ke sisi mahasiswa.

## 6. State Machine

**Ujian (`config_ujian.status`)**

- `BELUM_MULAI` → `BERJALAN`: admin Start.
- `BERJALAN` → `SELESAI`: admin Stop atau waktu habis (BR-08, BR-09).
- `SELESAI` → `BERJALAN`: admin Start ulang (BR-10).
- Extend hanya valid saat `BERJALAN`.

**Mahasiswa (`mahasiswa.status_mhs`)**

- `BELUM_MULAI` → `MENGERJAKAN`: klik Mulai Ujian yang valid.
- `MENGERJAKAN` → `TERKUNCI`: pelanggaran atau login ganda.
- `TERKUNCI` → `MENGERJAKAN`: kunci bypass valid.
- `MENGERJAKAN` atau `TERKUNCI` → `SELESAI`: submit, Stop, atau waktu habis.
- `SELESAI` bersifat terminal, kecuali aksi Reset mahasiswa oleh admin.

## 7. Spesifikasi Layar

**Mahasiswa**

- **/login**: field NPM dan password, pesan error generik (tidak membedakan NPM salah atau password salah).
- **Waiting room**: nama mahasiswa, tombol Mulai Ujian (disabled atau aktif), pesan sesuai status.
- **/ujian**: teks soal, opsi (huruf A–D ditampilkan menurut posisi acak), tombol Prev/Next/Flag, grid nomor soal (status: terjawab, kosong, di-flag), countdown, indikator “Tersimpan” atau “Belum tersimpan”, tombol Submit. Teks dan opsi dibuat tidak bisa diseleksi dan context menu dinonaktifkan sebagai deterrent (bukan pengaman utama).
- **Overlay terkunci**: layar penuh, tidak dapat ditutup, memuat input kunci 6 digit dan pesan error. Tidak ada soal di DOM.
- **/selesai**: pesan sukses tanpa skor.

**Admin**

- **Dashboard**: kartu status ujian, countdown, input durasi, tombol Start, Extend (+5, +10, atau custom), Stop. Ringkasan jumlah per status. Tabel mahasiswa (NPM, nama, status, pelanggaran, kunci bypass untuk yang `TERKUNCI` beserta sisa detik), filter dan pencarian, tombol Reset per baris. Polling tiap 3 detik.
- **Rekap**: tabel NPM, nama, skor, jumlah benar, pelanggaran, waktu mulai dan selesai, tombol Export CSV.

## 8. Skema Database

-- hanya server (service_role) yang boleh akses tabel kita
grant select, insert, update, delete
  on public.config_ujian, public.mahasiswa, public.jawaban_mhs,
     public.admin, public.log_pelanggaran
  to service_role;

-- khusus waiting room (Realtime): anon boleh baca config_ujian saja
grant select on public.config_ujian to anon;
alter publication supabase_realtime add table public.config_ujian;

```sql
create table config_ujian (
  id integer primary key default 1 check (id = 1),
  status varchar(20) not null default 'BELUM_MULAI',  -- BELUM_MULAI | BERJALAN | SELESAI
  durasi_menit integer not null default 60,
  waktu_mulai timestamptz,
  waktu_berakhir timestamptz,                          -- extend = geser kolom ini
  updated_at timestamptz not null default now()
);
insert into config_ujian (id, status) values (1, 'BELUM_MULAI');

create table mahasiswa (
  npm varchar(50) primary key,
  password_hash varchar(255) not null,
  nama varchar(100) not null,
  status_mhs varchar(20) not null default 'BELUM_MULAI', -- BELUM_MULAI | MENGERJAKAN | TERKUNCI | SELESAI
  skor integer,
  jumlah_benar integer,
  seed integer,
  session_token uuid,
  jumlah_pelanggaran integer not null default 0,
  gagal_login integer not null default 0,
  blokir_login_sampai timestamptz,
  gagal_kunci integer not null default 0,
  blokir_kunci_sampai timestamptz,
  mulai_at timestamptz,
  selesai_at timestamptz,
  created_at timestamptz not null default now()
);
create index on mahasiswa (status_mhs);

create table jawaban_mhs (
  npm varchar(50) primary key references mahasiswa(npm) on delete cascade,
  list_jawaban jsonb not null default '{}'::jsonb,  -- {"101":"B"} (id soal : id opsi asli)
  ditandai jsonb not null default '[]'::jsonb,       -- id soal yang di-flag
  updated_at timestamptz not null default now()
);

create table admin (
  username varchar(50) primary key,
  password_hash varchar(255) not null
);

create table log_pelanggaran (
  id bigint generated always as identity primary key,
  npm varchar(50) not null references mahasiswa(npm) on delete cascade,
  jenis varchar(30) not null,   -- BLUR | TAB_HIDDEN | LOGIN_GANDA | KUNCI_SALAH
  created_at timestamptz not null default now()
);
create index on log_pelanggaran (npm);

alter table config_ujian enable row level security;
alter table mahasiswa enable row level security;
alter table jawaban_mhs enable row level security;
alter table admin enable row level security;
alter table log_pelanggaran enable row level security;
create policy config_publik_select on config_ujian for select using (true);
```

Catatan: opsi pada soal punya id tetap (misalnya `A`, `B`, `C`, `D` sebagai id, bukan posisi tampil). Jawaban disimpan memakai id asli, sehingga pengacakan opsi tidak memengaruhi penilaian.

## 9. Spesifikasi API

Semua endpoint mengembalikan JSON. Endpoint mahasiswa membutuhkan cookie sesi mahasiswa yang valid (JWT dan `session_token` cocok dengan DB). Endpoint admin membutuhkan cookie sesi admin.

**Mahasiswa**

- `POST /api/auth/login` {npm, password}: cek blokir, verifikasi bcrypt, buat `session_token`, terapkan BR-03, set cookie. Salah: tambah `gagal_login`.
- `POST /api/auth/logout`: hapus cookie.
- `GET /api/status`: mengembalikan {config: {status, waktu\_berakhir}, mhs: {nama, status\_mhs}, server\_now}. Memicu `finalizeAll` jika waktu sudah habis (BR-09).
- `POST /api/ujian/mulai`: terapkan BR-04. Pertama kali: buat `seed`, set `MENGERJAKAN`, `mulai_at`, buat baris `jawaban_mhs`. Mengembalikan {soal (acak, tanpa kunci), jawaban, ditandai, waktu\_berakhir, server\_now}. Jika `TERKUNCI` hanya mengembalikan {status: 'TERKUNCI'}. Error: `SUDAH_SELESAI`, `BELUM_DIMULAI`, `WAKTU_HABIS`.
- `PUT /api/ujian/autosave` {jawaban, ditandai}: validasi id soal dan opsi, status, dan deadline (BR-15). Mengganti seluruh map.
- `POST /api/ujian/kunci` {jenis, jawaban?, ditandai?}: terapkan BR-12 dan opsional menyimpan jawaban terakhir.
- `POST /api/ujian/buka` {kode}: terapkan BR-13. Sukses mengembalikan seperti `mulai`.
- `POST /api/ujian/submit` {jawaban?, ditandai?}: simpan jawaban terakhir, panggil `finalizeMahasiswa`. Idempoten.

**Admin**

- `POST /api/admin/login`, `POST /api/admin/logout`.
- `POST /api/admin/start` {durasi\_menit}: BR-10. Ditolak jika status `BERJALAN`.
- `POST /api/admin/extend` {menit}: BR-07.
- `POST /api/admin/stop`: BR-08.
- `GET /api/admin/monitor`: config, server\_now, ringkasan jumlah per status, daftar mahasiswa beserta kunci bypass (hanya untuk `TERKUNCI`) dan sisa detik kunci. Juga memicu `finalizeAll` jika waktu habis.
- `POST /api/admin/reset-mahasiswa` {npm}: BR-11.
- `GET /api/admin/rekap?format=json|csv`: data nilai.

## 10. Algoritma Inti

**Kunci bypass (TOTP per mahasiswa)**

```ts
import { createHmac, timingSafeEqual } from 'crypto'

const PERIODE = 120_000

export function kodeBypass(npm: string, windowIdx: number): string {
  const mac = createHmac('sha256', process.env.KEY_SECRET!)
    .update(`${npm}:${windowIdx}`)
    .digest()
  const o = mac[mac.length - 1] & 0xf
  const n = (mac.readUInt32BE(o) & 0x7fffffff) % 1_000_000
  return String(n).padStart(6, '0')
}

export function kodeSaatIni(npm: string, now = Date.now()) {
  return kodeBypass(npm, Math.floor(now / PERIODE))
}

export function verifikasi(npm: string, input: string, now = Date.now()) {
  const w = Math.floor(now / PERIODE)
  return [w, w - 1].some((i) => {
    const a = Buffer.from(kodeBypass(npm, i))
    const b = Buffer.from(input.padEnd(6, ' ').slice(0, 6))
    return timingSafeEqual(a, b)
  })
}
```

Kode berganti tiap 2 menit, tidak disimpan di DB, dan hanya berlaku untuk NPM yang bersangkutan. Verifikasi menerima window sekarang dan window sebelumnya untuk toleransi pergantian.

**Pengacakan deterministik**

```ts
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function fisherYates<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function soalUntuk(seed: number) {
  const rnd = mulberry32(seed)
  return fisherYates(SOAL, rnd).map((s) => ({
    id: s.id,
    pertanyaan: s.pertanyaan,
    pilihan: fisherYates(s.pilihan, rnd), // tanpa kunci_jawaban
  }))
}
```

Seed yang sama selalu menghasilkan urutan yang sama, sehingga refresh dan resume konsisten. Karena itu `SOAL` tidak boleh diubah selama ujian berjalan.

**Penilaian**

```ts
export async function finalizeMahasiswa(npm: string) {
  const { list_jawaban } = await ambilJawaban(npm)
  const benar = SOAL.filter((s) => list_jawaban[s.id] === KUNCI[s.id]).length
  const skor = Math.round((benar / SOAL.length) * 100)
  // update kondisional agar idempoten dan aman dari race:
  // update mahasiswa set status_mhs='SELESAI', skor, jumlah_benar, selesai_at=now()
  //   where npm = $1 and status_mhs in ('MENGERJAKAN','TERKUNCI')
}
```

`finalizeAll` mengambil semua mahasiswa `MENGERJAKAN` atau `TERKUNCI`, menghitung di memori, lalu menyimpan dengan bulk upsert agar selesai dalam hitungan detik untuk ±100 mahasiswa.

**Timer client**

```ts
// saat load, dan resync tiap 60 detik atau saat config berubah
offset = server_now - Date.now()
sisaMs = waktu_berakhir - (Date.now() + offset)
```

Saat `sisaMs <= 0`, client memanggil submit otomatis. Server tetap menjadi penentu akhir.

## 11. Keamanan

- RLS aktif di semua tabel; client tidak pernah memegang service role key. Anon key hanya dipakai untuk Realtime pada `config_ujian`.
- `SOAL` dan `KUNCI` hanya di `src/server/soal.ts`, tidak diimpor oleh komponen client. Repo dibuat private.
- Password di-hash bcrypt (cost 10). Seed 100 akun lewat script yang meng-hash NPM, bukan insert plaintext. Akun admin juga di-seed lewat script.
- Cookie: httpOnly, Secure, SameSite=Lax. Masa berlaku sesi mahasiswa 6 jam dan admin 12 jam. `JWT_SECRET` dan `KEY_SECRET` kuat dan berbeda.
- Validasi di server: id soal dan id opsi pada autosave, status mahasiswa, status ujian, dan deadline.
- Rate limit login dan input kunci berbasis kolom DB (BR-01, BR-13).
- Respons soal memakai `Cache-Control: no-store`. Pesan error login generik.
- Deterrent di client (non-seleksi teks, blok context menu dan shortcut salin) hanya pelengkap, bukan pengaman utama.

## 12. Persyaratan Non-Fungsional

- **Kapasitas**: 100 mahasiswa dan 1–2 admin serentak. Koneksi Realtime ±101, di bawah batas free tier.
- **Latensi**: target p95 di bawah 300 ms untuk autosave dan status. Gunakan supabase-js (HTTP/PostgREST) agar tidak terkendala connection pool serverless.
- **Beban puncak**: saat Start, ±100 klik Mulai bersamaan. Soal dikirim sekali dan di-cache di state client.
- **Autosave**: payload kecil (map id soal ke id opsi), satu upsert per mahasiswa tiap ±20 detik.
- **Timeout**: set `maxDuration` function yang melakukan `finalizeAll` agar aman di plan Hobby.
- **Ketersediaan**: tidak ada cron; finalisasi dipicu request (BR-09).

## 13. Edge Case dan Penanganan

- **Refresh saat mengerjakan**: server mengembalikan soal dengan urutan sama beserta jawaban tersimpan.
- **Refresh saat terkunci**: overlay tampil lagi dan soal tidak dikirim.
- **Jaringan putus**: autosave dicoba ulang dan indikator menunjukkan “Belum tersimpan”. Jika waktu habis saat offline, server menilai dari autosave terakhir.
- **Blur dan visibilitychange bersamaan**: dihitung satu pelanggaran.
- **Extend saat ada yang terkunci**: countdown semua client menyesuaikan, tanpa kompensasi waktu terkunci.
- **Stop tidak sengaja**: ada dialog konfirmasi. Pemulihan: Reset mahasiswa yang terdampak lalu Start ulang.
- **Mahasiswa belum mulai saat Stop**: tetap `BELUM_MULAI`, bisa ikut Start ulang.
- **Submit ganda atau klik dua kali**: idempoten.
- **Jam client salah**: tidak berpengaruh karena memakai offset server.
- **Kunci kedaluwarsa saat diketik**: diterima jika berasal dari window sebelumnya.
- **Reset mahasiswa yang sedang aktif**: `session_token` dihapus sehingga sesi lamanya tidak valid.
- **Dua tab di browser yang sama**: berpindah antar tab sudah memicu kunci.
- **Perubahan soal saat ujian berjalan**: dilarang (freeze deploy selama ujian).

## 14. Pesan UI (Bahasa Indonesia)

- Belum dimulai: “Ujian Belum Dimulai”.
- Konfirmasi submit tidak lengkap: “Jawaban belum lengkap, yakin ingin mengakhiri ujian?”.
- Selesai: “Selamat, ujian Anda telah selesai”.
- Sudah pernah mengerjakan: “Anda telah melaksanakan ujian ini, jika Anda tidak melakukannya, silakan kontak administrator”.
- Sesi diambil alih: “Akun Anda sedang digunakan di perangkat lain. Silakan login kembali”.
- Terkunci: “Anda meninggalkan halaman ujian. Minta kunci kepada pengawas untuk melanjutkan”.
- Kunci salah: “Kunci tidak valid atau sudah kedaluwarsa”. Setelah blokir: “Terlalu banyak percobaan. Coba lagi dalam 60 detik”.
- Waktu habis: “Waktu ujian telah habis, jawaban Anda disimpan otomatis”.
- Login gagal: “NPM atau password salah”.

## 15. Asumsi dan Batasan

- Anti-curang berbasis browser bersifat pencegahan, bukan jaminan mutlak. Perangkat kedua (misalnya HP), screenshot, atau bantuan orang lain tidak terdeteksi.
- Event `blur` dapat muncul dari notifikasi sistem atau dialog browser; false positive diselesaikan lewat kunci dari pengawas.
- Target peserta memakai laptop atau desktop dengan Chrome versi terbaru.
- Jumlah soal dan isinya ditentukan sebelum hari ujian; format soal: `{id, pertanyaan, pilihan: [{id, teks}]}` dan `KUNCI: Record<id soal, id opsi>`.
- Ujian dijalankan di bawah pengawasan (online atau tatap muka) sehingga pengawas bisa memverifikasi identitas saat memberi kunci.

## 16. Pengujian dan Acceptance Criteria

**Acceptance criteria**

1. Bundle JS client tidak memuat teks soal maupun kunci (diperiksa lewat DevTools dan pencarian string).
2. Akses REST Supabase memakai anon key ke tabel selain `config_ujian` ditolak.
3. Tombol Mulai nonaktif sebelum Start dan aktif otomatis tanpa reload setelah Start (≤ 5 detik).
4. Urutan soal dan opsi berbeda antar mahasiswa dan identik setelah refresh.
5. Pindah tab, minimize, atau alt-tab menyembunyikan soal dan mengunci layar; F5 tidak menghilangkan kunci.
6. Kunci per mahasiswa valid selama window berlaku dan toleransi satu window; kunci mahasiswa lain ditolak.
7. Login kedua menendang sesi pertama; jika terjadi saat mengerjakan, status menjadi terkunci dan tercatat `LOGIN_GANDA`.
8. Jawaban tersimpan otomatis dan pulih setelah refresh atau koneksi putus.
9. Extend menggeser countdown semua client tanpa reload.
10. Stop atau waktu habis menjadikan semua mahasiswa aktif `SELESAI` dengan skor benar sesuai kunci.
11. Submit dengan soal kosong menampilkan konfirmasi; submit ganda tidak mengubah hasil.
12. Mahasiswa dengan skor melihat pesan “sudah melaksanakan ujian” dan tidak bisa mulai.
13. Start ulang tidak mengubah skor mahasiswa `SELESAI`; Reset mahasiswa mengembalikan satu orang ke `BELUM_MULAI`.
14. Dashboard admin menampilkan status, jumlah pelanggaran, dan kunci terkunci; rekap bisa diexport ke CSV.
15. Mahasiswa tidak pernah menerima skor di respons API manapun.

**Dry run sebelum hari-H**

- Simulasi 100 login bersamaan dan 100 klik Mulai serentak (script atau bantuan teman).
- Skenario: refresh paksa, matikan Wi-Fi 1 menit, login ganda, extend saat ada yang terkunci, Stop dengan banyak peserta aktif, Start ulang.
- Cek skor otomatis terhadap perhitungan manual untuk beberapa mahasiswa uji.

## 17. Milestone Implementasi

1. **Setup**: project Next.js, Supabase, skema dan RLS, script seed mahasiswa dan admin, deploy awal ke Vercel.
2. **Auth**: login mahasiswa dan admin, JWT, `session_token`, middleware, rate limit.
3. **Siklus ujian admin**: Start, Extend, Stop, config Realtime, waiting room.
4. **Ruang ujian**: soal server-only, pengacakan seed, navigasi, flag, autosave, resume, timer berbasis offset server.
5. **Anti-curang**: deteksi event, status `TERKUNCI`, overlay, kunci bypass per mahasiswa, log pelanggaran, login ganda.
6. **Finalisasi dan rekap**: `finalizeMahasiswa`, `finalizeAll`, pemicu waktu habis, halaman rekap dan export CSV, Reset mahasiswa.
7. **Hardening dan uji**: pesan UI, deterrent client, dry run beban dan skenario, perbaikan, freeze deploy.

## 18. Environment Variables

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (hanya untuk Realtime pada `config_ujian`).
- `SUPABASE_SERVICE_ROLE_KEY` (server only, jangan pernah diawali `NEXT_PUBLIC_`).
- `JWT_SECRET` (penandatanganan cookie sesi).
- `KEY_SECRET` (rahasia HMAC kunci bypass, berbeda dari `JWT_SECRET`).

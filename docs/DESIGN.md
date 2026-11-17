# DESIGN.md — Sistem Desain Ruang Ujian RPL

> Status: arah visual monokrom telah diterapkan pada form login dan theme switch global. Form login adalah acuan visual utama; perluas bahasa visual ini secara konsisten ke layar berikutnya.

## Tujuan dan karakter

Ruang Ujian RPL adalah alat kerja untuk ujian serentak. Mahasiswa membaca dan menjawab soal dalam waktu lama; pengawas mengendalikan ujian dan memantau sekitar 100 peserta. Antarmuka harus kokoh, jelas dipindai, tenang saat ujian, dan efisien untuk administrasi.

Kiblat visual adalah form login mahasiswa/admin: komposisi ringkas, permukaan monokrom, hierarki tipografi jelas, kontrol yang mudah digunakan, dan dekorasi minimal. Seluruh aplikasi mendukung tema dark dan light melalui token yang sama. Tema awal selalu dark; pilihan tema tidak disimpan dan kembali ke dark setelah halaman dimuat ulang. Tombol tema floating berada di kanan atas secara global. Login mahasiswa memakai titik WebGL monokrom sebagai dekorasi; titik menyesuaikan kontras tema, dan CSS menyediakan latar fallback bila WebGL tidak tersedia. WebGL tidak boleh menghalangi login.

Bahasa visual terinspirasi lembar ujian digital: nomor soal, pilihan jawaban, status, penanda, dan waktu membentuk struktur. Hindari tekstur kertas, ornamen, efek glow, visual gamifikasi, dan dekorasi yang tidak membantu tugas.

## Tipografi

- Satu-satunya keluarga UI: **Geist Sans**, melalui font `Geist` dari `next/font` pada Next.js. Tidak memakai Geist Mono atau font eksternal.
- Angka timer, nomor soal, dan data hitungan memakai Geist Sans dengan `font-variant-numeric: tabular-nums`.
- Gunakan skala dan bobot terkontrol berikut:

| Peran | Desktop | Bobot | Line-height |
|---|---:|---:|---:|
| Judul halaman utama | 28–32px | 600 | 1.2 |
| Judul bagian | 20–24px | 600 | 1.3 |
| Pertanyaan ujian | 20–24px | 500–600 | 1.55 |
| Opsi dan isi utama | 16px | 400–500 | 1.55 |
| Tombol dan kontrol | 14–16px | 500–600 | 1.4 |
| Label/metadata | 13–14px | 400–500 | 1.4 |

Tidak ada informasi penting yang hanya dibedakan oleh ukuran kecil atau bobot font. Pada viewport sempit, judul dapat turun satu langkah; isi ujian tidak turun di bawah 16px.

## Palet warna — Monokrom dengan tema dark/light

Tampilan normal menggunakan grayscale. Palet light menjadi basis token; tema dark mengganti token permukaan, teks, batas, dan kontrol secara global. Warna selain grayscale hanya dipakai untuk status semantik dan fokus keyboard, bukan sebagai aksen brand.

| Token | Light | Dark | Penggunaan |
|---|---|---|---|
| `canvas` | `#F5F6F7` | `#090909` | Latar aplikasi |
| `surface` | `#FFFFFF` | `#141414` | Permukaan formulir, soal, dan kontrol |
| `surface-muted` | `#ECEEF0` | `#202020` | Area sekunder dan hover netral |
| `ink` | `#191B1D` | `#F5F5F5` | Teks utama dan aksi primer |
| `ink-muted` | `#555B61` | `#C7C7C7` | Teks sekunder |
| `border` | `#D4D8DC` | `#353535` | Garis pemisah dan batas kontrol |
| `control-hover` | `#303438` | `#E7E9EB` | Hover tombol primer |
| `control-soft` | `#E7E9EB` | `#292929` | Latar interaksi sekunder |
| `success` | `#176B45` | — | Status berhasil |
| `warning` | `#8A5200` | — | Peringatan dan waktu kritis |
| `danger` | `#B42318` | — | Error, bahaya, waktu sangat kritis |
| `focus` | `#245B9E` | — | Outline fokus keyboard yang jelas |
| Status grid ujian | `exam-current`, `exam-answered`, `exam-flag-mark` | Ditentukan saat layar ujian dibangun | Pengecualian semantik terbatas; jangan digunakan sebagai aksen umum |

Token status dan fokus harus memiliki pasangan warna yang kontras pada kedua tema, diverifikasi pada implementasi setiap layar. Status selalu disertai label atau bentuk yang dapat dipahami tanpa mengandalkan warna saja.

Aturan semantik:
- Pertahankan monokrom untuk latar, teks, border, dan kontrol normal.
- Aksi primer memakai `ink` dengan teks yang kontras; hover menggunakan `control-hover`.
- Hover kontrol netral menggunakan `surface-muted`.
- Warna sukses, warning, danger, dan fokus hanya muncul pada state yang bersangkutan.
- Fokus keyboard terlihat pada `:focus-visible`.
- State soal khusus boleh memakai pembeda semantik yang terdokumentasi; jangan menyebarkannya ke UI umum.
- Ikon tema berupa SVG monokrom, dengan nama aksesibel untuk aksi toggle.

## Bentuk, jarak, dan elevasi

- Ikuti bentuk yang sudah dipakai form login: kontrol dan tombol ringkas dengan radius sekitar 6px, panel login radius 12px. Gunakan radius lebih kecil pada kontrol utilitarian; jangan memaksakan satu radius ke semua komponen.
- Skala spacing: **4, 8, 12, 16, 24, 32, 48px**; gunakan kelipatan ini, hindari nilai ad-hoc.
- Border tipis menggunakan token `border`; shadow hanya untuk pemisahan permukaan yang benar-benar perlu, bukan dekorasi.
- Tinggi kontrol interaktif minimum 40px, target utama 44px; grid dapat lebih kecil pada desktop namun tetap memiliki hit area yang memadai.
- Lebar workspace ujian maksimum 880px; measure teks pertanyaan maksimum 720px.

## Layout dan perilaku per layar

Form login adalah referensi komponen dan suasana visual. Semua login menyediakan satu jalur aksi utama, status loading, dan error generik; jangan menambah social login atau sign-up. Tombol tema global tetap tersedia di kanan atas.

### Landing/waiting room mahasiswa (`/`)

- Sapaan ramah dan nama mahasiswa menjadi hierarki pertama.
- Satu status ujian yang jelas: belum dimulai, sedang berjalan/siap mulai, atau sudah selesai.
- Tombol Mulai Ujian hanya tampil aktif saat server menyatakan ujian berjalan dan mahasiswa boleh mulai.
- Layout sederhana dengan ruang kosong terkontrol; tanpa dashboard metrik yang tidak dibutuhkan mahasiswa.

### Ruang ujian (`/ujian`)

- Desktop: workspace terpusat dengan lebar maksimal 880px. Header utility normal (non-sticky) menempatkan timer dan grid navigasi di kanan atas; bukan rail samping.
- Timer selalu tampak pada header ujian, menggunakan angka tabular. Warna netral saat sisa >5 menit, `warning` pada ≤5 menit, dan `danger` pada ≤1 menit. Terapkan berdasarkan sisa waktu aktual, termasuk ujian yang sejak awal berdurasi ≤5 menit. Tidak menambah teks atau ikon visual ke timer.
- Grid soal berupa kotak kecil tersusun baris-kolom. Soal saat ini `exam-current`; terjawab `exam-answered`; flag menambah simbol bendera kecil dekat nomor. State ditentukan dari data jawaban/flag dan posisi aktif.
- Area pertanyaan maksimum 720px, teks 20–24px; opsi 16px dengan target interaksi yang luas dan seluruh baris mudah diklik.
- Previous dan Next berada di bawah soal dan pilihan. Submit menjadi aksi terpisah dengan konfirmasi bila jawaban belum lengkap.
- Pada viewport sempit, timer/grid membungkus di atas konten sebagai utility row; grid boleh membentuk matriks ringkas, tetapi seluruh nomor tetap dapat dicapai. Tidak menambahkan dukungan mobile khusus di luar perilaku responsive yang diperlukan.
- Soal dan opsi tidak dapat diseleksi sebagai deterrent sesuai PRD; jangan mengandalkan deterrent ini sebagai kontrol keamanan.

### Overlay terkunci dan selesai

Overlay terkunci mengambil alih seluruh layar, menyembunyikan soal dari DOM, dan memakai satu input kode serta pesan instruksi/error yang jelas. Halaman selesai sederhana, mengonfirmasi ujian selesai tanpa skor.

### Dashboard dan rekap admin

- Struktur padat dan utilitarian. Informasi status ujian dan kontrol Start/Extend/Stop berada sebelum tabel.
- Gunakan ringkasan jumlah status seperlunya, lalu tabel mahasiswa dengan pencarian dan filter di atasnya; hindari kartu dekoratif.
- Kolom bypass key selalu disediakan: strip untuk mahasiswa yang tidak `TERKUNCI`; kode dan countdown hanya ditampilkan bagi mahasiswa `TERKUNCI`.
- Rekap mengutamakan tabel yang dapat dipindai dan tombol Export CSV. Status selalu memakai warna semantic yang sama dengan layar lain.

### Komponen dan state

- Tombol primer memakai warna `ink` dengan teks berkontras; hover memakai `control-hover`; fokus memakai outline `focus` yang terlihat.
- Tombol sekunder memakai `surface` dengan teks `ink` dan border; destructive memakai warna status danger dan konfirmasi sesuai tindakan.
- Input memakai `canvas` sebagai permukaan, teks `ink`, dan border standar; state focus memakai outline `focus`; error menggunakan status danger disertai pesan teks.
- Opsi jawaban: satu kelompok pilihan dengan state terpilih yang jelas lewat border/indikator dan latar netral `control-soft`; tidak menyamakan selected dengan correct/success.
- Status simpan: teks “Tersimpan”/“Belum tersimpan” sesuai PRD, menggunakan warna success/warning dan label teks.
- Admin status: badge semantic berisi label teks, bukan warna saja.
- Semua state interaktif menyediakan hover, focus-visible, disabled, loading, dan error yang konsisten. Hormati `prefers-reduced-motion`. Transisi tema singkat dan tidak mengganggu.

## Batasan implementasi

- Gunakan Tailwind yang telah tersedia dan komponen sederhana; jangan menambah library UI besar.
- UI ujian ringan, tanpa WebGL, animasi berat, blur/glassmorphism, atau efek yang mengalihkan perhatian.
- Kunci bypass, skor, dan soal tetap tunduk pada aturan keamanan PRD; desain presentasi tidak mengubah aturan akses data.
- Validasi pada render desktop Chrome dan viewport sempit: hierarchy, kontras, fokus keyboard, overflow, grid, timer, dan target klik.

# DESIGN.md — Sistem Desain Ruang Ujian RPL

> Status: sistem visual v1 disepakati dan siap diterapkan. Nilai palet diperiksa dengan rasio kontras WCAG; perubahan hanya bila pengujian implementasi menemukan kegagalan nyata.

## Tujuan dan karakter

Ruang Ujian RPL adalah alat kerja untuk ujian serentak. Mahasiswa membaca dan menjawab soal dalam waktu lama; pengawas mengendalikan ujian dan memantau sekitar 100 peserta. Antarmuka harus kokoh, jelas dipindai, tenang saat ujian, dan efisien untuk administrasi.

Login mahasiswa menggunakan eksperimen visual dark mode tersendiri: latar hitam dengan titik WebGL monokrom animatif, kartu charcoal, input hitam, dan tombol putih. WebGL hanya dekoratif; bila tidak didukung atau gagal diinisialisasi, latar hitam statis tetap ditampilkan dan form tetap usable. Halaman admin dan aplikasi lainnya mengikuti sistem monokrom terang di bawah.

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

## Palet warna final — Monokrom dingin

Tampilan normal menggunakan grayscale. Warna hanya muncul pada status semantik, state grid soal, dan fokus keyboard.

| Token | HEX | Penggunaan |
|---|---|---|
| `canvas` | `#F5F6F7` | Latar aplikasi |
| `surface` | `#FFFFFF` | Permukaan formulir, soal, dan kontrol |
| `surface-muted` | `#ECEEF0` | Area sekunder dan hover netral |
| `ink` | `#191B1D` | Teks utama dan aksi primer |
| `ink-muted` | `#555B61` | Teks sekunder |
| `border` | `#D4D8DC` | Garis pemisah dan batas kontrol |
| `control-hover` | `#303438` | Hover/pressed tombol primer |
| `control-soft` | `#E7E9EB` | Latar interaksi sekunder |
| `success` | `#176B45` | Status berhasil |
| `success-soft` | `#E7F4EC` | Latar sukses; khusus status |
| `warning` | `#8A5200` | Peringatan dan waktu kritis |
| `warning-soft` | `#FFF2D6` | Latar peringatan; khusus status |
| `danger` | `#B42318` | Error, bahaya, waktu sangat kritis |
| `danger-soft` | `#FDECEA` | Latar bahaya; khusus status |
| `focus` | `#245B9E` | Outline fokus keyboard; satu-satunya aksen interaksi |
| `focus-soft` | `#EAF2FC` | Latar fokus bila diperlukan |
| `exam-current` | `#E8E2D8` | Latar sel nomor soal aktif; pengecualian grid |
| `exam-answered` | `#DCEBDD` | Latar sel nomor soal terjawab; pengecualian grid |
| `exam-flag-mark` | `#553820` | Simbol bendera di sel grid yang di-flag |

Kontras `ink` terhadap `canvas` lebih dari 14:1, `ink-muted` terhadap `canvas` lebih dari 6:1, dan teks putih di atas `ink` lebih dari 17:1. Warna status digunakan hanya bersama state yang bersangkutan; pasangan foreground/background status telah divalidasi sekurangnya 5.7:1. Nilai final tetap diperiksa pada render aktual.

Aturan semantik:
- Aksi primer menggunakan `ink` dengan teks putih; tidak ada jade atau warna brand pada tampilan normal.
- Hover tombol primer menggunakan `control-hover`; hover kontrol netral menggunakan `surface-muted`.
- Warna hijau sukses, amber warning, dan merah danger hanya muncul pada status semantik.
- Fokus keyboard memakai outline biru yang jelas; tampil pada `:focus-visible` saja.
- Cokelat lembut, hijau lembut, dan simbol bendera hanya digunakan pada state grid ujian.
- Jangan menambahkan label/ikon visual per sel grid selain nomor dan bendera untuk flag. Sediakan nama aksesibel pada tombol grid.

## Bentuk, jarak, dan elevasi

- Radius kontrol, tombol, panel fungsional, dan sel grid: **2px**. Panel struktural halaman boleh tanpa radius.
- Skala spacing: **4, 8, 12, 16, 24, 32, 48px**; gunakan kelipatan ini, hindari nilai ad-hoc.
- Border 1px `border`; hindari shadow dekoratif. Elevasi sangat ringan hanya jika diperlukan untuk membedakan fokus atau overlay.
- Tinggi kontrol interaktif minimum 40px, target utama 44px; grid dapat lebih kecil pada desktop namun tetap memiliki hit area yang memadai.
- Lebar workspace ujian maksimum 880px; measure teks pertanyaan maksimum 720px.

## Layout dan perilaku per layar

Ikuti spesifikasi isi dan struktur di `docs/LOGIN_UI.md`. Login mahasiswa saat ini menggunakan varian dark WebGL eksperimen; WebGL dekoratif dan tidak boleh menghalangi login. Login admin mengikuti palet monokrom utama. Semua login menyediakan satu jalur aksi utama, status loading, dan error generik; jangan menambah social login atau sign-up.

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

## Komponen dan state

- Tombol primer: `ink` dengan teks putih; hover `control-hover`; fokus memakai outline `focus` yang terlihat.
- Tombol sekunder: `surface` dengan teks `ink` dan border; destructive memakai `danger` dan konfirmasi sesuai tindakan.
- Input: permukaan putih, teks ink, border standar; state focus memakai outline biru yang jelas; error menggunakan `danger` disertai pesan teks.
- Opsi jawaban: satu kelompok pilihan dengan state terpilih yang jelas lewat border/indikator dan latar netral `control-soft`; tidak menyamakan selected dengan correct/success.
- Status simpan: teks “Tersimpan”/“Belum tersimpan” sesuai PRD, menggunakan `success`/`warning` dan label teks.
- Admin status: badge semantic berisi label teks, bukan warna saja.
- Semua state interaktif menyediakan hover, focus-visible, disabled, loading, dan error yang konsisten. Hormati `prefers-reduced-motion`.

## Batasan implementasi

- Gunakan Tailwind yang telah tersedia dan komponen sederhana; jangan menambah library UI besar.
- UI ujian ringan, tanpa WebGL, animasi berat, blur/glassmorphism, atau efek yang mengalihkan perhatian.
- Kunci bypass, skor, dan soal tetap tunduk pada aturan keamanan PRD; desain presentasi tidak mengubah aturan akses data.
- Validasi pada render desktop Chrome dan viewport sempit: hierarchy, kontras, fokus keyboard, overflow, grid, timer, dan target klik.

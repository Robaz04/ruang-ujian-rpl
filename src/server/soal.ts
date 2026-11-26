import 'server-only'
import { z } from 'zod'

export const PilihanSchema = z.object({ id: z.string().min(1), teks: z.string() })
export const SoalSchema = z.object({ id: z.string().min(1), pertanyaan: z.string(), pilihan: z.array(PilihanSchema).min(2) })

export const SOAL: z.infer<typeof SoalSchema>[] = [
  {
    id: 'Q001',
    pertanyaan: 'Sebuah tim sedang mengembangkan aplikasi pemesanan makanan. Selama pengembangan, stakeholder sering memberikan perubahan kebutuhan berdasarkan hasil evaluasi fitur setiap dua minggu. Tim juga perlu merilis fitur secara bertahap agar stakeholder dapat memberikan feedback.\nModel SDLC yang paling sesuai untuk kondisi tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Waterfall, karena seluruh kebutuhan ditetapkan pada awal proyek' },
      { id: 'B', teks: 'V-Model, karena seluruh tahapan harus diselesaikan sebelum menerima feedback' },
      { id: 'C', teks: 'Agile, karena mendukung pengembangan iteratif dan adaptasi terhadap perubahan' },
      { id: 'D', teks: 'Spiral, karena setiap fitur harus langsung dirilis ke lingkungan produksi' },
    ],
  },
  {
    id: 'Q002',
    pertanyaan: 'Sebuah kelompok telah menyepakati pengembangan aplikasi perpustakaan yang hanya mencakup peminjaman dan pengembalian buku. Di tengah pengerjaan, stakeholder meminta penambahan fitur pembayaran denda secara online.\nSebelum menerima permintaan tersebut, langkah yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Langsung menambahkan fitur karena permintaan berasal dari stakeholder' },
      { id: 'B', teks: 'Meninjau kembali scope pada Project Charter dan mengevaluasi dampak perubahan' },
      { id: 'C', teks: 'Menghapus fitur pengembalian buku agar fitur baru dapat dikembangkan' },
      { id: 'D', teks: 'Membuat ulang seluruh proposal tanpa mempertimbangkan kesepakatan awal' },
    ],
  },
  {
    id: 'Q003',
    pertanyaan: 'Sebuah kelompok mengembangkan aplikasi konsultasi kesehatan online. Berdasarkan wawancara, calon pengguna tertarik karena tidak perlu datang langsung ke rumah sakit, tetapi khawatir data kesehatan pribadinya dapat diakses pihak lain.\nDalam UCDC, kekhawatiran tersebut paling tepat dimasukkan ke bagian ...',
    pilihan: [
      { id: 'A', teks: 'Motives' },
      { id: 'B', teks: 'Solutions' },
      { id: 'C', teks: 'Competitive Advantage' },
      { id: 'D', teks: 'Fears' },
    ],
  },
  {
    id: 'Q004',
    pertanyaan: 'Seorang analis menuliskan requirement sebagai berikut:\n"Aplikasi harus dapat menampilkan halaman dashboard dengan sangat cepat."\nSetelah dilakukan review, requirement tersebut dinilai belum memenuhi kriteria yang baik. Perbaikan yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: '"Dashboard harus dimuat maksimal 2 detik pada kondisi pengujian yang telah ditentukan."' },
      { id: 'B', teks: '"Dashboard harus memiliki performa terbaik dibandingkan aplikasi lain."' },
      { id: 'C', teks: '"Dashboard harus menggunakan teknologi frontend paling modern."' },
      { id: 'D', teks: '"Dashboard harus memberikan pengalaman pengguna yang memuaskan."' },
    ],
  },
  {
    id: 'Q005',
    pertanyaan: 'Sebuah universitas meminta agar aplikasi akademik baru wajib menggunakan PostgreSQL karena harus mengikuti standar infrastruktur database yang sudah digunakan.\nBerdasarkan FURPS+, kebutuhan tersebut paling tepat dikategorikan sebagai ...',
    pilihan: [
      { id: 'A', teks: 'Functionality, karena berkaitan dengan fitur aplikasi' },
      { id: 'B', teks: 'Reliability, karena memastikan aplikasi tidak mengalami kegagalan' },
      { id: 'C', teks: 'Design Constraint, karena membatasi pilihan teknologi dalam perancangan sistem' },
      { id: 'D', teks: 'Usability, karena berkaitan dengan kenyamanan penggunaan aplikasi' },
    ],
  },
  {
    id: 'Q006',
    pertanyaan: 'Sebuah proyek memiliki waktu pengerjaan 3 bulan dengan anggaran tetap. Namun, setelah evaluasi, tim memperkirakan seluruh fitur tidak dapat selesai sesuai deadline. Stakeholder menegaskan bahwa anggaran dan tanggal rilis tidak boleh berubah.\nBerdasarkan Project Management Triangle, tindakan yang paling realistis adalah ...',
    pilihan: [
      { id: 'A', teks: 'Mempertahankan seluruh fitur tanpa melakukan perubahan perencanaan' },
      { id: 'B', teks: 'Menegosiasikan pengurangan atau prioritas scope agar fitur utama selesai tepat waktu' },
      { id: 'C', teks: 'Menambahkan developer baru meskipun anggaran tidak memungkinkan' },
      { id: 'D', teks: 'Menghilangkan seluruh proses testing untuk mempercepat pengembangan' },
    ],
  },
  {
    id: 'Q007',
    pertanyaan: 'Sebuah tim menggunakan Gantt Chart untuk mengelola proyek. Pada minggu keenam, Project Manager menemukan beberapa pekerjaan mengalami keterlambatan sehingga berpotensi memengaruhi deadline.\nAktivitas yang paling tepat dilakukan dalam tahapan Monitoring & Control adalah ...',
    pilihan: [
      { id: 'A', teks: 'Mengulang tahap initiation dan membentuk proyek baru' },
      { id: 'B', teks: 'Menunggu seluruh pekerjaan selesai sebelum melakukan evaluasi' },
      { id: 'C', teks: 'Menutup proyek karena jadwal tidak lagi sesuai rencana awal' },
      { id: 'D', teks: 'Membandingkan progres aktual dengan rencana dan melakukan tindakan korektif' },
    ],
  },
  {
    id: 'Q008',
    pertanyaan: 'Dalam aplikasi e-commerce, fitur "Melakukan Checkout" selalu mengharuskan sistem menjalankan proses "Memvalidasi Alamat Pengiriman". Tanpa validasi tersebut, checkout tidak dapat diselesaikan.\nHubungan yang paling tepat dalam Use Case Diagram adalah ...',
    pilihan: [
      { id: 'A', teks: '<<include>> dari Checkout menuju Validasi Alamat Pengiriman' },
      { id: 'B', teks: '<<extend>> dari Checkout menuju Validasi Alamat Pengiriman' },
      { id: 'C', teks: 'Generalization karena kedua proses memiliki fungsi yang sama' },
      { id: 'D', teks: 'Association langsung antara kedua use case tanpa hubungan ketergantungan' },
    ],
  },
  {
    id: 'Q009',
    pertanyaan: 'Sebuah aplikasi marketplace memiliki fitur "Melakukan Pembayaran". Pengguna dapat menyelesaikan pembayaran tanpa menggunakan voucher, tetapi sistem memberikan pilihan tambahan "Gunakan Voucher" apabila pengguna memilikinya.\nBagaimana hubungan use case yang paling tepat?',
    pilihan: [
      { id: 'A', teks: '<<include>>, karena penggunaan voucher merupakan bagian wajib pembayaran' },
      { id: 'B', teks: 'Generalization, karena pembayaran dan voucher merupakan dua aktor berbeda' },
      { id: 'C', teks: '<<extend>>, karena penggunaan voucher merupakan perilaku tambahan yang bersifat opsional' },
      { id: 'D', teks: 'Association, karena penggunaan voucher sepenuhnya terpisah dari pembayaran' },
    ],
  },
  {
    id: 'Q010',
    pertanyaan: 'Pada aplikasi pemesanan tiket, setelah pembayaran berhasil, sistem harus mengirimkan e-ticket melalui email dan memperbarui riwayat transaksi. Kedua aktivitas dapat berjalan secara paralel, tetapi harus selesai sebelum proses dinyatakan berakhir.\nNotasi Activity Diagram yang paling tepat digunakan adalah ...',
    pilihan: [
      { id: 'A', teks: 'Decision dan Merge, karena kedua aktivitas merupakan pilihan alternatif' },
      { id: 'B', teks: 'Fork dan Join, karena aktivitas dijalankan secara paralel lalu disinkronkan' },
      { id: 'C', teks: 'Initial Node dan Final Node, karena masing-masing aktivitas merupakan proses independen' },
      { id: 'D', teks: 'Swimlane dan Decision, karena kedua aktivitas dijalankan oleh sistem yang sama' },
    ],
  },
  {
    id: 'Q011',
    pertanyaan: 'Sebuah aplikasi memiliki proses login dengan alur berikut: pengguna memasukkan kredensial melalui antarmuka, layanan autentikasi memeriksa data ke database, lalu hasil autentikasi dikembalikan kepada pengguna.\nUrutan interaksi yang paling tepat untuk direpresentasikan dalam Sequence Diagram adalah ...',
    pilihan: [
      { id: 'A', teks: 'Database → Pengguna → Antarmuka → Layanan Autentikasi' },
      { id: 'B', teks: 'Pengguna → Database → Layanan Autentikasi → Antarmuka' },
      { id: 'C', teks: 'Layanan Autentikasi → Antarmuka → Pengguna → Database' },
      { id: 'D', teks: 'Pengguna → Antarmuka → Layanan Autentikasi → Database → Layanan Autentikasi → Antarmuka' },
    ],
  },
  {
    id: 'Q012',
    pertanyaan: 'Sebuah aplikasi akademik digunakan oleh mahasiswa dan dosen. Mahasiswa membutuhkan akses ke KRS, jadwal kuliah, dan nilai, sedangkan dosen membutuhkan akses ke pengisian nilai, presensi, dan pengelolaan kelas.\nTeknik penyusunan navigasi yang paling tepat untuk memisahkan kebutuhan kedua kelompok pengguna tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Audience-Based, karena navigasi disusun berdasarkan kategori penggunanya' },
      { id: 'B', teks: 'Search Engine Optimized, karena seluruh menu harus mudah ditemukan mesin pencari' },
      { id: 'C', teks: 'Object-Based, karena seluruh menu harus dikelompokkan berdasarkan objek database' },
      { id: 'D', teks: 'Linear Navigation, karena semua halaman harus diakses secara berurutan' },
    ],
  },
  {
    id: 'Q013',
    pertanyaan: 'Sebuah kelompok sudah memiliki desain antarmuka dengan warna, ikon, dan tata letak yang lengkap. Namun, stakeholder ingin mencoba alur pemesanan, perpindahan halaman, dan interaksi tombol sebelum aplikasi dikembangkan.\nLangkah yang paling tepat dilakukan oleh kelompok tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Membuat ulang wireframe agar seluruh elemen kembali menjadi sederhana' },
      { id: 'B', teks: 'Menyusun mockup baru dengan warna dan tipografi yang lebih detail' },
      { id: 'C', teks: 'Mengembangkan prototype interaktif yang mensimulasikan alur penggunaan aplikasi' },
      { id: 'D', teks: 'Membuat Package Diagram agar seluruh fitur dapat diakses stakeholder' },
    ],
  },
  {
    id: 'Q014',
    pertanyaan: 'Sebuah sistem memiliki modul User, Payment, dan Product. Namun, fungsi perhitungan pembayaran tersebar pada ketiga modul tersebut. Akibatnya, perubahan metode pembayaran mengharuskan developer mengubah banyak bagian sistem.\nPerbaikan arsitektur yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Menggabungkan seluruh modul menjadi satu agar komunikasi menjadi lebih sederhana' },
      { id: 'B', teks: 'Memusatkan logika pembayaran pada modul Payment serta mengurangi ketergantungan antarmodul' },
      { id: 'C', teks: 'Membuat setiap modul memiliki salinan logika pembayaran yang sama' },
      { id: 'D', teks: 'Menghilangkan pembagian modul agar seluruh fungsi dapat saling mengakses secara langsung' },
    ],
  },
  {
    id: 'Q015',
    pertanyaan: 'Sebuah tim ingin membangun aplikasi editor yang memiliki fungsi utama sederhana. Aplikasi tersebut nantinya dapat ditambahkan fitur baru seperti pemeriksa ejaan, penerjemah, dan pengelola referensi melalui plug-in tanpa harus banyak mengubah sistem inti.\nPola arsitektur yang paling sesuai adalah ...',
    pilihan: [
      { id: 'A', teks: 'Pipeline Architecture' },
      { id: 'B', teks: 'Layered Architecture' },
      { id: 'C', teks: 'Event-driven Architecture' },
      { id: 'D', teks: 'Microkernel Architecture' },
    ],
  },
  {
    id: 'Q016',
    pertanyaan: 'Dalam sebuah sistem, package Report hanya membutuhkan class PDFExporter yang berada di dalam package Utility. Tim ingin menunjukkan penggunaan satu elemen tertentu dari package lain, bukan mengimpor seluruh isi package tersebut.\nRelasi yang paling tepat digunakan adalah ...',
    pilihan: [
      { id: 'A', teks: 'Element Import' },
      { id: 'B', teks: 'Package Import' },
      { id: 'C', teks: 'Package Merge' },
      { id: 'D', teks: 'Package Generalization' },
    ],
  },
  {
    id: 'Q017',
    pertanyaan: 'Sebuah kelompok menyusun test case untuk fitur registrasi. Salah satu skenarionya adalah pengguna memasukkan email dengan format tidak valid. Pengujian masih berada pada tahap perencanaan dan belum dieksekusi.\nTest case yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Menuliskan bahwa registrasi berhasil karena fitur sudah dirancang sesuai requirement' },
      { id: 'B', teks: 'Mendefinisikan input email tidak valid, langkah pengujian, dan expected result bahwa sistem menolak registrasi' },
      { id: 'C', teks: 'Mengisi actual result sebagai "PASS" sebelum aplikasi diuji' },
      { id: 'D', teks: 'Menghapus skenario email tidak valid karena pengujian cukup menggunakan data yang benar' },
    ],
  },
  {
    id: 'Q018',
    pertanyaan: 'Sebuah aplikasi memiliki fungsi konversi satuan dan fungsi perhitungan BMI. Kedua fungsi telah lolos Unit Testing secara terpisah. Namun, ketika digabungkan, hasil BMI menjadi tidak sesuai karena nilai konversi tidak diteruskan dengan benar.\nJenis pengujian yang paling tepat untuk menemukan masalah tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Unit Testing, karena setiap fungsi harus diuji secara independen' },
      { id: 'B', teks: 'Usability Testing, karena kesalahan berpengaruh terhadap pengalaman pengguna' },
      { id: 'C', teks: 'Integration Testing, karena masalah muncul pada interaksi antara fungsi yang digabungkan' },
      { id: 'D', teks: 'Stress Testing, karena sistem harus diuji dengan jumlah pengguna yang besar' },
    ],
  },
  {
    id: 'Q019',
    pertanyaan: 'Sebuah tim memperbaiki bug pada fitur pembayaran. Setelah perbaikan selesai, developer menemukan bahwa fitur riwayat transaksi yang sebelumnya berjalan normal justru mengalami error.\nPendekatan testing yang paling tepat untuk mencegah masalah serupa adalah ...',
    pilihan: [
      { id: 'A', teks: 'Regression Testing, untuk memastikan perubahan tidak merusak fungsionalitas yang sebelumnya berjalan' },
      { id: 'B', teks: 'Unit Testing hanya pada fungsi pembayaran yang baru diperbaiki' },
      { id: 'C', teks: 'Usability Testing untuk mengukur tingkat kepuasan pengguna terhadap tampilan' },
      { id: 'D', teks: 'Stress Testing untuk mengukur ketahanan sistem terhadap beban ekstrem' },
    ],
  },
  {
    id: 'Q020',
    pertanyaan: 'Sebuah tim memiliki beberapa developer yang bekerja pada branch berbeda. Setiap kali perubahan kode digabungkan ke repository utama, tim ingin proses build dan automated testing berjalan agar konflik maupun kecacatan dapat diketahui lebih awal.\nPraktik yang paling tepat diterapkan adalah ...',
    pilihan: [
      { id: 'A', teks: 'Continuous Deployment, karena semua perubahan harus langsung dirilis ke production' },
      { id: 'B', teks: 'Infrastructure as Code, karena pengujian harus dijalankan melalui konfigurasi server' },
      { id: 'C', teks: 'Continuous Delivery, karena semua perubahan harus langsung tersedia untuk end user' },
      { id: 'D', teks: 'Continuous Integration, karena perubahan kode diintegrasikan dan diuji secara berkelanjutan' },
    ],
  },
  {
    id: 'Q021',
    pertanyaan: 'Sebuah perusahaan mengoperasikan aplikasi yang harus tetap tersedia ketika melakukan pembaruan versi. Tim menyiapkan dua lingkungan production yang identik. Versi baru dipasang dan diuji pada lingkungan yang tidak aktif, kemudian traffic dialihkan setelah versi tersebut siap.\nStrategi deployment yang paling sesuai adalah ...',
    pilihan: [
      { id: 'A', teks: 'Canary Release' },
      { id: 'B', teks: 'Blue-Green Deployment' },
      { id: 'C', teks: 'A/B Testing' },
      { id: 'D', teks: 'Dark Launching' },
    ],
  },
  {
    id: 'Q022',
    pertanyaan: 'Sebuah kelompok ingin mendokumentasikan aplikasi web yang terdiri dari web server, application server, dan database server. Diagram harus menunjukkan lokasi deployment aplikasi, artefak yang berjalan, serta jalur komunikasi antarserver.\nPendekatan yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Menggunakan Use Case Diagram untuk menunjukkan komunikasi antarpengguna' },
      { id: 'B', teks: 'Menggunakan Package Diagram untuk menggambarkan perangkat keras sebagai package' },
      { id: 'C', teks: 'Menggunakan Deployment Diagram dengan node, artifact, dan communication path' },
      { id: 'D', teks: 'Menggunakan Sequence Diagram untuk menunjukkan lokasi fisik masing-masing server' },
    ],
  },
  {
    id: 'Q023',
    pertanyaan: 'Sebuah aplikasi sudah berjalan dengan baik dan tidak memiliki bug kritis. Namun, berdasarkan feedback pengguna, tim memutuskan menyederhanakan navigasi, memperbaiki tampilan, dan mengoptimalkan performa agar aplikasi lebih nyaman digunakan.\nJenis maintenance yang paling sesuai adalah ...',
    pilihan: [
      { id: 'A', teks: 'Perfective Maintenance' },
      { id: 'B', teks: 'Corrective Maintenance' },
      { id: 'C', teks: 'Adaptive Maintenance' },
      { id: 'D', teks: 'Preventive Maintenance' },
    ],
  },
  {
    id: 'Q024',
    pertanyaan: 'Sebuah aplikasi memiliki uptime 99,9%, tetapi pengguna sering mengeluhkan aplikasi lambat dan beberapa permintaan gagal diproses. Tim ingin mengetahui apakah kualitas layanan benar-benar sesuai dengan pengalaman pengguna.\nKombinasi metrik monitoring yang paling relevan untuk menyelidiki masalah tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Jumlah instance dan jumlah fitur aplikasi saja' },
      { id: 'B', teks: 'Availability dan uptime saja' },
      { id: 'C', teks: 'Kepuasan pengguna tanpa memeriksa data teknis sistem' },
      { id: 'D', teks: 'Response time dan error rates, didukung data resource usage' },
    ],
  },
  {
    id: 'Q025',
    pertanyaan: 'Sebuah proyek memiliki risiko kehilangan salah satu backend developer utama. Project Manager menyiapkan dokumentasi dan anggota cadangan, memantau tanda-tanda pergantian anggota, serta menyiapkan rencana redistribusi pekerjaan jika developer tersebut benar-benar keluar.\nBerdasarkan konsep RMMM, urutan tindakan tersebut menggambarkan ...',
    pilihan: [
      { id: 'A', teks: 'Risk Monitoring → Risk Management → Risk Mitigation' },
      { id: 'B', teks: 'Risk Mitigation → Risk Monitoring → Risk Management Plan' },
      { id: 'C', teks: 'Risk Management Plan → Risk Mitigation → Risk Monitoring' },
      { id: 'D', teks: 'Risk Mitigation → Risk Management Plan → Risk Monitoring' },
    ],
  },
]

export const KUNCI: Record<string, string> = {
  Q001: 'C',
  Q002: 'B',
  Q003: 'D',
  Q004: 'A',
  Q005: 'C',
  Q006: 'B',
  Q007: 'D',
  Q008: 'A',
  Q009: 'C',
  Q010: 'B',
  Q011: 'D',
  Q012: 'A',
  Q013: 'C',
  Q014: 'B',
  Q015: 'D',
  Q016: 'A',
  Q017: 'B',
  Q018: 'C',
  Q019: 'A',
  Q020: 'D',
  Q021: 'B',
  Q022: 'C',
  Q023: 'A',
  Q024: 'D',
  Q025: 'B',
}
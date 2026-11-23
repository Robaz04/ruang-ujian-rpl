import 'server-only'
import { z } from 'zod'

export const PilihanSchema = z.object({ id: z.string().min(1), teks: z.string() })
export const SoalSchema = z.object({ id: z.string().min(1), pertanyaan: z.string(), pilihan: z.array(PilihanSchema).min(2) })

export const SOAL: z.infer<typeof SoalSchema>[] = [
  {
    id: 'Q001',
    pertanyaan: 'Dalam pengembangan perangkat lunak, sebuah tim melakukan analisis kebutuhan, perancangan sistem, implementasi, pengujian, dan pemeliharaan secara terstruktur. Rangkaian tahapan tersebut merupakan penerapan dari konsep ...',
    pilihan: [
      { id: 'A', teks: 'Unified Modeling Language (UML)' },
      { id: 'B', teks: 'Software Requirement Specification (SRS)' },
      { id: 'C', teks: 'Software Development Life Cycle (SDLC)' },
      { id: 'D', teks: 'User Centered Design (UCD)' },
    ],
  },
  {
    id: 'Q002',
    pertanyaan: 'Sebuah tim akan memulai proyek pengembangan aplikasi. Sebelum menyusun jadwal kerja secara detail, tim perlu membuat dokumen yang menjelaskan tujuan, ruang lingkup, serta pihak-pihak yang terlibat dalam proyek. Dokumen yang paling tepat dibuat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Project Timeline' },
      { id: 'B', teks: 'Project Charter' },
      { id: 'C', teks: 'Test Plan' },
      { id: 'D', teks: 'Deployment Diagram' },
    ],
  },
  {
    id: 'Q003',
    pertanyaan: 'Seorang analis menuliskan kebutuhan sistem sebagai berikut: "Aplikasi harus memiliki performa yang cepat dan mudah digunakan." Berdasarkan kriteria requirement yang baik, apa kelemahan utama dari pernyataan tersebut?',
    pilihan: [
      { id: 'A', teks: 'Kebutuhan tersebut hanya boleh dituliskan setelah aplikasi selesai' },
      { id: 'B', teks: 'Kebutuhan tersebut harus selalu disertai Use Case Diagram' },
      { id: 'C', teks: 'Kebutuhan tersebut tidak termasuk bagian dari Requirement Analysis' },
      { id: 'D', teks: 'Kebutuhan tersebut masih ambigu dan sulit diverifikasi secara objektif' },
    ],
  },
  {
    id: 'Q004',
    pertanyaan: 'Dalam suatu proyek pengembangan aplikasi, klien meminta penambahan beberapa fitur baru, tetapi deadline dan anggaran proyek tidak boleh berubah. Berdasarkan konsep Project Management Triangle, tindakan yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Melakukan evaluasi dan negosiasi ulang terhadap scope serta prioritas fitur' },
      { id: 'B', teks: 'Menambahkan seluruh fitur tanpa menyesuaikan perencanaan proyek' },
      { id: 'C', teks: 'Mengabaikan pengujian agar semua fitur selesai tepat waktu' },
      { id: 'D', teks: 'Memastikan seluruh anggota tim bekerja lebih lama tanpa perubahan biaya' },
    ],
  },
  {
    id: 'Q005',
    pertanyaan: 'Pada sebuah aplikasi e-commerce, proses "Checkout" selalu membutuhkan proses "Validasi Alamat Pengiriman" sebelum pesanan dapat diproses. Hubungan yang paling tepat untuk menggambarkan kedua use case tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: '<<extend>>, karena validasi alamat bersifat opsional' },
      { id: 'B', teks: '<<include>>, karena validasi alamat selalu diperlukan dalam checkout' },
      { id: 'C', teks: 'Generalization, karena kedua use case merupakan turunan dari aktor yang sama' },
      { id: 'D', teks: 'Association, karena kedua use case memiliki fungsi yang tidak berkaitan' },
    ],
  },
  {
    id: 'Q006',
    pertanyaan: 'Dalam aplikasi pemesanan makanan, pengguna dapat melakukan "Checkout" tanpa menggunakan voucher diskon. Namun, jika pengguna memiliki voucher, sistem menyediakan fitur tambahan "Gunakan Voucher". Hubungan Use Case Diagram yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: '<<include>>, karena voucher wajib digunakan saat checkout' },
      { id: 'B', teks: 'Generalization, karena voucher merupakan aktor baru dalam sistem' },
      { id: 'C', teks: '<<extend>>, karena penggunaan voucher bersifat opsional' },
      { id: 'D', teks: 'Association, karena voucher selalu berjalan secara independen dari checkout' },
    ],
  },
  {
    id: 'Q007',
    pertanyaan: 'Dalam Activity Diagram, sebuah sistem memproses pembayaran dan mengirimkan notifikasi secara paralel. Kedua aktivitas tersebut harus selesai sebelum sistem melanjutkan ke proses berikutnya. Notasi yang tepat untuk menggambarkan kondisi tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Fork untuk memisahkan aktivitas paralel dan Join untuk menggabungkannya kembali' },
      { id: 'B', teks: 'Decision untuk memisahkan aktivitas dan Merge untuk mengeksekusinya secara bersamaan' },
      { id: 'C', teks: 'Initial Node untuk memisahkan aktivitas dan Final Node untuk menggabungkannya' },
      { id: 'D', teks: 'Swimlane untuk memisahkan aktivitas dan Decision untuk mengakhirinya' },
    ],
  },
  {
    id: 'Q008',
    pertanyaan: 'Dalam Sequence Diagram, seorang pengguna melakukan login, kemudian sistem memvalidasi kredensial melalui database dan mengembalikan hasil validasi. Aspek utama yang ditunjukkan oleh Sequence Diagram adalah ...',
    pilihan: [
      { id: 'A', teks: 'Struktur hierarki antar-class dalam sistem' },
      { id: 'B', teks: 'Hubungan fisik antara server aplikasi dengan database' },
      { id: 'C', teks: 'Alur navigasi antarhalaman aplikasi' },
      { id: 'D', teks: 'Urutan interaksi dan pertukaran pesan antarobjek berdasarkan waktu' },
    ],
  },
  {
    id: 'Q009',
    pertanyaan: 'Seorang UI/UX Designer telah membuat desain antarmuka aplikasi yang menampilkan warna, tipografi, dan tata letak secara lengkap. Namun, stakeholder ingin mencoba interaksi antartombol dan perpindahan halaman sebelum aplikasi dikembangkan. Tahapan desain yang paling tepat digunakan adalah ...',
    pilihan: [
      { id: 'A', teks: 'Wireframe, karena menampilkan kerangka awal tanpa interaksi' },
      { id: 'B', teks: 'Mockup, karena menampilkan desain statis dengan detail visual' },
      { id: 'C', teks: 'Prototype, karena memungkinkan simulasi interaksi pengguna' },
      { id: 'D', teks: 'Struktur Navigasi, karena menggambarkan seluruh tampilan akhir aplikasi' },
    ],
  },
  {
    id: 'Q010',
    pertanyaan: 'Sebuah sistem memiliki banyak class yang dikelompokkan ke dalam modul User, Product, dan Transaction. Tim ingin menggambarkan pengelompokan tersebut beserta ketergantungan antarbagian sistem agar struktur aplikasi lebih mudah dipahami. Diagram UML yang paling tepat digunakan adalah ...',
    pilihan: [
      { id: 'A', teks: 'Activity Diagram' },
      { id: 'B', teks: 'Package Diagram' },
      { id: 'C', teks: 'Sequence Diagram' },
      { id: 'D', teks: 'Use Case Diagram' },
    ],
  },
  {
    id: 'Q011',
    pertanyaan: 'Seorang tester melakukan pengujian fitur login dengan memasukkan username dan password yang benar maupun salah, kemudian memeriksa respons sistem tanpa melihat source code. Metode pengujian yang digunakan adalah ...',
    pilihan: [
      { id: 'A', teks: 'Black Box Testing' },
      { id: 'B', teks: 'White Box Testing' },
      { id: 'C', teks: 'Unit Testing' },
      { id: 'D', teks: 'Integration Testing' },
    ],
  },
  {
    id: 'Q012',
    pertanyaan: 'Sebuah tim menyusun test case untuk fitur login dengan skenario memasukkan password yang salah. Manakah expected result yang paling tepat agar pengujian dapat dilakukan secara objektif?',
    pilihan: [
      { id: 'A', teks: 'Sistem harus memiliki tampilan login yang menarik dan modern' },
      { id: 'B', teks: 'Sistem sebaiknya memproses login dengan cepat' },
      { id: 'C', teks: 'Pengguna diharapkan merasa nyaman ketika melakukan login' },
      { id: 'D', teks: 'Sistem menolak login, menampilkan pesan kesalahan, dan pengguna tetap berada di halaman login' },
    ],
  },
  {
    id: 'Q013',
    pertanyaan: 'Dalam pengembangan aplikasi berbasis tim, setiap developer melakukan perubahan kode melalui repository Git. Tim ingin memastikan setiap perubahan kode dapat digabungkan dan diuji secara otomatis sehingga bug dapat ditemukan lebih awal. Praktik DevOps yang paling sesuai adalah ...',
    pilihan: [
      { id: 'A', teks: 'Continuous Deployment' },
      { id: 'B', teks: 'Continuous Integration' },
      { id: 'C', teks: 'Infrastructure as Code' },
      { id: 'D', teks: 'Monitoring and Logging' },
    ],
  },
  {
    id: 'Q014',
    pertanyaan: 'Sebuah perusahaan ingin merilis fitur baru kepada 10% pengguna terlebih dahulu untuk memantau performa dan mendeteksi masalah sebelum fitur tersedia untuk seluruh pengguna. Strategi deployment yang digunakan adalah ...',
    pilihan: [
      { id: 'A', teks: 'Canary Release' },
      { id: 'B', teks: 'Blue-Green Deployment' },
      { id: 'C', teks: 'Traditional Deployment' },
      { id: 'D', teks: 'Big Bang Deployment' },
    ],
  },
  {
    id: 'Q015',
    pertanyaan: 'Sebuah aplikasi web terdiri dari web server, application server, dan database server. Tim pengembang ingin mendokumentasikan perangkat lunak yang berjalan pada setiap server serta jalur komunikasi antarserver. Diagram yang paling sesuai adalah ...',
    pilihan: [
      { id: 'A', teks: 'Class Diagram' },
      { id: 'B', teks: 'Package Diagram' },
      { id: 'C', teks: 'Deployment Diagram' },
      { id: 'D', teks: 'Activity Diagram' },
    ],
  },
]

export const KUNCI: Record<string, string> = {
  Q001: 'C',
  Q002: 'B',
  Q003: 'D',
  Q004: 'A',
  Q005: 'B',
  Q006: 'C',
  Q007: 'A',
  Q008: 'D',
  Q009: 'C',
  Q010: 'B',
  Q011: 'A',
  Q012: 'D',
  Q013: 'B',
  Q014: 'A',
  Q015: 'C',
}
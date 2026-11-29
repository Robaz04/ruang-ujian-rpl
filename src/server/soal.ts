import 'server-only'
import { z } from 'zod'

export const PilihanSchema = z.object({ id: z.string().min(1), teks: z.string() })
export const SoalSchema = z.object({ id: z.string().min(1), pertanyaan: z.string(), pilihan: z.array(PilihanSchema).min(2) })

export const SOAL: z.infer<typeof SoalSchema>[] = [
  {
    id: 'Q001',
    pertanyaan: 'Sebuah universitas mengembangkan website yang memiliki ratusan halaman informasi akademik. Informasi disusun berdasarkan Fakultas → Program Studi → Mata Kuliah. Namun, pengguna juga harus dapat mengakses fitur bantuan dan pencarian dari halaman mana pun tanpa mengikuti hierarki tersebut.\nRancangan struktur navigasi yang paling sesuai adalah ...',
    pilihan: [
      { id: 'A', teks: 'Menggunakan Linear Navigation agar seluruh halaman dapat diakses secara bebas tanpa hierarki.' },
      { id: 'B', teks: 'Menggunakan Utility Navigation untuk semua konten agar pengguna dapat langsung berpindah halaman.' },
      { id: 'C', teks: 'Menggunakan Hierarchical Navigation untuk konten akademik dan Utility Navigation untuk bantuan serta pencarian.' },
      { id: 'D', teks: 'Menggunakan Hierarchical Navigation untuk seluruh fitur, termasuk bantuan dan pencarian, agar semuanya mengikuti struktur yang sama.' },
    ],
  },
  {
    id: 'Q002',
    pertanyaan: 'Sebuah platform pendidikan digunakan oleh tiga kelompok pengguna: mahasiswa, dosen, dan administrator. Setelah diuji, pengguna sering kesulitan karena seluruh fitur dicampur dalam satu menu, meskipun kebutuhan masing-masing kelompok berbeda.\nTim berencana merancang ulang navigasi tanpa menghilangkan fitur yang sudah ada. Strategi yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Menggunakan Audience-Based Navigation dengan mengelompokkan fitur berdasarkan kebutuhan masing-masing peran pengguna.' },
      { id: 'B', teks: 'Menggunakan Object-Based Navigation dengan mengelompokkan semua menu berdasarkan tabel database yang digunakan.' },
      { id: 'C', teks: 'Menggunakan Linear Navigation agar setiap pengguna harus melewati urutan menu yang sama.' },
      { id: 'D', teks: 'Menggunakan Search Engine Optimized Navigation agar semua fitur lebih mudah ditemukan melalui mesin pencari.' },
    ],
  },
  {
    id: 'Q003',
    pertanyaan: 'Sebuah aplikasi penggalangan dana memiliki fitur donasi, pendaftaran relawan, pelacakan donasi, dan informasi kegiatan sosial. Berdasarkan pengujian awal, pengguna lebih sering mencari tindakan yang ingin mereka lakukan dibandingkan mencari informasi berdasarkan kategori topik.\nJika tim ingin mengurangi kebingungan pengguna saat mencari fitur utama, teknik penyusunan navigasi yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Object-Based, dengan mengelompokkan konten berdasarkan jenis informasi dan objek.' },
      { id: 'B', teks: 'Audience-Based, dengan memisahkan seluruh konten berdasarkan kategori pengguna.' },
      { id: 'C', teks: 'Search Engine Optimized, dengan mengutamakan halaman yang memiliki kata kunci populer.' },
      { id: 'D', teks: 'Action-Based, dengan mengelompokkan navigasi berdasarkan aktivitas yang ingin dilakukan pengguna.' },
    ],
  },
  {
    id: 'Q004',
    pertanyaan: 'Sebuah kelompok telah membuat mockup aplikasi pemesanan tiket dengan desain visual lengkap. Saat evaluasi, stakeholder ingin memastikan apakah pengguna dapat memilih jadwal, menentukan kursi, melakukan pembayaran, dan menerima konfirmasi tanpa kebingungan.\nKelompok tersebut hanya memperlihatkan gambar setiap halaman secara terpisah. Stakeholder menilai metode evaluasi tersebut belum cukup.\nLangkah paling tepat untuk mengatasi masalah tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Menambah detail warna, ikon, dan tipografi agar setiap mockup semakin realistis.' },
      { id: 'B', teks: 'Membuat high-fidelity prototype interaktif untuk menguji perpindahan halaman dan alur pengguna.' },
      { id: 'C', teks: 'Mengubah semua mockup menjadi wireframe agar stakeholder lebih fokus pada tata letak.' },
      { id: 'D', teks: 'Langsung mengimplementasikan aplikasi karena desain visual sudah selesai.' },
    ],
  },
  {
    id: 'Q005',
    pertanyaan: 'Sebuah prototype aplikasi konsultasi online telah diuji kepada 10 calon pengguna. Hasilnya menunjukkan 7 pengguna tidak berhasil menyelesaikan proses pemesanan konsultasi karena kesulitan menemukan tombol konfirmasi. Tim sebelumnya menganggap desain tersebut sudah intuitif.\nBerdasarkan pendekatan Design Thinking yang dipelajari, tindakan paling tepat selanjutnya adalah ...',
    pilihan: [
      { id: 'A', teks: 'Mempertahankan desain karena sebagian pengguna tetap dapat menyelesaikan proses.' },
      { id: 'B', teks: 'Mengimplementasikan aplikasi terlebih dahulu dan memperbaiki navigasi setelah dirilis.' },
      { id: 'C', teks: 'Mengevaluasi hasil pengujian, memperbaiki rancangan interaksi, lalu menguji kembali prototype.' },
      { id: 'D', teks: 'Menambahkan lebih banyak fitur agar pengguna memiliki alternatif ketika mengalami kesulitan.' },
    ],
  },
  {
    id: 'Q006',
    pertanyaan: 'Sebuah aplikasi pengolahan data memiliki alur berikut:\nData mentah → Pembersihan data → Normalisasi → Transformasi → Penyimpanan.\nSetiap tahap hanya mengerjakan satu tugas dan hasilnya diteruskan secara berurutan ke tahap berikutnya. Tim ingin setiap tahap dapat dikembangkan secara terpisah tanpa banyak memengaruhi tahap lainnya.\nPola arsitektur yang paling tepat digunakan adalah ...',
    pilihan: [
      { id: 'A', teks: 'Pipeline Architecture, karena pemrosesan dibagi menjadi filter independen yang terhubung melalui aliran data.' },
      { id: 'B', teks: 'Layered Architecture, karena seluruh proses wajib dibagi menjadi presentation, business, persistence, dan database.' },
      { id: 'C', teks: 'Microkernel Architecture, karena setiap proses harus dijadikan plug-in yang berjalan di atas sistem inti.' },
      { id: 'D', teks: 'Event-driven Architecture, karena setiap tahap harus menunggu event asinkron dari pengguna.' },
    ],
  },
  {
    id: 'Q007',
    pertanyaan: 'Sebuah aplikasi e-commerce memproses pesanan melalui beberapa layanan. Setelah pesanan berhasil dibuat, sistem perlu mengirim email, memperbarui stok, dan mencatat aktivitas pelanggan.\nAwalnya, seluruh proses dilakukan secara berurutan sehingga pengguna harus menunggu semua layanan selesai sebelum menerima konfirmasi pesanan.\nTim ingin layanan-layanan tersebut dapat merespons kejadian pesanan baru secara terpisah dan tidak harus menunggu satu sama lain.\nPendekatan arsitektur yang paling sesuai adalah ...',
    pilihan: [
      { id: 'A', teks: 'Layered Architecture, karena setiap layanan harus ditempatkan dalam satu lapisan sesuai urutan pemrosesan.' },
      { id: 'B', teks: 'Pipeline Architecture, karena seluruh layanan harus menerima data secara berurutan dari layanan sebelumnya.' },
      { id: 'C', teks: 'Microkernel Architecture, karena semua layanan harus dikembangkan sebagai plug-in dari sistem utama.' },
      { id: 'D', teks: 'Event-driven Architecture, karena layanan dapat merespons event secara asinkron dan lebih independen.' },
    ],
  },
  {
    id: 'Q008',
    pertanyaan: 'Sebuah perusahaan mengembangkan aplikasi editor dokumen. Aplikasi memiliki fungsi inti untuk membuka, menyimpan, dan mengedit teks. Namun, perusahaan ingin pengguna dapat memasang fitur tambahan seperti penerjemah, pemeriksa ejaan, dan pengelola referensi tanpa mengubah fungsi inti aplikasi.\nPola arsitektur yang paling sesuai adalah ...',
    pilihan: [
      { id: 'A', teks: 'Pipeline Architecture, karena setiap fitur tambahan harus diproses secara berurutan.' },
      { id: 'B', teks: 'Microkernel Architecture, karena memisahkan sistem inti dengan komponen plug-in yang dapat diperluas.' },
      { id: 'C', teks: 'Layered Architecture, karena seluruh fitur tambahan harus berada pada lapisan database.' },
      { id: 'D', teks: 'Event-driven Architecture, karena seluruh fitur tambahan harus berjalan secara asinkron.' },
    ],
  },
  {
    id: 'Q009',
    pertanyaan: 'Sebuah platform digital memiliki tiga layanan utama: katalog produk, pembayaran, dan rekomendasi produk. Kebutuhan pengembangannya berbeda. Katalog sering menerima lonjakan traffic, pembayaran membutuhkan pengelolaan yang lebih ketat, dan rekomendasi sering diperbarui.\nPerusahaan memiliki tim serta infrastruktur yang mampu mengelola sistem terdistribusi. Mereka ingin setiap layanan dapat dikembangkan, dirilis, dan ditingkatkan kapasitasnya secara independen.\nKeputusan arsitektur paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Menggunakan Layered Architecture dalam satu aplikasi besar agar seluruh layanan selalu dirilis bersamaan.' },
      { id: 'B', teks: 'Menggunakan Pipeline Architecture agar setiap permintaan harus melewati ketiga layanan secara berurutan.' },
      { id: 'C', teks: 'Menggunakan Microservices Architecture dengan pemisahan layanan berdasarkan tanggung jawab bisnis.' },
      { id: 'D', teks: 'Menggunakan Microkernel Architecture dengan menjadikan katalog dan pembayaran sebagai plug-in dari rekomendasi.' },
    ],
  },
  {
    id: 'Q010',
    pertanyaan: 'Dalam sebuah Package Diagram, package Reporting hanya membutuhkan satu class bernama CurrencyFormatter yang berada di dalam package Utility.\nTim tidak ingin mengimpor seluruh elemen Utility karena sebagian besar fungsinya tidak diperlukan oleh Reporting.\nJenis hubungan yang paling tepat digunakan adalah ...',
    pilihan: [
      { id: 'A', teks: 'Element Import, karena hanya elemen tertentu dari package lain yang dibutuhkan.' },
      { id: 'B', teks: 'Package Import, karena seluruh isi package lain harus tersedia.' },
      { id: 'C', teks: 'Package Merge, karena kedua package harus digabungkan menjadi satu definisi.' },
      { id: 'D', teks: 'Generalization, karena Reporting merupakan turunan dari Utility.' },
    ],
  },
  {
    id: 'Q011',
    pertanyaan: 'Sebuah aplikasi inventaris memiliki requirement bahwa jumlah barang yang dimasukkan harus lebih besar dari 0. Seorang tester mendapatkan hasil pengujian berikut:\n\nTest Case | Input | Expected Result | Actual Result\nTC-01 | 5 | Diterima | Diterima\nTC-02 | 0 | Ditolak | Diterima\nTC-03 | -3 | Ditolak | Ditolak\n\nBerdasarkan hasil tersebut, kesimpulan paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Seluruh test case berhasil karena sistem dapat memproses input bilangan positif dan negatif.' },
      { id: 'B', teks: 'TC-02 gagal karena sistem menerima input yang seharusnya ditolak berdasarkan requirement.' },
      { id: 'C', teks: 'TC-03 gagal karena sistem seharusnya menerima seluruh input numerik.' },
      { id: 'D', teks: 'TC-01 dan TC-02 berhasil karena keduanya tidak menghasilkan error saat diproses.' },
    ],
  },
  {
    id: 'Q012',
    pertanyaan: 'Sebuah aplikasi menghitung total pembayaran menggunakan dua komponen: DiscountCalculator dan PaymentCalculator. Kedua komponen telah lolos Unit Testing secara terpisah.\nNamun, ketika keduanya digabungkan, diskon yang dihitung tidak diteruskan dengan benar ke proses pembayaran sehingga total akhir menjadi salah.\nPengujian paling tepat untuk mengidentifikasi masalah tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Usability Testing, karena hasil pembayaran yang salah akan mengganggu kenyamanan pengguna.' },
      { id: 'B', teks: 'Stress Testing, karena kesalahan baru muncul ketika komponen digunakan bersamaan.' },
      { id: 'C', teks: 'Unit Testing ulang secara terpisah tanpa menghubungkan kedua komponen.' },
      { id: 'D', teks: 'Integration Testing, karena kesalahan muncul pada interaksi antara komponen yang digabungkan.' },
    ],
  },
  {
    id: 'Q013',
    pertanyaan: 'Seorang developer menerapkan Test-driven Development (TDD) untuk membuat fitur validasi email. Ia terlebih dahulu menulis unit test yang menyatakan bahwa email tanpa simbol @ harus ditolak. Ketika dijalankan, test tersebut gagal karena fungsi validasi belum dibuat.\nBerdasarkan alur TDD, tindakan paling tepat selanjutnya adalah ...',
    pilihan: [
      { id: 'A', teks: 'Menghapus test yang gagal karena fungsi validasi belum tersedia.' },
      { id: 'B', teks: 'Membuat seluruh fitur validasi tambahan sebelum menjalankan pengujian kembali.' },
      { id: 'C', teks: 'Menulis kode fungsional secukupnya agar test berhasil, kemudian melakukan refactoring dan pengujian ulang.' },
      { id: 'D', teks: 'Langsung melakukan deployment agar fungsi validasi dapat diuji oleh pengguna sesungguhnya.' },
    ],
  },
  {
    id: 'Q014',
    pertanyaan: 'Sebuah tim memperbaiki bug pada fitur perhitungan pajak dalam aplikasi keuangan. Setelah perbaikan dilakukan, perhitungan pajak sudah benar. Namun, fitur ekspor laporan yang sebelumnya berjalan normal menjadi menghasilkan data yang salah.\nTim menyadari bahwa mereka hanya menguji fungsi pajak yang baru diperbaiki.\nStrategi pengujian yang paling tepat untuk mencegah masalah serupa adalah ...',
    pilihan: [
      { id: 'A', teks: 'Melakukan Regression Testing terhadap fungsi-fungsi terkait dan bagian sistem yang mungkin terdampak perubahan.' },
      { id: 'B', teks: 'Melakukan Unit Testing hanya pada fungsi pajak yang sebelumnya mengalami bug.' },
      { id: 'C', teks: 'Melakukan Security Testing untuk memastikan perubahan tidak menyebabkan kebocoran data.' },
      { id: 'D', teks: 'Melakukan Usability Testing untuk memastikan tampilan ekspor laporan mudah digunakan.' },
    ],
  },
  {
    id: 'Q015',
    pertanyaan: 'Sebuah aplikasi pemesanan tiket diperkirakan melayani 300 pengguna secara bersamaan pada kondisi normal. Tim ingin mengetahui batas kemampuan sistem dan bagaimana aplikasi berperilaku ketika menghadapi lonjakan ekstrem hingga 5.000 pengguna secara bersamaan.\nPengujian yang paling tepat untuk memenuhi tujuan tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Functional Testing, untuk memeriksa apakah seluruh fitur bekerja sesuai kebutuhan.' },
      { id: 'B', teks: 'Stress Testing, untuk menguji perilaku dan batas ketahanan sistem dalam kondisi beban ekstrem.' },
      { id: 'C', teks: 'Usability Testing, untuk mengukur kemudahan pengguna menyelesaikan proses pemesanan.' },
      { id: 'D', teks: 'Regression Testing, untuk mengetahui apakah fitur lama tetap bekerja setelah perubahan kode.' },
    ],
  },
  {
    id: 'Q016',
    pertanyaan: 'Sebuah perusahaan menerapkan pipeline CI/CD dengan alur berikut:\nDeveloper melakukan push kode → Build otomatis → Automated Testing → Artefak siap dirilis.\nNamun, perusahaan menerapkan kebijakan bahwa perilisan ke production tetap membutuhkan persetujuan manual dari tim operasional.\nPraktik yang paling sesuai untuk menggambarkan mekanisme tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Continuous Deployment, karena seluruh perubahan yang lolos pengujian langsung masuk production tanpa persetujuan.' },
      { id: 'B', teks: 'Continuous Integration saja, karena proses otomatis berhenti setelah kode digabungkan.' },
      { id: 'C', teks: 'Traditional Deployment, karena seluruh proses build dan pengujian dilakukan secara manual.' },
      { id: 'D', teks: 'Continuous Delivery, karena perubahan disiapkan agar siap dirilis, sementara deployment production tetap dapat memerlukan persetujuan.' },
    ],
  },
  {
    id: 'Q017',
    pertanyaan: 'Sebuah perusahaan ingin memperkenalkan fitur pembayaran baru. Fitur tersebut telah lulus pengujian internal, tetapi perusahaan khawatir akan muncul masalah performa ketika digunakan dalam kondisi nyata.\nTim memutuskan merilis fitur kepada 5% pengguna terlebih dahulu, memantau error dan performa, kemudian memperluas jumlah pengguna jika hasilnya baik.\nStrategi paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Canary Release, karena fitur diperkenalkan secara terbatas untuk memvalidasi perilakunya sebelum dirilis lebih luas.' },
      { id: 'B', teks: 'Blue-Green Deployment, karena dua lingkungan produksi identik harus selalu aktif menerima traffic secara bersamaan.' },
      { id: 'C', teks: 'A/B Testing, karena tujuan utamanya adalah membandingkan dua desain berdasarkan preferensi pengguna.' },
      { id: 'D', teks: 'Traditional Deployment, karena fitur baru langsung menggantikan seluruh versi sebelumnya.' },
    ],
  },
  {
    id: 'Q018',
    pertanyaan: 'Sebuah tim UI/UX membuat dua versi halaman checkout.\nVersi A menggunakan satu halaman checkout.\nVersi B menggunakan tiga tahap checkout.\nKedua versi berfungsi dengan baik. Tim ingin menentukan desain yang menghasilkan tingkat penyelesaian transaksi lebih tinggi menggunakan data perilaku pengguna sebenarnya.\nPendekatan yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Canary Release, karena cukup menampilkan versi B kepada sedikit pengguna lalu memeriksa error.' },
      { id: 'B', teks: 'Dark Launching, karena kedua versi sebaiknya tidak diketahui atau dilihat oleh pengguna.' },
      { id: 'C', teks: 'A/B Testing, karena dua variasi dibandingkan menggunakan metrik perilaku pengguna.' },
      { id: 'D', teks: 'Blue-Green Deployment, karena seluruh traffic harus dipindahkan dari versi A ke versi B sekaligus.' },
    ],
  },
  {
    id: 'Q019',
    pertanyaan: 'Sebuah perusahaan telah melakukan deployment fitur rekomendasi produk. Namun, fitur tersebut belum ingin diaktifkan untuk seluruh pengguna.\nTim juga ingin dapat menonaktifkan fitur secara cepat jika terjadi gangguan, tanpa melakukan perubahan source code atau deployment ulang.\nMekanisme yang paling sesuai adalah ...',
    pilihan: [
      { id: 'A', teks: 'Canary Release dengan melakukan deployment aplikasi baru setiap kali fitur diaktifkan atau dinonaktifkan.' },
      { id: 'B', teks: 'Feature Toggle atau Feature Flag untuk mengontrol perilaku fitur melalui konfigurasi.' },
      { id: 'C', teks: 'Blue-Green Deployment dengan menjalankan dua aplikasi berbeda untuk setiap perubahan status fitur.' },
      { id: 'D', teks: 'Infrastructure as Code untuk membangun ulang lingkungan server ketika status fitur berubah.' },
    ],
  },
  {
    id: 'Q020',
    pertanyaan: 'Sebuah aplikasi web dijalankan dengan arsitektur berikut:\n- Web Server menjalankan frontend.\n- Application Server menjalankan backend API.\n- Database Server menyimpan data.\n- Frontend dan backend berkomunikasi melalui HTTPS.\n- Backend terhubung ke database.\nTim diminta membuat Deployment Diagram yang menunjukkan arsitektur runtime aplikasi secara tepat.\nRepresentasi yang paling sesuai adalah ...',
    pilihan: [
      { id: 'A', teks: 'Menampilkan ketiga server sebagai use case dan menghubungkannya dengan association.' },
      { id: 'B', teks: 'Menampilkan frontend, backend, dan database sebagai aktor karena semuanya berinteraksi.' },
      { id: 'C', teks: 'Menampilkan seluruh fitur aplikasi sebagai package tanpa menunjukkan lingkungan eksekusinya.' },
      { id: 'D', teks: 'Menampilkan node untuk lingkungan eksekusi, artifact yang dijalankan, serta communication path antarnode.' },
    ],
  },
  {
    id: 'Q021',
    pertanyaan: 'Sebuah perusahaan melakukan tiga pekerjaan pemeliharaan aplikasi:\n1. Memperbaiki kesalahan perhitungan total transaksi.\n2. Menyesuaikan aplikasi agar kompatibel dengan versi sistem operasi terbaru.\n3. Menyederhanakan tampilan dashboard berdasarkan feedback pengguna.\nUrutan jenis Software Maintenance yang paling tepat adalah ...',
    pilihan: [
      { id: 'A', teks: 'Preventive → Corrective → Adaptive' },
      { id: 'B', teks: 'Adaptive → Perfective → Corrective' },
      { id: 'C', teks: 'Corrective → Adaptive → Perfective' },
      { id: 'D', teks: 'Corrective → Preventive → Adaptive' },
    ],
  },
  {
    id: 'Q022',
    pertanyaan: 'Sebuah aplikasi memiliki hasil monitoring berikut:\n\nMetrik | Hasil\nAvailability | 99,9%\nResponse Time | 5,2 detik\nError Rate | 12%\nCPU Usage | 95%\n\nTim operasional menyatakan bahwa aplikasi dalam kondisi baik karena availability mendekati 100%. Namun, banyak pengguna mengeluhkan aplikasi lambat dan gagal memproses permintaan.\nKesimpulan paling tepat berdasarkan data tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Availability tinggi tidak menjamin kualitas layanan; response time, error rate, dan resource usage menunjukkan masalah yang perlu ditelusuri.' },
      { id: 'B', teks: 'Aplikasi dapat dinyatakan stabil karena availability merupakan satu-satunya indikator kualitas layanan.' },
      { id: 'C', teks: 'Error rate dapat diabaikan selama CPU usage menunjukkan server masih menjalankan proses.' },
      { id: 'D', teks: 'Response time tidak relevan karena aplikasi tetap dapat diakses oleh sebagian besar pengguna.' },
    ],
  },
  {
    id: 'Q023',
    pertanyaan: 'Sebuah tim pengembangan mengidentifikasi risiko bahwa backend developer utama mungkin mengundurkan diri sebelum proyek selesai.\nProject Manager melakukan tiga tindakan:\n1. Menyiapkan dokumentasi teknis dan anggota cadangan.\n2. Memantau kondisi kerja serta potensi pergantian anggota.\n3. Menyiapkan redistribusi pekerjaan dan perubahan jadwal jika developer benar-benar keluar.\nBerdasarkan RMMM, urutan tindakan tersebut adalah ...',
    pilihan: [
      { id: 'A', teks: 'Risk Monitoring → Risk Mitigation → Risk Management Plan' },
      { id: 'B', teks: 'Risk Mitigation → Risk Monitoring → Risk Management Plan' },
      { id: 'C', teks: 'Risk Management Plan → Risk Mitigation → Risk Monitoring' },
      { id: 'D', teks: 'Risk Mitigation → Risk Management Plan → Risk Monitoring' },
    ],
  },
  {
    id: 'Q024',
    pertanyaan: 'Sebuah aplikasi telah mengalami perubahan besar pada fitur pendaftaran. Developer telah menyelesaikan implementasi dan pengujian sistem menunjukkan bahwa fungsi berjalan sesuai spesifikasi teknis.\nNamun, sebelum versi baru diserahkan, tim perlu memastikan bahwa perubahan tersebut benar-benar memenuhi kebutuhan pengguna yang sebelumnya mengajukan permintaan.\nTahapan Software Maintenance yang paling tepat dilakukan selanjutnya adalah ...',
    pilihan: [
      { id: 'A', teks: 'Identifikasi dan Pelacakan, untuk menentukan kembali bagian aplikasi yang perlu diubah.' },
      { id: 'B', teks: 'Implementasi, untuk menambahkan modul baru sebelum menerima feedback pengguna.' },
      { id: 'C', teks: 'Delivery, untuk langsung memperbarui aplikasi tanpa evaluasi pengguna.' },
      { id: 'D', teks: 'Acceptance Testing, agar pengguna memvalidasi hasil perubahan berdasarkan kebutuhan yang diajukan.' },
    ],
  },
  {
    id: 'Q025',
    pertanyaan: 'Sebuah perusahaan ingin mengganti aplikasi lama dengan sistem baru. Setelah dianalisis, sebagian modul aplikasi lama, seperti perhitungan pajak dan pembuatan invoice, masih dapat digunakan.\nTim memutuskan mengidentifikasi modul-modul tersebut, memodifikasinya sesuai kebutuhan baru, dan mengintegrasikannya ke dalam sistem pengganti.\nBerdasarkan model Software Maintenance yang dipelajari, pendekatan tersebut paling sesuai dengan ...',
    pilihan: [
      { id: 'A', teks: 'Quick-fix Model, karena seluruh perubahan dilakukan langsung tanpa analisis mendalam.' },
      { id: 'B', teks: 'Iterative Enhancement Model, karena seluruh sistem harus ditulis ulang melalui iterasi kecil.' },
      { id: 'C', teks: 'Reuse-oriented Model, karena komponen dari sistem lama dimanfaatkan dan disesuaikan untuk sistem baru.' },
      { id: 'D', teks: 'Corrective Maintenance, karena fokus utama perubahan adalah memperbaiki kesalahan logika yang ditemukan.' },
    ],
  },
]

export const KUNCI: Record<string, string> = {
  Q001: 'C',
  Q002: 'A',
  Q003: 'D',
  Q004: 'B',
  Q005: 'C',
  Q006: 'A',
  Q007: 'D',
  Q008: 'B',
  Q009: 'C',
  Q010: 'A',
  Q011: 'B',
  Q012: 'D',
  Q013: 'C',
  Q014: 'A',
  Q015: 'B',
  Q016: 'D',
  Q017: 'A',
  Q018: 'C',
  Q019: 'B',
  Q020: 'D',
  Q021: 'C',
  Q022: 'A',
  Q023: 'B',
  Q024: 'D',
  Q025: 'C',
}
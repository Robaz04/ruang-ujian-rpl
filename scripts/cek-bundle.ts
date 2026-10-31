import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Cek bundle klien: konten soal dari src/server/soal.ts tidak boleh
 * muncul di .next/static (acceptance PRD §16 nomor 1).
 *
 * Yang dicek (diparse dari soal.ts):
 * - id soal (mis. Q001): string spesifik aplikasi.
 * - teks pertanyaan (kalimat utuh).
 * - teks opsi dengan panjang >= 8 huruf, agar kata generik pendek
 *   (HTML, Stack, HTTPS, dll.) yang wajar ada di library tidak
 *   memicu false positive.
 */
function cekBundle(): void {
  const root = process.cwd()
  const sumber = readFileSync(join(root, 'src/server/soal.ts'), 'utf8')

  const ambilSemua = (pola: RegExp): string[] => Array.from(sumber.matchAll(pola), (m) => m[1])
  const larangan = [
    ...ambilSemua(/id:\s*'([^']+)'/g).filter((t) => t.length >= 2),
    ...ambilSemua(/pertanyaan:\s*'([^']+)'/g),
    ...ambilSemua(/teks:\s*'([^']+)'/g).filter((t) => t.length >= 8),
  ]
  if (larangan.length === 0) throw new Error('Tidak ada konten soal terdeteksi di src/server/soal.ts')

  const staticDir = join(root, '.next', 'static')
  let file: string[] = []
  try {
    file = readdirSync(staticDir, { recursive: true }).filter((f) => typeof f === 'string' && /\.(js|txt)$/.test(f)) as string[]
  } catch {
    throw new Error('Folder .next/static tidak ditemukan. Jalankan `npm run build` dulu.')
  }
  const pelanggaran: string[] = []
  for (const nama of file) {
    const path = join(staticDir, String(nama))
    if (!statSync(path).isFile()) continue
    const isi = readFileSync(path, 'utf8')
    for (const terlarang of larangan) {
      if (isi.includes(terlarang)) pelanggaran.push(`${nama}: "${terlarang}"`)
    }
  }
  if (pelanggaran.length > 0) {
    console.error('BOCOR: konten soal ditemukan di bundle klien:')
    for (const p of pelanggaran) console.error(`  - ${p}`)
    process.exit(1)
  }
  console.log(`Aman: ${larangan.length} string soal tidak ditemukan di ${file.length} file bundle klien.`)
}

cekBundle()

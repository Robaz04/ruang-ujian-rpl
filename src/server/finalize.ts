import 'server-only'
import { db } from '@/server/db'
import { KUNCI, SOAL } from '@/server/soal'

type Jawaban = Record<string, string>
type SoalPenilaian = { id: string; pilihan: { id: string }[] }
type HasilSkor = { benar: number; total: number; skor: number }

export function hitungSkor(
  jawaban: Jawaban,
  soal: SoalPenilaian[] = SOAL,
  kunci: Record<string, string> = KUNCI,
): HasilSkor {
  let benar = 0
  for (const item of soal) {
    const jawabanMhs = jawaban[item.id]
    if (jawabanMhs && item.pilihan.some((pilihan) => pilihan.id === jawabanMhs) && kunci[item.id] === jawabanMhs) benar++
  }
  const total = soal.length
  return { benar, total, skor: total === 0 ? 0 : Math.round((benar / total) * 100) }
}

export async function finalizeMahasiswa(npm: string): Promise<boolean> {
  const { data: row, error: readError } = await db
    .from('mahasiswa').select('status_mhs').eq('npm', npm).maybeSingle()
  if (readError) throw new Error('Gagal membaca status mahasiswa untuk finalisasi')
  if (!row || !['MENGERJAKAN', 'TERKUNCI'].includes(row.status_mhs)) return false

  const { data: answers, error: answersError } = await db
    .from('jawaban_mhs').select('list_jawaban').eq('npm', npm).maybeSingle()
  if (answersError) throw new Error('Gagal membaca jawaban mahasiswa untuk penilaian')
  const result = hitungSkor((answers?.list_jawaban ?? {}) as Jawaban)
  const { data: updated, error: updateError } = await db
    .from('mahasiswa')
    .update({ status_mhs: 'SELESAI', jumlah_benar: result.benar, skor: result.skor, selesai_at: new Date().toISOString() })
    .eq('npm', npm).in('status_mhs', ['MENGERJAKAN', 'TERKUNCI']).select('npm').maybeSingle()
  if (updateError) throw new Error('Gagal menyimpan hasil finalisasi mahasiswa')
  return Boolean(updated)
}

export async function finalizeAll(): Promise<number> {
  const { data: active, error } = await db.from('mahasiswa').select('npm').in('status_mhs', ['MENGERJAKAN', 'TERKUNCI'])
  if (error) throw new Error('Gagal mengambil mahasiswa aktif untuk finalisasi')
  const results = await Promise.all((active ?? []).map(({ npm }) => finalizeMahasiswa(npm)))
  return results.filter(Boolean).length
}

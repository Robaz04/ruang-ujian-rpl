import { NextResponse } from 'next/server'
import { requireMahasiswa } from '@/server/auth'
import { buatSeed, soalUntuk } from '@/server/acak'
import { cekDeadline, waktuServer } from '@/server/ujian'
import { db } from '@/server/db'

export async function POST() {
  const mhs = await requireMahasiswa()
  if (!mhs) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  const now = await waktuServer()
  const config = await cekDeadline(new Date(now))

  const { data: mahasiswa, error: errorMhs } = await db.from('mahasiswa').select('*').eq('npm', mhs.npm).maybeSingle()
  if (errorMhs || !mahasiswa) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })

  const noStore = { headers: { 'Cache-Control': 'no-store' } }

  // Terkunci: jangan kirim soal sama sekali (BR-05).
  if (mahasiswa.status_mhs === 'TERKUNCI') {
    return NextResponse.json({ status: 'TERKUNCI', waktu_berakhir: config.waktu_berakhir, server_now: now }, noStore)
  }
  if (mahasiswa.status_mhs === 'SELESAI') {
    return NextResponse.json({ error: 'UJIAN_SELESAI' }, { status: 409, headers: { 'Cache-Control': 'no-store' } })
  }

  // Mulai hanya boleh saat ujian BERJALAN dan sebelum deadline (BR-04).
  const deadline = config.waktu_berakhir
  if (config.status !== 'BERJALAN' || !deadline || Date.parse(now) >= Date.parse(deadline)) {
    return NextResponse.json({ error: 'UJIAN_TIDAK_BERJALAN' }, { status: 409, headers: { 'Cache-Control': 'no-store' } })
  }

  let seed: number | null = mahasiswa.seed
  let statusMhs: string = mahasiswa.status_mhs

  if (mahasiswa.status_mhs === 'BELUM_MULAI') {
    // Klaim seed secara kondisional (seed masih null) agar aman terhadap
    // dua permintaan paralel: hanya satu yang berhasil mengklaim.
    seed = buatSeed()
    const { data: claimed, error: errorClaim } = await db.from('mahasiswa')
      .update({ seed, status_mhs: 'MENGERJAKAN', mulai_at: now })
      .eq('npm', mhs.npm).is('seed', null)
      .select('*').maybeSingle()
    if (errorClaim) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })
    if (!claimed) {
      // Sudah diklaim permintaan lain; baca ulang status terbaru.
      const { data: terbaru, error: errorBaca } = await db.from('mahasiswa').select('*').eq('npm', mhs.npm).maybeSingle()
      if (errorBaca || !terbaru) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })
      if (terbaru.status_mhs === 'TERKUNCI') {
        return NextResponse.json({ status: 'TERKUNCI', waktu_berakhir: deadline, server_now: now }, noStore)
      }
      if (terbaru.status_mhs !== 'MENGERJAKAN' || terbaru.seed == null) {
        return NextResponse.json({ error: 'UJIAN_TIDAK_BERJALAN' }, { status: 409, headers: { 'Cache-Control': 'no-store' } })
      }
      seed = terbaru.seed
      statusMhs = terbaru.status_mhs
    } else {
      seed = claimed.seed
      statusMhs = claimed.status_mhs
      const { error: errorInsert } = await db.from('jawaban_mhs')
        .upsert({ npm: mhs.npm, list_jawaban: {}, ditandai: [] }, { onConflict: 'npm', ignoreDuplicates: true })
      if (errorInsert) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })
    }
  }

  if (statusMhs !== 'MENGERJAKAN' || seed == null) {
    return NextResponse.json({ error: 'UJIAN_TIDAK_BERJALAN' }, { status: 409, headers: { 'Cache-Control': 'no-store' } })
  }

  const { data: jawabanRow, error: errorJawaban } = await db.from('jawaban_mhs').select('*').eq('npm', mhs.npm).maybeSingle()
  if (errorJawaban) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })

  const sisaMs = Date.parse(deadline) - Date.parse(now)
  return NextResponse.json({
    status: 'MENGERJAKAN',
    npm: mhs.npm,
    sisa_menit: Math.max(0, Math.ceil(sisaMs / 60_000)),
    soal: soalUntuk(seed),
    jawaban: (jawabanRow?.list_jawaban as Record<string, string> | null) ?? {},
    ditandai: (jawabanRow?.ditandai as string[] | null) ?? [],
    waktu_berakhir: deadline,
    server_now: now,
  }, noStore)
}

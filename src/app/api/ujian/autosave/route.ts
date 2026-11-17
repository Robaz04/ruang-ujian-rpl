import { NextResponse } from 'next/server'
import { requireMahasiswa } from '@/server/auth'
import { SOAL } from '@/server/soal'
import { cekDeadline, waktuServer } from '@/server/ujian'
import { db } from '@/server/db'
import { autosaveSchema } from '@/types/api'

// Batas ukuran payload (BR-13): mencegah banjir data ke DB.
const MAX_PAYLOAD_BYTES = 64 * 1024

export const maxDuration = 30

export async function PUT(request: Request) {
  const mhs = await requireMahasiswa()
  if (!mhs) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })

  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > MAX_PAYLOAD_BYTES) return NextResponse.json({ error: 'PAYLOAD_TERLALU_BESAR' }, { status: 413 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 }) }
  const parsed = autosaveSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })

  const now = await waktuServer()
  const config = await cekDeadline(new Date(now))
  if (config.status !== 'BERJALAN' || !config.waktu_berakhir || Date.parse(now) >= Date.parse(config.waktu_berakhir)) {
    return NextResponse.json({ error: 'WAKTU_HABIS' }, { status: 409 })
  }

  const { data: mahasiswa, error: errorMhs } = await db.from('mahasiswa').select('status_mhs').eq('npm', mhs.npm).maybeSingle()
  if (errorMhs || !mahasiswa) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })
  if (mahasiswa.status_mhs === 'SELESAI') return NextResponse.json({ status: 'SELESAI' }, { headers: { 'Cache-Control': 'no-store' } })
  if (mahasiswa.status_mhs !== 'MENGERJAKAN') return NextResponse.json({ error: 'TIDAK_DAPAT_MENYIMPAN' }, { status: 409 })

  // Validasi id soal dan id opsi terhadap bank soal server.
  const idsValid = new Set(SOAL.map((s) => s.id))
  const opsiValid = new Map(SOAL.map((s) => [s.id, new Set(s.pilihan.map((p) => p.id))]))
  for (const [idSoal, idOpsi] of Object.entries(parsed.data.jawaban)) {
    if (!idsValid.has(idSoal) || !opsiValid.get(idSoal)?.has(idOpsi)) {
      return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })
    }
  }
  if (parsed.data.ditandai.some((idSoal) => !idsValid.has(idSoal))) {
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })
  }

  const { error } = await db.from('jawaban_mhs')
    .upsert({ npm: mhs.npm, list_jawaban: parsed.data.jawaban, ditandai: parsed.data.ditandai, updated_at: now }, { onConflict: 'npm' })
  if (error) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })

  return NextResponse.json({ status: 'ok', server_now: now })
}

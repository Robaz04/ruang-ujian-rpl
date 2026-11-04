import { NextResponse } from 'next/server'
import { requireMahasiswa } from '@/server/auth'
import { db } from '@/server/db'
import { SOAL } from '@/server/soal'
import { cekDeadline, waktuServer } from '@/server/ujian'
import { z } from 'zod'

const bodySchema = z.object({
  jawaban: z.record(z.string(), z.string()),
  ditandai: z.array(z.string()),
})

export async function POST(request: Request) {
  const mhs = await requireMahasiswa()
  if (!mhs) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })
  }
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })

  const validQuestionIds = new Set(SOAL.map((question) => question.id))
  const validOptions = new Map(SOAL.map((question) => [question.id, new Set(question.pilihan.map((option) => option.id))]))
  for (const [questionId, optionId] of Object.entries(parsed.data.jawaban)) {
    if (!validQuestionIds.has(questionId) || !validOptions.get(questionId)?.has(optionId)) {
      return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })
    }
  }
  if (parsed.data.ditandai.some((questionId) => !validQuestionIds.has(questionId))) {
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })
  }

  const { data: current, error: fetchError } = await db
    .from('mahasiswa')
    .select('npm, status_mhs, jumlah_pelanggaran')
    .eq('npm', mhs.npm)
    .maybeSingle()

  if (fetchError || !current) return NextResponse.json({ error: 'DATA_TIDAK_DITEMUKAN' }, { status: 404 })
  if (current.status_mhs !== 'MENGERJAKAN') {
    return NextResponse.json({ status: current.status_mhs }, { headers: { 'Cache-Control': 'no-store' } })
  }

  const now = await waktuServer()
  const config = await cekDeadline(new Date(now))
  if (config.status !== 'BERJALAN' || !config.waktu_berakhir || Date.parse(now) >= Date.parse(config.waktu_berakhir)) {
    return NextResponse.json({ error: 'WAKTU_HABIS' }, { status: 409 })
  }

  const { error: saveError } = await db.from('jawaban_mhs').upsert({
    npm: mhs.npm,
    list_jawaban: parsed.data.jawaban,
    ditandai: parsed.data.ditandai,
    updated_at: now,
  }, { onConflict: 'npm' })
  if (saveError) {
    console.error('[/api/ujian/kunci] Save answers error:', saveError)
    return NextResponse.json({ error: 'GAGAL_MENYIMPAN_JAWABAN' }, { status: 500 })
  }

  const { data: locked, error: lockError } = await db.from('mahasiswa')
    .update({ status_mhs: 'TERKUNCI', jumlah_pelanggaran: (current.jumlah_pelanggaran ?? 0) + 1 })
    .eq('npm', mhs.npm)
    .eq('status_mhs', 'MENGERJAKAN')
    .select('npm')
    .maybeSingle()

  if (lockError) {
    console.error('[/api/ujian/kunci] Lock error:', lockError)
    return NextResponse.json({ error: 'GAGAL_MENGUNCI' }, { status: 500 })
  }

  if (locked) {
    const { error: logError } = await db.from('log_pelanggaran').insert({ npm: mhs.npm, jenis: 'BLUR_TAB' })
    if (logError) console.error('[/api/ujian/kunci] Log error:', logError)
  }

  return NextResponse.json({ status: locked ? 'TERKUNCI' : current.status_mhs }, {
    headers: { 'Cache-Control': 'no-store' },
  })
}

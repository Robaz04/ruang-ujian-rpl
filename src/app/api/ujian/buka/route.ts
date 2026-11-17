import { NextResponse } from 'next/server'
import { requireMahasiswa } from '@/server/auth'
import { db } from '@/server/db'
import { verifikasi } from '@/server/kunci'
import { soalUntuk } from '@/server/acak'
import { z } from 'zod'

const bodySchema = z.object({ kode: z.string().regex(/^\d{6}$/) })
const BLOKIR_DETIK = 60
const MAX_GAGAL = 5

export async function POST(request: Request) {
  const mhs = await requireMahasiswa()
  if (!mhs) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })

  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 }) }
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })
  const { kode } = parsed.data

  const { data: current, error: fetchErr } = await db.from('mahasiswa')
    .select('npm, status_mhs, seed, gagal_kunci, blokir_kunci_sampai, jumlah_pelanggaran')
    .eq('npm', mhs.npm).maybeSingle()
  if (fetchErr || !current) return NextResponse.json({ error: 'DATA_TIDAK_DITEMUKAN' }, { status: 404 })
  if (current.status_mhs !== 'TERKUNCI') return NextResponse.json({ error: 'TIDAK_TERKUNCI' }, { status: 409 })

  // Cek apakah sedang diblokir
  if (current.blokir_kunci_sampai) {
    const blokirSampai = new Date(current.blokir_kunci_sampai).getTime()
    const now = Date.now()
    if (now < blokirSampai) {
      const sisaDetik = Math.ceil((blokirSampai - now) / 1000)
      return NextResponse.json({ error: 'BLOKIR', message: `Terlalu banyak percobaan salah. Coba lagi dalam ${sisaDetik} detik.`, sisaDetik }, { status: 429 })
    }
  }

  if (!verifikasi(mhs.npm, kode, Date.now(), current.jumlah_pelanggaran ?? 0)) {
    const gagalBaru = (current.gagal_kunci ?? 0) + 1
    const update: { gagal_kunci: number; blokir_kunci_sampai?: string } = { gagal_kunci: gagalBaru }
    await db.from('log_pelanggaran').insert({ npm: mhs.npm, jenis: 'KUNCI_SALAH' })

    if (gagalBaru >= MAX_GAGAL) {
      update.blokir_kunci_sampai = new Date(Date.now() + BLOKIR_DETIK * 1000).toISOString()
      update.gagal_kunci = 0
    }
    const { error: updateError } = await db.from('mahasiswa').update(update).eq('npm', mhs.npm).eq('status_mhs', 'TERKUNCI')
    if (updateError) return NextResponse.json({ error: 'GAGAL_MEMPERBARUI_STATUS' }, { status: 500 })

    if (gagalBaru >= MAX_GAGAL) return NextResponse.json({ error: 'BLOKIR', message: `Terlalu banyak percobaan salah. Coba lagi dalam ${BLOKIR_DETIK} detik.`, sisaDetik: BLOKIR_DETIK }, { status: 429 })
    return NextResponse.json({ error: 'KODE_SALAH', message: 'Kode salah. Silakan coba lagi.', percobaan: gagalBaru }, { status: 400 })
  }

  if (current.seed == null) return NextResponse.json({ error: 'SEED_TIDAK_DITEMUKAN' }, { status: 500 })
  const { data: answers, error: answerError } = await db.from('jawaban_mhs')
    .select('list_jawaban, ditandai').eq('npm', mhs.npm).maybeSingle()
  if (answerError) return NextResponse.json({ error: 'GAGAL_MEMUAT_JAWABAN' }, { status: 500 })

  const { data: unlocked, error: updateError } = await db.from('mahasiswa').update({
    status_mhs: 'MENGERJAKAN', gagal_kunci: 0, blokir_kunci_sampai: null,
  }).eq('npm', mhs.npm).eq('status_mhs', 'TERKUNCI').select('npm').maybeSingle()
  if (updateError) return NextResponse.json({ error: 'GAGAL_MEMBUKA_UJIAN' }, { status: 500 })
  if (!unlocked) return NextResponse.json({ error: 'STATUS_BERUBAH' }, { status: 409 })

  await db.from('log_pelanggaran').insert({ npm: mhs.npm, jenis: 'KUNCI_DIBUKA' })

  return NextResponse.json({
    status: 'MENGERJAKAN',
    soal: soalUntuk(current.seed),
    jawaban: answers?.list_jawaban ?? {},
    ditandai: answers?.ditandai ?? [],
  }, { headers: { 'Cache-Control': 'no-store, max-age=0' } })
}

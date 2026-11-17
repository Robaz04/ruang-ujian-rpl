import { NextResponse } from 'next/server'
import { requireMahasiswa } from '@/server/auth'
import { finalizeMahasiswa } from '@/server/finalize'
import { cekDeadline, waktuServer } from '@/server/ujian'
import { db } from '@/server/db'

// Toleransi submit setelah deadline (BR-06).
const GRACE_MS = 30_000

export const maxDuration = 30

export async function POST() {
  const mhs = await requireMahasiswa()
  if (!mhs) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })

  const now = await waktuServer()
  const config = await cekDeadline(new Date(now))

  const { data: mahasiswa, error: errorMhs } = await db.from('mahasiswa').select('*').eq('npm', mhs.npm).maybeSingle()
  if (errorMhs || !mahasiswa) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })

  // Idempoten: mahasiswa yang sudah selesai dianggap submit sukses (BR-09).
  if (mahasiswa.status_mhs === 'SELESAI') {
    return NextResponse.json({ status: 'SELESAI', selesai_at: mahasiswa.selesai_at ?? null, server_now: now })
  }
  if (mahasiswa.status_mhs === 'BELUM_MULAI') {
    return NextResponse.json({ error: 'BELUM_MENGERJAKAN' }, { status: 409 })
  }

  const deadline = config.waktu_berakhir
  const lewat = deadline ? Date.parse(now) > Date.parse(deadline) + GRACE_MS : true
  if (lewat) {
    // Sudah lewat toleransi: ujian dianggap berakhir, finalisasi lalu beri tahu.
    await finalizeMahasiswa(mhs.npm)
    const { data: terbaru, error: errorBaca } = await db.from('mahasiswa').select('status_mhs').eq('npm', mhs.npm).maybeSingle()
    if (errorBaca || !terbaru) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })
    if (terbaru.status_mhs !== 'SELESAI') return NextResponse.json({ error: 'TIDAK_DAPAT_SUBMIT' }, { status: 409 })
    return NextResponse.json({ status: 'SELESAI', server_now: now })
  }

  const berhasil = await finalizeMahasiswa(mhs.npm)
  if (!berhasil) return NextResponse.json({ error: 'TIDAK_DAPAT_SUBMIT' }, { status: 409 })

  const { data: terbaru, error: errorBaca } = await db.from('mahasiswa').select('status_mhs, selesai_at').eq('npm', mhs.npm).maybeSingle()
  if (errorBaca || !terbaru) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })

  return NextResponse.json({ status: 'SELESAI', selesai_at: terbaru.selesai_at ?? null, server_now: now })
}

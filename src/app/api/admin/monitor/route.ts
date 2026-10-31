import { NextResponse } from 'next/server'
import { requireAdmin } from '@/server/auth'
import { cekDeadline, waktuServer } from '@/server/ujian'
import { db } from '@/server/db'
const noStore = { headers: { 'Cache-Control': 'no-store' } }
export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401, ...noStore })
  const now = await waktuServer()
  const config = await cekDeadline(new Date(now))
  const [{ data: rows, error: studentError }, { data: violations, error: violationError }] = await Promise.all([
    db.from('mahasiswa').select('status_mhs'), db.from('log_pelanggaran').select('id'),
  ])
  if (studentError || violationError) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500, ...noStore })
  const counts = { BELUM_MULAI: 0, MENGERJAKAN: 0, TERKUNCI: 0, SELESAI: 0 }
  for (const row of rows ?? []) if (row.status_mhs in counts) counts[row.status_mhs as keyof typeof counts]++
  return NextResponse.json({ config, server_now: now, counts, jumlah_pelanggaran: violations?.length ?? 0 }, noStore)
}

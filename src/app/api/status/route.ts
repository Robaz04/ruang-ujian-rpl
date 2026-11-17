import { NextResponse } from 'next/server'
import { requireAdmin, requireMahasiswa } from '@/server/auth'
import { cekDeadline, waktuServer } from '@/server/ujian'

export const maxDuration = 30

export async function GET() {
  const [admin, mahasiswa] = await Promise.all([requireAdmin(), requireMahasiswa()])
  if (admin || !mahasiswa) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  const now = await waktuServer()
  const config = await cekDeadline(new Date(now))
  const currentMahasiswa = await requireMahasiswa()
  if (!currentMahasiswa) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  return NextResponse.json({
    config: { status: config.status, waktu_berakhir: config.waktu_berakhir, durasi_menit: config.durasi_menit },
    mhs: { npm: currentMahasiswa.npm, nama: currentMahasiswa.nama, status_mhs: currentMahasiswa.status_mhs },
    server_now: now,
  }, { headers: { 'Cache-Control': 'no-store' } })
}

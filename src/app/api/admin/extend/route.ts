import { NextResponse } from 'next/server'
import { requireAdmin } from '@/server/auth'
import { cekDeadline, waktuServer } from '@/server/ujian'
import { db } from '@/server/db'
import { adminExtendSchema } from '@/types/api'
export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 }) }
  const parsed = adminExtendSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })
  const now = await waktuServer()
  const config = await cekDeadline(new Date(now))
  if (config.status !== 'BERJALAN' || !config.waktu_berakhir) return NextResponse.json({ error: 'UJIAN_TIDAK_BERJALAN' }, { status: 409 })
  const end = new Date(Date.parse(config.waktu_berakhir) + parsed.data.menit * 60_000).toISOString()
  const { data, error } = await db.from('config_ujian').update({ waktu_berakhir: end, durasi_menit: config.durasi_menit + parsed.data.menit, updated_at: now }).eq('id', 1).eq('status', 'BERJALAN').eq('waktu_berakhir', config.waktu_berakhir).gt('waktu_berakhir', now).select('*').maybeSingle()
  if (error) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'UJIAN_TIDAK_BERJALAN' }, { status: 409 })
  return NextResponse.json({ config: data, server_now: now })
}

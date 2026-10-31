import { NextResponse } from 'next/server'
import { requireAdmin } from '@/server/auth'
import { waktuServer } from '@/server/ujian'
import { db } from '@/server/db'
import { adminStartSchema } from '@/types/api'
export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 }) }
  const parsed = adminStartSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })
  const now = await waktuServer()
  const end = new Date(Date.parse(now) + parsed.data.durasi_menit * 60_000).toISOString()
  const { data, error } = await db.from('config_ujian').update({ status: 'BERJALAN', durasi_menit: parsed.data.durasi_menit, waktu_mulai: now, waktu_berakhir: end, updated_at: now }).eq('id', 1).neq('status', 'BERJALAN').select('*').maybeSingle()
  if (error) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'UJIAN_SUDAH_BERJALAN' }, { status: 409 })
  return NextResponse.json({ config: data, server_now: now })
}

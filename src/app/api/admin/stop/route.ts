import { NextResponse } from 'next/server'
import { requireAdmin } from '@/server/auth'
import { db } from '@/server/db'
import { finalizeAll } from '@/server/finalize'
import { waktuServer } from '@/server/ujian'

export const maxDuration = 30

export async function POST() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  const now = await waktuServer()
  const { data, error } = await db.from('config_ujian').update({ status: 'SELESAI', updated_at: now }).eq('id', 1).eq('status', 'BERJALAN').select('*').maybeSingle()
  if (error) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'UJIAN_TIDAK_BERJALAN' }, { status: 409 })
  await finalizeAll()
  return NextResponse.json({ config: data, server_now: now })
}

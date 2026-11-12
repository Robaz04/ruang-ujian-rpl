import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { cookies } from 'next/headers'
import { COOKIE_ADMIN, verifySessionToken } from '@/server/auth'
import { db } from '@/server/db'

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
})

export async function POST(request: Request) {
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 }) }
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 })

  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_ADMIN)?.value
  const session = token ? await verifySessionToken(token, 'admin') : null
  if (!session) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })

  const { data: admin, error } = await db.from('admin')
    .select('username,password_hash,session_token')
    .eq('username', session.sub)
    .maybeSingle()
  if (error || !admin || admin.session_token !== session.sessionToken) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  }

  if (!await bcrypt.compare(parsed.data.currentPassword, admin.password_hash)) {
    return NextResponse.json({ error: 'INVALID_CURRENT_PASSWORD' }, { status: 400 })
  }

  const password_hash = await bcrypt.hash(parsed.data.newPassword, 10)
  const { error: updateError } = await db.from('admin').update({ password_hash, must_change_password: false })
    .eq('username', admin.username)
    .eq('session_token', session.sessionToken)
  if (updateError) return NextResponse.json({ error: 'INTERNAL_ERROR' }, { status: 500 })

  return NextResponse.json({ ok: true })
}


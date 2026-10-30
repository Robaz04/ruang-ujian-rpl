import { NextResponse } from 'next/server'
import { z } from 'zod'
import { loginAdmin } from '@/server/login'

const bodySchema = z.object({ username: z.string().min(1).max(50), password: z.string().min(1).max(200) })

export async function POST(request: Request) {
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 }) }
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 401 })
  const result = await loginAdmin(parsed.data.username, parsed.data.password)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status })
  return NextResponse.json({ ok: true })
}

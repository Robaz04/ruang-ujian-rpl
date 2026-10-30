import { NextResponse } from 'next/server'
import { loginMahasiswaSchema } from '@/types/login'
import { loginMahasiswa } from '@/server/login'

export async function POST(request: Request) {
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 }) }
  const parsed = loginMahasiswaSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 401 })
  const result = await loginMahasiswa(parsed.data.npm, parsed.data.password)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status })
  return NextResponse.json({ ok: true })
}

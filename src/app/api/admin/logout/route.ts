import { NextResponse } from 'next/server'
import { clearSessionCookie } from '@/server/auth'

export async function POST() {
  await clearSessionCookie('admin')
  return NextResponse.json({ ok: true })
}

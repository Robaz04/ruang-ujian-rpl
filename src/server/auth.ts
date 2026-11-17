import 'server-only'
import { SignJWT, jwtVerify, type JWTPayload } from 'jose'
import { cookies } from 'next/headers'
import { db } from '@/server/db'
import { env } from '@/server/env'

export const COOKIE_MHS = 'mhs_session'
export const COOKIE_ADMIN = 'admin_session'
const MHS_TTL_SECONDS = 6 * 60 * 60
const ADMIN_TTL_SECONDS = 12 * 60 * 60
const jwtKey = new TextEncoder().encode(env.JWT_SECRET)

type SessionPayload = JWTPayload & { sub: string; role: 'mahasiswa' | 'admin'; sessionToken: string }

export async function createSessionToken(identity: string, role: SessionPayload['role'], sessionToken: string) {
  const ttl = role === 'mahasiswa' ? MHS_TTL_SECONDS : ADMIN_TTL_SECONDS
  return new SignJWT({ role, sessionToken })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(identity)
    .setIssuedAt()
    .setExpirationTime(`${ttl}s`)
    .sign(jwtKey)
}

export async function verifySessionToken(token: string, role: SessionPayload['role']) {
  try {
    const { payload } = await jwtVerify(token, jwtKey, { algorithms: ['HS256'] })
    if (payload.role !== role || typeof payload.sub !== 'string' || typeof payload.sessionToken !== 'string') return null
    return payload as SessionPayload
  } catch {
    return null
  }
}

export async function setSessionCookie(role: SessionPayload['role'], token: string) {
  const jar = await cookies()
  jar.set(role === 'mahasiswa' ? COOKIE_MHS : COOKIE_ADMIN, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: role === 'mahasiswa' ? MHS_TTL_SECONDS : ADMIN_TTL_SECONDS,
  })
}

export async function clearSessionCookie(role: SessionPayload['role']) {
  const jar = await cookies()
  jar.set(role === 'mahasiswa' ? COOKIE_MHS : COOKIE_ADMIN, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

async function getCookiePayload(role: SessionPayload['role']) {
  const jar = await cookies()
  const value = jar.get(role === 'mahasiswa' ? COOKIE_MHS : COOKIE_ADMIN)?.value
  return value ? verifySessionToken(value, role) : null
}

export async function requireMahasiswa() {
  const payload = await getCookiePayload('mahasiswa')
  if (!payload) return null
  const { data, error } = await db.from('mahasiswa').select('npm,nama,status_mhs,session_token').eq('npm', payload.sub).maybeSingle()
  if (error || !data || data.session_token !== payload.sessionToken) return null
  return { npm: data.npm, nama: data.nama, status_mhs: data.status_mhs }
}

export async function requireAdmin() {
  const payload = await getCookiePayload('admin')
  if (!payload) return null
  const { data, error } = await db.from('admin').select('username,display_name,code_name,must_change_password,session_token').eq('username', payload.sub).maybeSingle()
  if (error || !data || data.session_token !== payload.sessionToken) return null
  return {
    username: data.username,
    display_name: data.display_name,
    code_name: data.code_name,
    must_change_password: data.must_change_password,
  }
}

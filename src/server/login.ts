import 'server-only'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { db } from '@/server/db'
import { createSessionToken, setSessionCookie } from '@/server/auth'
import { failureUpdate, nextFailureCount } from '@/lib/login-policy'

const DUMMY_PASSWORD_HASH = '$2b$10$wHhQX9M6rJw1oEXVdH4RcuEokxM3tvv7/fdVJhQ51J4k48bFBDi4e'

export type LoginResult = { ok: true; admin?: { display_name: string | null; code_name: string | null; must_change_password: boolean } } | { ok: false; status: number; error: string }

async function recordFailure(table: 'mahasiswa' | 'admin', identityColumn: 'npm' | 'username', identity: string, failures: number, blockedUntil: string | null) {
  const { error } = await db.from(table).update({ gagal_login: failures, blokir_login_sampai: blockedUntil }).eq(identityColumn, identity)
  return error
}

async function comparePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash)
}

export async function loginMahasiswa(npm: string, password: string): Promise<LoginResult> {
  const { data: student, error } = await db.from('mahasiswa').select('npm,password_hash,status_mhs,gagal_login,blokir_login_sampai').eq('npm', npm).maybeSingle()
  if (error) return { ok: false, status: 500, error: 'INTERNAL_ERROR' }

  const now = Date.now()
  if (student?.blokir_login_sampai && new Date(student.blokir_login_sampai).getTime() > now) {
    await comparePassword(password, DUMMY_PASSWORD_HASH)
    return { ok: false, status: 429, error: 'LOGIN_BLOCKED' }
  }

  const valid = await comparePassword(password, student?.password_hash ?? DUMMY_PASSWORD_HASH)
  if (!student || !valid) {
    if (student) {
      const failures = nextFailureCount(student.gagal_login, student.blokir_login_sampai, now)
      const update = failureUpdate(failures, now)
      if (await recordFailure('mahasiswa', 'npm', npm, update.gagal_login, update.blokir_login_sampai)) return { ok: false, status: 500, error: 'INTERNAL_ERROR' }
    }
    return { ok: false, status: 401, error: 'INVALID_CREDENTIALS' }
  }

  if (student.status_mhs === 'MENGERJAKAN') {
    const { error: violationError } = await db.rpc('lock_student_on_duplicate_login', { p_npm: npm })
    if (violationError) return { ok: false, status: 500, error: 'INTERNAL_ERROR' }
  }

  const sessionToken = randomUUID()
  const { error: updateError } = await db.from('mahasiswa').update({ session_token: sessionToken, gagal_login: 0, blokir_login_sampai: null }).eq('npm', npm)
  if (updateError) return { ok: false, status: 500, error: 'INTERNAL_ERROR' }

  const jwt = await createSessionToken(npm, 'mahasiswa', sessionToken)
  await setSessionCookie('mahasiswa', jwt)
  return { ok: true }
}

export async function loginAdmin(username: string, password: string): Promise<LoginResult> {
  const { data: admin, error } = await db.from('admin').select('username,display_name,code_name,must_change_password,password_hash,gagal_login,blokir_login_sampai').eq('username', username).maybeSingle()
  if (error) return { ok: false, status: 500, error: 'INTERNAL_ERROR' }

  const now = Date.now()
  if (admin?.blokir_login_sampai && new Date(admin.blokir_login_sampai).getTime() > now) {
    await comparePassword(password, DUMMY_PASSWORD_HASH)
    return { ok: false, status: 429, error: 'LOGIN_BLOCKED' }
  }

  const valid = await comparePassword(password, admin?.password_hash ?? DUMMY_PASSWORD_HASH)
  if (!admin || !valid) {
    if (admin) {
      const failures = nextFailureCount(admin.gagal_login, admin.blokir_login_sampai, now)
      const update = failureUpdate(failures, now)
      if (await recordFailure('admin', 'username', username, update.gagal_login, update.blokir_login_sampai)) return { ok: false, status: 500, error: 'INTERNAL_ERROR' }
    }
    return { ok: false, status: 401, error: 'INVALID_CREDENTIALS' }
  }

  const sessionToken = randomUUID()
  const { error: updateError } = await db.from('admin').update({ session_token: sessionToken, gagal_login: 0, blokir_login_sampai: null }).eq('username', username)
  if (updateError) return { ok: false, status: 500, error: 'INTERNAL_ERROR' }
  const jwt = await createSessionToken(username, 'admin', sessionToken)
  await setSessionCookie('admin', jwt)
  return { ok: true, admin: { display_name: admin.display_name, code_name: admin.code_name, must_change_password: admin.must_change_password } }
}

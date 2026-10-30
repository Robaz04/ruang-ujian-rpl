import { describe, expect, it } from 'vitest'
import { failureUpdate, nextFailureCount, LOCKOUT_MS } from '@/lib/login-policy'

describe('login rate-limit policy', () => {
  const now = Date.parse('2026-01-01T00:00:00.000Z')

  it('increments failures and locks after the fifth attempt for 60 seconds', () => {
    expect(nextFailureCount(3, null, now)).toBe(4)
    expect(failureUpdate(4, now)).toEqual({ gagal_login: 4, blokir_login_sampai: null })
    expect(failureUpdate(5, now)).toEqual({
      gagal_login: 0,
      blokir_login_sampai: new Date(now + LOCKOUT_MS).toISOString(),
    })
  })

  it('resets the counter after an expired lockout', () => {
    const expired = new Date(now - 1).toISOString()
    expect(nextFailureCount(0, expired, now)).toBe(1)
  })
})

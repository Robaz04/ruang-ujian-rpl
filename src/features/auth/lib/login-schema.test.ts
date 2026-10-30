import { describe, expect, it } from 'vitest'
import { loginMahasiswaSchema } from '@/types/login'

describe('student login input', () => {
  it('accepts a valid NPM and password', () => {
    expect(loginMahasiswaSchema.safeParse({ npm: '12345678', password: '12345678' }).success).toBe(true)
  })

  it('rejects blank or oversized fields', () => {
    expect(loginMahasiswaSchema.safeParse({ npm: ' ', password: 'pass' }).success).toBe(false)
    expect(loginMahasiswaSchema.safeParse({ npm: '123', password: '' }).success).toBe(false)
    expect(loginMahasiswaSchema.safeParse({ npm: '123', password: 'x'.repeat(201) }).success).toBe(false)
  })
})

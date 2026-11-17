import { describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { KUNCI, SOAL } from '@/server/soal'

describe('soal dummy', () => {
  it('setiap kunci menunjuk ke opsi yang valid', () => {
    expect(Object.keys(KUNCI).sort()).toEqual(SOAL.map((soal) => soal.id).sort())
    for (const soal of SOAL) expect(soal.pilihan.some((pilihan) => pilihan.id === KUNCI[soal.id])).toBe(true)
  })
})

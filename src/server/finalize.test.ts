import { describe, expect, it, vi } from 'vitest'
import { hitungSkor } from '@/server/finalize'

vi.mock('server-only', () => ({}))
vi.mock('@/server/db', () => ({ db: {} }))

const soal = [
  { id: 'q1', pilihan: [{ id: 'A' }, { id: 'B' }] },
  { id: 'q2', pilihan: [{ id: 'A' }, { id: 'B' }] },
  { id: 'q3', pilihan: [{ id: 'A' }, { id: 'B' }] },
]
const kunci = { q1: 'A', q2: 'B', q3: 'A' }

describe('hitungSkor', () => {
  it('all correct scores 100', () => expect(hitungSkor({ q1: 'A', q2: 'B', q3: 'A' }, soal, kunci)).toEqual({ benar: 3, total: 3, skor: 100 }))
  it('all incorrect scores 0', () => expect(hitungSkor({ q1: 'B', q2: 'A', q3: 'B' }, soal, kunci)).toEqual({ benar: 0, total: 3, skor: 0 }))
  it('rounds partial scores without penalty', () => expect(hitungSkor({ q1: 'A', q2: 'A', q3: 'A' }, soal, kunci)).toEqual({ benar: 2, total: 3, skor: 67 }))
  it('ignores unknown question IDs and invalid option IDs', () => expect(hitungSkor({ q1: 'INVALID', unknown: 'A' }, soal, kunci)).toEqual({ benar: 0, total: 3, skor: 0 }))
  it('returns zero for an empty question list', () => expect(hitungSkor({}, [], {})).toEqual({ benar: 0, total: 0, skor: 0 }))
})

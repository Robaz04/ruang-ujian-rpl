import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { fisherYates, mulberry32, soalUntuk } from '@/server/acak'
import { SOAL } from '@/server/soal'

describe('mulberry32', () => {
  it('menghasilkan deret sama untuk seed sama', () => {
    const a = mulberry32(42)
    const b = mulberry32(42)
    const deretA = Array.from({ length: 20 }, () => a())
    const deretB = Array.from({ length: 20 }, () => b())
    expect(deretA).toEqual(deretB)
  })
  it('menghasilkan deret berbeda untuk seed berbeda', () => {
    const a = Array.from({ length: 20 }, mulberry32(1))
    const b = Array.from({ length: 20 }, mulberry32(2))
    expect(a).not.toEqual(b)
  })
  it('selalu menghasilkan angka dalam [0, 1)', () => {
    const rnd = mulberry32(12345)
    for (let i = 0; i < 1000; i++) {
      const x = rnd()
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })
})

describe('fisherYates', () => {
  it('tidak mengubah array sumber', () => {
    const sumber = [1, 2, 3, 4, 5]
    fisherYates(sumber, mulberry32(7))
    expect(sumber).toEqual([1, 2, 3, 4, 5])
  })
  it('menghasilkan permutasi berisi semua elemen', () => {
    const hasil = fisherYates(['a', 'b', 'c', 'd', 'e'], mulberry32(9))
    expect(hasil).toHaveLength(5)
    expect([...hasil].sort()).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
})

describe('soalUntuk', () => {
  it('deterministik untuk seed yang sama', () => {
    expect(soalUntuk(2026)).toEqual(soalUntuk(2026))
  })
  it('menghasilkan urutan berbeda untuk seed berbeda', () => {
    const a = soalUntuk(1).map((s) => s.id)
    const b = soalUntuk(2).map((s) => s.id)
    expect(a).not.toEqual(b)
  })
  it('memuat semua soal dengan semua opsi, tanpa kunci jawaban', () => {
    const hasil = soalUntuk(99)
    expect(hasil).toHaveLength(SOAL.length)
    const semua = hasil.map((s) => JSON.stringify(s)).join('')
    expect(semua).not.toMatch(/kunci/i)
    for (const soal of hasil) {
      expect(soal.pilihan).toHaveLength(4)
      expect(soal.pilihan.map((p) => p.id).sort()).toEqual(['A', 'B', 'C', 'D'])
      expect(soal).not.toHaveProperty('kunci')
    }
  })
})

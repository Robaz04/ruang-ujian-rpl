import 'server-only'
import { randomInt } from 'node:crypto'
import { SOAL } from '@/server/soal'

export type SoalAcak = {
  id: string
  pertanyaan: string
  pilihan: { id: string; teks: string }[]
}

/**
 * PRNG 32-bit deterministik (mulberry32). Seed sama selalu menghasilkan
 * deret angka sama, sehingga urutan soal per mahasiswa konsisten
 * saat resume/refresh.
 */
export function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Fisher–Yates deterministik; tidak mengubah array sumber. */
export function fisherYates<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Soal teracak untuk satu mahasiswa: urutan soal dan urutan opsi
 * diacak dengan satu aliran RNG (PRD §10). Kunci jawaban tidak
 * pernah disertakan. Tidak mengubah `SOAL` sumber.
 */
export function soalUntuk(seed: number, sumber = SOAL): SoalAcak[] {
  const rnd = mulberry32(seed)
  return fisherYates(sumber, rnd).map((soal) => ({
    id: soal.id,
    pertanyaan: soal.pertanyaan,
    pilihan: fisherYates(soal.pilihan, rnd),
  }))
}

/** Seed baru untuk mahasiswa (int32 positif). */
export function buatSeed(): number {
  return randomInt(1, 0x7fffffff)
}

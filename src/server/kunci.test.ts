import { describe, it, expect, beforeAll, vi } from 'vitest'
import { kodeSaatIni, verifikasi } from './kunci'

// Mock server-only
vi.mock('server-only', () => ({}))

// Mock env untuk testing
beforeAll(() => {
  process.env.BYPASS_SECRET = 'test-secret-key-12345'
})

describe('kunci.ts', () => {
  const NPM_A = '140810230001'
  const NPM_B = '140810230002'
  const WINDOW_MS = 60_000 // 1 menit dalam ms

  it('menghasilkan kode deterministik untuk NPM dan waktu yang sama', () => {
    const now = Date.now()
    const kode1 = kodeSaatIni(NPM_A, now)
    const kode2 = kodeSaatIni(NPM_A, now)
    expect(kode1).toBe(kode2)
    expect(kode1).toHaveLength(6)
    expect(kode1).toMatch(/^\d{6}$/)
  })

  it('menghasilkan kode berbeda untuk NPM berbeda', () => {
    const now = Date.now()
    const kodeA = kodeSaatIni(NPM_A, now)
    const kodeB = kodeSaatIni(NPM_B, now)
    expect(kodeA).not.toBe(kodeB)
  })

  it('menghasilkan kode berbeda untuk window waktu berbeda', () => {
    const now = Date.now()
    const kodeNow = kodeSaatIni(NPM_A, now)
    const kodeLater = kodeSaatIni(NPM_A, now + WINDOW_MS)
    expect(kodeNow).not.toBe(kodeLater)
  })

  it('verifikasi menerima kode di window sekarang', () => {
    const now = Date.now()
    const kode = kodeSaatIni(NPM_A, now)
    expect(verifikasi(NPM_A, kode, now)).toBe(true)
  })

  it('verifikasi menerima kode di window sebelumnya (grace period)', () => {
    const now = Date.now()
    const kodeSebelumnya = kodeSaatIni(NPM_A, now - WINDOW_MS)
    // Verifikasi di window berikutnya harus terima kode window sebelumnya
    expect(verifikasi(NPM_A, kodeSebelumnya, now)).toBe(true)
  })

  it('verifikasi menolak kode dari 2 window sebelumnya', () => {
    const now = Date.now()
    const kodeLama = kodeSaatIni(NPM_A, now - WINDOW_MS * 2)
    expect(verifikasi(NPM_A, kodeLama, now)).toBe(false)
  })

  it('menghasilkan kode berbeda untuk counter / pelanggaran berbeda', () => {
    const now = Date.now()
    const kodePelanggaran1 = kodeSaatIni(NPM_A, now, 1)
    const kodePelanggaran2 = kodeSaatIni(NPM_A, now, 2)
    expect(kodePelanggaran1).not.toBe(kodePelanggaran2)
  })

  it('verifikasi menerima kode untuk counter yang sesuai', () => {
    const now = Date.now()
    const kode = kodeSaatIni(NPM_A, now, 1)
    expect(verifikasi(NPM_A, kode, now, 1)).toBe(true)
  })

  it('kunci yang sudah dipakai hangus dan tidak bisa dipakai untuk kedua kalinya saat terkunci lagi', () => {
    const now = Date.now()
    // Kunci digenerate saat pelanggaran pertama (counter 1)
    const kodeKunciPelanggaran1 = kodeSaatIni(NPM_A, now, 1)

    // Mahasiswa berhasil membuka ujian pada pelanggaran 1
    expect(verifikasi(NPM_A, kodeKunciPelanggaran1, now, 1)).toBe(true)

    // Mahasiswa melakukan pelanggaran kedua (counter 2)
    // Mahasiswa mencoba memasukkan kembali kode kunci pelanggaran 1
    const hasilPakaiLagi = verifikasi(NPM_A, kodeKunciPelanggaran1, now, 2)
    expect(hasilPakaiLagi).toBe(false) // DITOLAK!
  })

  it('verifikasi menolak kode dengan format salah', () => {
    const now = Date.now()
    expect(verifikasi(NPM_A, '12345', now)).toBe(false) // Terlalu pendek
    expect(verifikasi(NPM_A, '1234567', now)).toBe(false) // Terlalu panjang
    expect(verifikasi(NPM_A, 'abcdef', now)).toBe(false) // Non-digit
    expect(verifikasi(NPM_A, '12345a', now)).toBe(false) // Campuran
  })

  it('verifikasi tidak crash dengan input null/undefined', () => {
    const now = Date.now()
    // @ts-expect-error testing invalid input
    expect(verifikasi(NPM_A, null, now)).toBe(false)
    // @ts-expect-error testing invalid input
    expect(verifikasi(NPM_A, undefined, now)).toBe(false)
  })
})

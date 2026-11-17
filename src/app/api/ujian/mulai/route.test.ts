import { beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/ujian/mulai/route'
const mocks = vi.hoisted(() => ({
  db: { from: vi.fn() },
  requireMahasiswa: vi.fn(),
  waktuServer: vi.fn(),
  cekDeadline: vi.fn(),
  soalUntuk: vi.fn(),
  buatSeed: vi.fn(),
}))
vi.mock('@/server/db', () => ({ db: mocks.db }))
vi.mock('@/server/auth', () => ({ requireMahasiswa: mocks.requireMahasiswa }))
vi.mock('@/server/ujian', () => ({ waktuServer: mocks.waktuServer, cekDeadline: mocks.cekDeadline }))
vi.mock('@/server/acak', () => ({ soalUntuk: mocks.soalUntuk, buatSeed: mocks.buatSeed }))

const NOW = '2026-10-31T10:00:00.000Z'
const DEADLINE = '2026-10-31T11:00:00.000Z'

type Row = Record<string, unknown>
function chain(result: { data: Row | Row[] | null; error: unknown }) {
  const q: Record<string, ReturnType<typeof vi.fn>> = {}
  for (const name of ['select', 'eq', 'is', 'update', 'upsert']) q[name] = vi.fn(() => q)
  q.maybeSingle = vi.fn(async () => ({ data: Array.isArray(result.data) ? result.data[0] : result.data, error: result.error }))
  return q
}
function mahasiswaRow(over: Row = {}): Row {
  return { npm: '1', status_mhs: 'BELUM_MULAI', seed: null, ...over }
}

describe('POST /api/ujian/mulai', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.requireMahasiswa.mockResolvedValue({ npm: '1', nama: 'A', status_mhs: 'BELUM_MULAI' })
    mocks.waktuServer.mockResolvedValue(NOW)
    mocks.cekDeadline.mockResolvedValue({ status: 'BERJALAN', waktu_berakhir: DEADLINE })
    mocks.buatSeed.mockReturnValue(4242)
    mocks.soalUntuk.mockReturnValue([{ id: 'Q1', pertanyaan: 'p', pilihan: [{ id: 'A', teks: 'x' }] }])
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: mahasiswaRow(), error: null })
      return chain({ data: null, error: null })
    })
  })
  it('menolak tanpa sesi mahasiswa', async () => {
    mocks.requireMahasiswa.mockResolvedValue(null)
    expect((await POST()).status).toBe(401)
  })
  it('mulai pertama: klaim seed, buat baris jawaban, kirim soal tanpa kunci', async () => {
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: [mahasiswaRow({ seed: 4242, status_mhs: 'MENGERJAKAN' }), mahasiswaRow()], error: null })
      return chain({ data: null, error: null })
    })
    const res = await POST()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('MENGERJAKAN')
    expect(body.soal).toEqual([{ id: 'Q1', pertanyaan: 'p', pilihan: [{ id: 'A', teks: 'x' }] }])
    expect(JSON.stringify(body)).not.toContain('kunci')
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })
  it('resume: pakai seed tersimpan dan kirim jawaban tersimpan', async () => {
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: mahasiswaRow({ seed: 99, status_mhs: 'MENGERJAKAN' }), error: null })
      return chain({ data: { list_jawaban: { Q1: 'B' }, ditandai: ['Q1'] }, error: null })
    })
    const body = await (await POST()).json()
    expect(body.status).toBe('MENGERJAKAN')
    expect(body.jawaban).toEqual({ Q1: 'B' })
    expect(body.ditandai).toEqual(['Q1'])
    expect(mocks.soalUntuk).toHaveBeenCalledWith(99)
  })
  it('TERKUNCI: respons tanpa soal', async () => {
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: mahasiswaRow({ seed: 9, status_mhs: 'TERKUNCI' }), error: null })
      return chain({ data: null, error: null })
    })
    const body = await (await POST()).json()
    expect(body.status).toBe('TERKUNCI')
    expect(body).not.toHaveProperty('soal')
    expect(mocks.soalUntuk).not.toHaveBeenCalled()
  })
  it('menolak saat ujian belum berjalan', async () => {
    mocks.cekDeadline.mockResolvedValue({ status: 'BELUM_MULAI', waktu_berakhir: null })
    expect((await POST()).status).toBe(409)
  })
  it('menolak saat deadline lewat', async () => {
    mocks.cekDeadline.mockResolvedValue({ status: 'SELESAI', waktu_berakhir: NOW })
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: mahasiswaRow(), error: null })
      return chain({ data: null, error: null })
    })
    expect((await POST()).status).toBe(409)
  })
  it('menolak mahasiswa yang sudah selesai', async () => {
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: mahasiswaRow({ status_mhs: 'SELESAI' }), error: null })
      return chain({ data: null, error: null })
    })
    expect((await POST()).status).toBe(409)
  })
})

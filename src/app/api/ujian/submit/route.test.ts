import { beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/ujian/submit/route'
const mocks = vi.hoisted(() => ({
  db: { from: vi.fn() },
  requireMahasiswa: vi.fn(),
  waktuServer: vi.fn(),
  cekDeadline: vi.fn(),
  finalizeMahasiswa: vi.fn(),
}))
vi.mock('@/server/db', () => ({ db: mocks.db }))
vi.mock('@/server/auth', () => ({ requireMahasiswa: mocks.requireMahasiswa }))
vi.mock('@/server/ujian', () => ({ waktuServer: mocks.waktuServer, cekDeadline: mocks.cekDeadline }))
vi.mock('@/server/finalize', () => ({ finalizeMahasiswa: mocks.finalizeMahasiswa }))

const NOW = '2026-10-31T10:00:00.000Z'
const DEADLINE = '2026-10-31T11:00:00.000Z'
function chain(result: { data: unknown; error: unknown }) {
  const q: Record<string, ReturnType<typeof vi.fn>> = {}
  for (const name of ['select', 'eq']) q[name] = vi.fn(() => q)
  q.maybeSingle = vi.fn(async () => result)
  return q
}
function mahasiswaRow(over: Record<string, unknown> = {}) {
  return { npm: '1', status_mhs: 'MENGERJAKAN', selesai_at: null, ...over }
}

describe('POST /api/ujian/submit', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.requireMahasiswa.mockResolvedValue({ npm: '1', nama: 'A', status_mhs: 'MENGERJAKAN' })
    mocks.waktuServer.mockResolvedValue(NOW)
    mocks.cekDeadline.mockResolvedValue({ status: 'BERJALAN', waktu_berakhir: DEADLINE })
    mocks.finalizeMahasiswa.mockResolvedValue(true)
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: mahasiswaRow(), error: null })
      return chain({ data: null, error: null })
    })
  })
  it('menolak tanpa sesi mahasiswa', async () => {
    mocks.requireMahasiswa.mockResolvedValue(null)
    expect((await POST()).status).toBe(401)
  })
  it('finalisasi dan kembalikan SELESAI', async () => {
    const res = await POST()
    expect(res.status).toBe(200)
    expect((await res.json()).status).toBe('SELESAI')
    expect(mocks.finalizeMahasiswa).toHaveBeenCalledWith('1')
  })
  it('idempoten untuk mahasiswa yang sudah selesai', async () => {
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: mahasiswaRow({ status_mhs: 'SELESAI', selesai_at: NOW }), error: null })
      return chain({ data: null, error: null })
    })
    const body = await (await POST()).json()
    expect(body.status).toBe('SELESAI')
    expect(mocks.finalizeMahasiswa).not.toHaveBeenCalled()
  })
  it('menolak mahasiswa yang belum mulai', async () => {
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: mahasiswaRow({ status_mhs: 'BELUM_MULAI' }), error: null })
      return chain({ data: null, error: null })
    })
    expect((await POST()).status).toBe(409)
  })
  it('menerima submit dalam toleransi 30 detik setelah deadline', async () => {
    const nowLewatSedikit = '2026-10-31T11:00:20.000Z'
    mocks.waktuServer.mockResolvedValue(nowLewatSedikit)
    mocks.cekDeadline.mockResolvedValue({ status: 'SELESAI', waktu_berakhir: DEADLINE })
    mocks.finalizeMahasiswa.mockResolvedValue(true)
    const res = await POST()
    expect(res.status).toBe(200)
    expect(mocks.finalizeMahasiswa).toHaveBeenCalledWith('1')
  })
  it('menolak submit setelah toleransi lewat', async () => {
    const jauhLewat = '2026-10-31T11:05:00.000Z'
    mocks.waktuServer.mockResolvedValue(jauhLewat)
    mocks.cekDeadline.mockResolvedValue({ status: 'SELESAI', waktu_berakhir: DEADLINE })
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: mahasiswaRow({ status_mhs: 'MENGERJAKAN' }), error: null })
      return chain({ data: null, error: null })
    })
    mocks.finalizeMahasiswa.mockResolvedValue(false)
    const res = await POST()
    expect(res.status).toBe(409)
  })
})

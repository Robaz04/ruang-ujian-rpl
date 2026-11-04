import { beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from './route'

const mocks = vi.hoisted(() => ({
  db: { from: vi.fn() },
  requireMahasiswa: vi.fn(),
  waktuServer: vi.fn(),
  cekDeadline: vi.fn(),
}))
vi.mock('@/server/auth', () => ({ requireMahasiswa: mocks.requireMahasiswa }))
vi.mock('@/server/db', () => ({ db: mocks.db }))
vi.mock('@/server/soal', () => ({ SOAL: [{ id: 'Q1', pilihan: [{ id: 'A1' }] }] }))
vi.mock('@/server/ujian', () => ({ waktuServer: mocks.waktuServer, cekDeadline: mocks.cekDeadline }))

function chain(data: Record<string, unknown> | null = null) {
  const query: Record<string, ReturnType<typeof vi.fn>> = {}
  for (const method of ['select', 'eq', 'update', 'upsert', 'insert']) query[method] = vi.fn(() => query)
  query.maybeSingle = vi.fn(async () => ({ data, error: null }))
  query.single = query.maybeSingle
  return query
}

describe('POST /api/ujian/kunci', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.requireMahasiswa.mockResolvedValue({ npm: '001', nama: 'A' })
    mocks.waktuServer.mockResolvedValue('2026-10-31T10:00:00.000Z')
    mocks.cekDeadline.mockResolvedValue({ status: 'BERJALAN', waktu_berakhir: '2026-10-31T11:00:00.000Z' })
    mocks.db.from.mockImplementation((table: string) => table === 'mahasiswa'
      ? chain({ npm: '001', status_mhs: 'MENGERJAKAN', jumlah_pelanggaran: 0 })
      : chain(null))
  })

  it('writes snapshot to jawaban_mhs and only valid lock fields to mahasiswa', async () => {
    const request = new Request('http://localhost/api/ujian/kunci', {
      method: 'POST', body: JSON.stringify({ jawaban: { Q1: 'A1' }, ditandai: [] }),
    })
    const response = await POST(request)
    expect(response.status).toBe(200)
    expect(mocks.db.from).toHaveBeenCalledWith('jawaban_mhs')
    expect(mocks.db.from).toHaveBeenCalledWith('mahasiswa')
  })

  it('rejects answers not in server question bank', async () => {
    const request = new Request('http://localhost/api/ujian/kunci', {
      method: 'POST', body: JSON.stringify({ jawaban: { Q1: 'invalid' }, ditandai: [] }),
    })
    expect((await POST(request)).status).toBe(400)
  })
})

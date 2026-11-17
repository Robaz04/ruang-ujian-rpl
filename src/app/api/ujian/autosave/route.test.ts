import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

import { PUT } from '@/app/api/ujian/autosave/route'
const mocks = vi.hoisted(() => ({
  db: { from: vi.fn() },
  requireMahasiswa: vi.fn(),
  waktuServer: vi.fn(),
  cekDeadline: vi.fn(),
}))
vi.mock('@/server/db', () => ({ db: mocks.db }))
vi.mock('@/server/auth', () => ({ requireMahasiswa: mocks.requireMahasiswa }))
vi.mock('@/server/ujian', () => ({ waktuServer: mocks.waktuServer, cekDeadline: mocks.cekDeadline }))

const NOW = '2026-10-31T10:00:00.000Z'
const DEADLINE = '2026-10-31T11:00:00.000Z'
function chain(result: { data: unknown; error: unknown }) {
  const q: Record<string, ReturnType<typeof vi.fn>> = {}
  for (const name of ['select', 'eq', 'upsert']) q[name] = vi.fn(() => q)
  q.maybeSingle = vi.fn(async () => result)
  return q
}
const request = (body: unknown, headers: Record<string, string> = {}) => new Request('http://localhost/api/ujian/autosave', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
})

describe('PUT /api/ujian/autosave', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.requireMahasiswa.mockResolvedValue({ npm: '1', nama: 'A', status_mhs: 'MENGERJAKAN' })
    mocks.waktuServer.mockResolvedValue(NOW)
    mocks.cekDeadline.mockResolvedValue({ status: 'BERJALAN', waktu_berakhir: DEADLINE })
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: { status_mhs: 'MENGERJAKAN' }, error: null })
      return chain({ data: null, error: null })
    })
  })
  it('menolak tanpa sesi mahasiswa', async () => {
    mocks.requireMahasiswa.mockResolvedValue(null)
    expect((await PUT(request({ jawaban: {}, ditandai: [] }))).status).toBe(401)
  })
  it('menyimpan jawaban valid', async () => {
    const res = await PUT(request({ jawaban: { Q001: 'A', Q002: 'B' }, ditandai: ['Q003'] }))
    expect(res.status).toBe(200)
  })
  it('menolak id soal tidak dikenal', async () => {
    expect((await PUT(request({ jawaban: { Q999: 'A' }, ditandai: [] }))).status).toBe(400)
  })
  it('menolak id opsi tidak dikenal', async () => {
    expect((await PUT(request({ jawaban: { Q001: 'Z' }, ditandai: [] }))).status).toBe(400)
  })
  it('menolak flag id soal tidak dikenal', async () => {
    expect((await PUT(request({ jawaban: {}, ditandai: ['Q999'] }))).status).toBe(400)
  })
  it('menolak payload terlalu besar', async () => {
    expect((await PUT(request({ jawaban: {}, ditandai: [] }, { 'Content-Length': '99999999' }))).status).toBe(413)
  })
  it('menolak saat ujian berakhir', async () => {
    mocks.cekDeadline.mockResolvedValue({ status: 'SELESAI', waktu_berakhir: NOW })
    expect((await PUT(request({ jawaban: {}, ditandai: [] }))).status).toBe(409)
  })
  it('menolak mahasiswa tidak berstatus MENGERJAKAN', async () => {
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: { status_mhs: 'TERKUNCI' }, error: null })
      return chain({ data: null, error: null })
    })
    expect((await PUT(request({ jawaban: {}, ditandai: [] }))).status).toBe(409)
  })
})

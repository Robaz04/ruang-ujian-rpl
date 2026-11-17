import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/status/route'
const mocks = vi.hoisted(() => ({ requireAdmin: vi.fn(), requireMahasiswa: vi.fn(), cekDeadline: vi.fn(), waktuServer: vi.fn() }))
vi.mock('@/server/auth', () => ({ requireAdmin: mocks.requireAdmin, requireMahasiswa: mocks.requireMahasiswa }))
vi.mock('@/server/ujian', () => ({ cekDeadline: mocks.cekDeadline, waktuServer: mocks.waktuServer }))
describe('GET /api/status', () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.requireAdmin.mockResolvedValue(null); mocks.requireMahasiswa.mockResolvedValue({ npm: '123', nama: 'Alya', status_mhs: 'BELUM_MULAI' }); mocks.cekDeadline.mockResolvedValue({ status: 'BERJALAN', waktu_berakhir: '2026-10-31T11:00:00.000Z', durasi_menit: 90 }); mocks.waktuServer.mockResolvedValue('2026-10-31T10:00:00.000Z') })
  it('requires a student session', async () => { mocks.requireMahasiswa.mockResolvedValue(null); expect((await GET()).status).toBe(401) })
  it('returns student status and no-store response', async () => {
    const response = await GET(); const body = await response.json()
    expect(response.status).toBe(200); expect(body.mhs).toEqual({ npm: '123', nama: 'Alya', status_mhs: 'BELUM_MULAI' }); expect(response.headers.get('Cache-Control')).toBe('no-store')
  })
  it('does not expose status to an admin session', async () => { mocks.requireAdmin.mockResolvedValue({ username: 'admin' }); expect((await GET()).status).toBe(401) })
})

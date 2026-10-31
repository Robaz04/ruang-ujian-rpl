import { beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as start } from '@/app/api/admin/start/route'
import { POST as extend } from '@/app/api/admin/extend/route'
import { POST as stop } from '@/app/api/admin/stop/route'
const mocks = vi.hoisted(() => ({ db: { from: vi.fn(), rpc: vi.fn() }, requireAdmin: vi.fn(), waktuServer: vi.fn(), cekDeadline: vi.fn(), finalizeAll: vi.fn() }))
vi.mock('@/server/db', () => ({ db: mocks.db }))
vi.mock('@/server/auth', () => ({ requireAdmin: mocks.requireAdmin }))
vi.mock('@/server/ujian', () => ({ waktuServer: mocks.waktuServer, cekDeadline: mocks.cekDeadline }))
vi.mock('@/server/finalize', () => ({ finalizeAll: mocks.finalizeAll }))
function chain(result: { data: unknown; error: unknown }) {
  const q: Record<string, ReturnType<typeof vi.fn>> = {}
  for (const name of ['update', 'eq', 'neq', 'gt', 'select']) q[name] = vi.fn(() => q)
  q.maybeSingle = vi.fn(async () => result)
  return q
}
const request = (body?: unknown) => new Request('http://localhost/api/admin', { method: 'POST', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) })
describe('admin exam lifecycle routes', () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.requireAdmin.mockResolvedValue({ username: 'admin' }); mocks.waktuServer.mockResolvedValue('2026-10-31T10:00:00.000Z') })
  it('requires admin before start', async () => {
    mocks.requireAdmin.mockResolvedValue(null)
    const response = await start(request({ durasi_menit: 60 }))
    expect(response.status).toBe(401)
  })
  it('rejects invalid start duration', async () => {
    const response = await start(request({ durasi_menit: 0 }))
    expect(response.status).toBe(400)
    expect(mocks.db.from).not.toHaveBeenCalled()
  })
  it('starts using server time and conditional non-running status', async () => {
    const row = { status: 'BERJALAN' }; const q = chain({ data: row, error: null }); mocks.db.from.mockReturnValue(q)
    const response = await start(request({ durasi_menit: 60 }))
    expect(response.status).toBe(200); expect(q.neq).toHaveBeenCalledWith('status', 'BERJALAN')
  })
  it('rejects an already-running exam', async () => {
    const q = chain({ data: null, error: null }); mocks.db.from.mockReturnValue(q)
    expect((await start(request({ durasi_menit: 60 }))).status).toBe(409)
  })
  it('extends only an active exam', async () => {
    mocks.cekDeadline.mockResolvedValue({ status: 'BERJALAN', durasi_menit: 60, waktu_berakhir: '2026-10-31T11:00:00.000Z' })
    const q = chain({ data: { status: 'BERJALAN' }, error: null }); mocks.db.from.mockReturnValue(q)
    expect((await extend(request({ menit: 5 }))).status).toBe(200); expect(q.gt).toHaveBeenCalled()
  })
  it('does not extend a stopped exam', async () => {
    mocks.cekDeadline.mockResolvedValue({ status: 'SELESAI', durasi_menit: 60, waktu_berakhir: null })
    expect((await extend(request({ menit: 5 }))).status).toBe(409); expect(mocks.db.from).not.toHaveBeenCalled()
  })
  it('stops and finalizes an active exam', async () => {
    const q = chain({ data: { status: 'SELESAI' }, error: null }); mocks.db.from.mockReturnValue(q); mocks.finalizeAll.mockResolvedValue(2)
    expect((await stop()).status).toBe(200); expect(mocks.finalizeAll).toHaveBeenCalledOnce()
  })
})

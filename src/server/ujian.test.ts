import { describe, expect, it, vi, beforeEach } from 'vitest'
import { cekDeadline, getConfig, waktuServer } from '@/server/ujian'

const mocks = vi.hoisted(() => ({ db: { from: vi.fn(), rpc: vi.fn() }, finalizeAll: vi.fn() }))
vi.mock('server-only', () => ({}))
vi.mock('@/server/db', () => ({ db: mocks.db }))
vi.mock('@/server/finalize', () => ({ finalizeAll: mocks.finalizeAll }))

const now = '2026-10-31T04:00:00.000Z'
const running = { id: 1, status: 'BERJALAN', durasi_menit: 60, waktu_mulai: now, waktu_berakhir: '2026-10-31T03:59:00.000Z', updated_at: now }
function query(data: unknown, error: unknown = null) {
  const chain: Record<string, ReturnType<typeof vi.fn>> = {}
  for (const method of ['select', 'eq', 'lte', 'update']) chain[method] = vi.fn(() => chain)
  chain.single = vi.fn(async () => ({ data, error }))
  chain.maybeSingle = vi.fn(async () => ({ data, error }))
  return chain
}

describe('ujian config and deadline', () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.finalizeAll.mockResolvedValue(1) })
  it('reads config row id 1', async () => {
    const q = query({ ...running, status: 'BELUM_MULAI' })
    mocks.db.from.mockReturnValue(q)
    await expect(getConfig()).resolves.toMatchObject({ status: 'BELUM_MULAI' })
    expect(q.eq).toHaveBeenCalledWith('id', 1)
  })
  it('returns DB server time from server_now RPC', async () => {
    mocks.db.rpc.mockResolvedValue({ data: now, error: null })
    await expect(waktuServer()).resolves.toBe(now)
  })
  it('closes overdue running exam conditionally and finalizes active students', async () => {
    const initial = query(running)
    const updated = { ...running, status: 'SELESAI' }
    const update = query(updated)
    let reads = 0
    mocks.db.from.mockImplementation(() => reads++ === 0 ? initial : update)
    await expect(cekDeadline(new Date(now))).resolves.toMatchObject({ status: 'SELESAI' })
    expect(update.eq).toHaveBeenCalledWith('status', 'BERJALAN')
    expect(update.lte).toHaveBeenCalledWith('waktu_berakhir', now)
    expect(mocks.finalizeAll).toHaveBeenCalledOnce()
  })
  it('does not finalize before deadline', async () => {
    const q = query({ ...running, waktu_berakhir: '2026-10-31T05:00:00.000Z' })
    mocks.db.from.mockReturnValue(q)
    await expect(cekDeadline(new Date(now))).resolves.toMatchObject({ status: 'BERJALAN' })
    expect(mocks.finalizeAll).not.toHaveBeenCalled()
  })
})

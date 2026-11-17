import { beforeEach, describe, expect, it, vi } from 'vitest'
import { finalizeMahasiswa } from '@/server/finalize'
const mocks = vi.hoisted(() => ({ db: { from: vi.fn() } }))
vi.mock('server-only', () => ({}))
vi.mock('@/server/db', () => ({ db: mocks.db }))
function createDb(status = 'MENGERJAKAN') {
  const student = { status_mhs: status }; const answers = { list_jawaban: { Q001: 'A', Q002: 'B' } }; let writes = 0
  mocks.db.from.mockImplementation((table: string) => {
    const query: Record<string, (...args: unknown[]) => unknown> = {}
    for (const method of ['select', 'eq', 'in', 'update']) query[method] = (values?: unknown) => { if (method === 'update' && table === 'mahasiswa') { writes++; Object.assign(student, values) } return query }
    query.maybeSingle = async () => ({ data: table === 'mahasiswa' ? { ...student } : answers, error: null })
    return query
  })
  return { student, get writes() { return writes } }
}
describe('finalizeMahasiswa', () => {
  beforeEach(() => vi.clearAllMocks())
  it('finalizes an active student and persists score', async () => { const state = createDb(); await expect(finalizeMahasiswa('123')).resolves.toBe(true); expect(state.student).toMatchObject({ status_mhs: 'SELESAI', jumlah_benar: 2, skor: 40 }); expect(state.writes).toBe(1) })
  it('does not write an already finalized student again', async () => { const state = createDb('SELESAI'); await expect(finalizeMahasiswa('123')).resolves.toBe(false); expect(state.writes).toBe(0) })
})

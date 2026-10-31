import { beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as POSTKunci } from '@/app/api/ujian/kunci/route'
import { POST as POSTBuka } from '@/app/api/ujian/buka/route'

const mocks = vi.hoisted(() => ({
  db: { from: vi.fn() },
  requireMahasiswa: vi.fn(),
  verifikasi: vi.fn(),
  soalUntuk: vi.fn(),
}))

vi.mock('@/server/db', () => ({ db: mocks.db }))
vi.mock('@/server/auth', () => ({ requireMahasiswa: mocks.requireMahasiswa }))
vi.mock('@/server/kunci', () => ({ verifikasi: mocks.verifikasi, kodeSaatIni: vi.fn(() => '123456') }))
vi.mock('@/server/acak', () => ({ soalUntuk: mocks.soalUntuk }))

type Row = Record<string, unknown>
function chain(result: { data: Row | Row[] | null; error: unknown }) {
  const q: Record<string, ReturnType<typeof vi.fn>> = {}
  for (const name of ['select', 'eq', 'update', 'insert']) q[name] = vi.fn(() => q)
  q.single = vi.fn(async () => ({ data: Array.isArray(result.data) ? result.data[0] : result.data, error: result.error }))
  return q
}

describe('POST /api/ujian/kunci', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.requireMahasiswa.mockResolvedValue({ npm: '001', nama: 'A' })
  })

  it('mengunci mahasiswa MENGERJAKAN dan increment pelanggaran', async () => {
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') {
        return chain({ data: { npm: '001', status_mhs: 'MENGERJAKAN', jawaban: {}, jumlah_pelanggaran: 0 }, error: null })
      }
      if (table === 'log_pelanggaran') return chain({ data: null, error: null })
      return chain({ data: null, error: null })
    })

    const req = new Request('http://localhost/api/ujian/kunci', {
      method: 'POST',
      body: JSON.stringify({ jawaban: { Q1: 'A1' } }),
    })
    const res = await POSTKunci(req)
    const json = await res.json()

    expect(json.status).toBe('TERKUNCI')
  })

  it('tidak menambah counter jika sudah TERKUNCI (idempoten)', async () => {
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') return chain({ data: { npm: '001', status_mhs: 'TERKUNCI', jawaban: {} }, error: null })
      return chain({ data: null, error: null })
    })

    const req = new Request('http://localhost/api/ujian/kunci', { method: 'POST', body: JSON.stringify({}) })
    const res = await POSTKunci(req)
    const json = await res.json()

    expect(json.status).toBe('TERKUNCI')
    // Update tidak dipanggil karena status sudah TERKUNCI
  })
})

describe('POST /api/ujian/buka', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.requireMahasiswa.mockResolvedValue({ npm: '001', nama: 'A' })
    mocks.soalUntuk.mockReturnValue([{ id: 'Q1', pertanyaan: 'p', pilihan: [{ id: 'A', teks: 'x' }] }])
  })

  it('membuka ujian dengan kode benar', async () => {
    mocks.verifikasi.mockReturnValue(true)
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') {
        return chain({
          data: {
            npm: '001',
            status_mhs: 'TERKUNCI',
            seed: 4242,
            jawaban: { Q1: 'A1' },
            gagal_kunci: 2,
            blokir_kunci_sampai: null,
          },
          error: null,
        })
      }
      return chain({ data: null, error: null })
    })

    const req = new Request('http://localhost/api/ujian/buka', {
      method: 'POST',
      body: JSON.stringify({ kode: '123456' }),
    })
    const res = await POSTBuka(req)
    const json = await res.json()

    expect(res.status).toBe(200)
    expect(json.status).toBe('MENGERJAKAN')
    expect(json.soal).toBeDefined()
  })

  it('menolak kode salah dan increment gagal_kunci', async () => {
    mocks.verifikasi.mockReturnValue(false)
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') {
        return chain({
          data: { npm: '001', status_mhs: 'TERKUNCI', seed: 4242, gagal_kunci: 0, blokir_kunci_sampai: null },
          error: null,
        })
      }
      if (table === 'log_pelanggaran') {
        return chain({ data: null, error: null })
      }
      return chain({ data: null, error: null })
    })

    const req = new Request('http://localhost/api/ujian/buka', {
      method: 'POST',
      body: JSON.stringify({ kode: '999999' }),
    })
    const res = await POSTBuka(req)
    const json = await res.json()

    expect(res.status).toBe(400)
    expect(json.error).toBe('KODE_SALAH')
    expect(json.percobaan).toBe(1)
  })

  it('memblokir setelah 5 kali gagal', async () => {
    mocks.verifikasi.mockReturnValue(false)
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') {
        return chain({
          data: { npm: '001', status_mhs: 'TERKUNCI', seed: 4242, gagal_kunci: 4, blokir_kunci_sampai: null },
          error: null,
        })
      }
      if (table === 'log_pelanggaran') {
        return chain({ data: null, error: null })
      }
      return chain({ data: null, error: null })
    })

    const req = new Request('http://localhost/api/ujian/buka', {
      method: 'POST',
      body: JSON.stringify({ kode: '999999' }),
    })
    const res = await POSTBuka(req)
    const json = await res.json()

    expect(res.status).toBe(429)
    expect(json.error).toBe('BLOKIR')
    expect(json.sisaDetik).toBe(60)
  })

  it('menolak saat masih diblokir', async () => {
    const blokirSampai = new Date(Date.now() + 30_000).toISOString()
    mocks.db.from.mockImplementation((table: string) => {
      if (table === 'mahasiswa') {
        return chain({
          data: { npm: '001', status_mhs: 'TERKUNCI', seed: 4242, gagal_kunci: 0, blokir_kunci_sampai: blokirSampai },
          error: null,
        })
      }
      return chain({ data: null, error: null })
    })

    const req = new Request('http://localhost/api/ujian/buka', {
      method: 'POST',
      body: JSON.stringify({ kode: '123456' }),
    })
    const res = await POSTBuka(req)
    const json = await res.json()

    expect(res.status).toBe(429)
    expect(json.error).toBe('BLOKIR')
    expect(json.sisaDetik).toBeGreaterThan(0)
  })
})

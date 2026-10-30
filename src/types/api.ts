import { z } from 'zod'

export const loginMahasiswaSchema = z.object({ npm: z.string().min(1).max(50), password: z.string().min(1) })
export const loginAdminSchema = z.object({ username: z.string().min(1).max(50), password: z.string().min(1) })
export const autosaveSchema = z.object({ jawaban: z.record(z.string(), z.string()), ditandai: z.array(z.string()) })
export const bukaUjianSchema = z.object({ kode: z.string().regex(/^\d{6}$/) })
export const mulaiUjianSchema = z.object({
  soal: z.array(z.object({ id: z.string(), pertanyaan: z.string(), pilihan: z.array(z.object({ id: z.string(), teks: z.string() })) })),
  jawaban: z.record(z.string(), z.string()),
  ditandai: z.array(z.string()),
  waktu_berakhir: z.string().datetime(),
  server_now: z.string().datetime(),
})
export const configUjianSchema = z.object({
  config: z.object({ status: z.enum(['BELUM_MULAI', 'BERJALAN', 'SELESAI']), waktu_berakhir: z.string().datetime().nullable() }),
  mhs: z.object({ nama: z.string(), status_mhs: z.enum(['BELUM_MULAI', 'MENGERJAKAN', 'TERKUNCI', 'SELESAI']) }),
  server_now: z.string().datetime(),
})
export const adminStartSchema = z.object({ durasi_menit: z.number().int().positive() })
export const adminExtendSchema = z.object({ menit: z.number().int().positive() })

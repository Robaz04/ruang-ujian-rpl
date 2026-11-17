import 'server-only'
import { z } from 'zod'

export const PilihanSchema = z.object({ id: z.string().min(1), teks: z.string() })
export const SoalSchema = z.object({ id: z.string().min(1), pertanyaan: z.string(), pilihan: z.array(PilihanSchema).min(2) })
export const SOAL: z.infer<typeof SoalSchema>[] = [
  { id: 'Q001', pertanyaan: 'Contoh dummy: apa kepanjangan dari CPU?', pilihan: [{ id: 'A', teks: 'Central Processing Unit' }, { id: 'B', teks: 'Computer Personal Utility' }, { id: 'C', teks: 'Control Program Unit' }, { id: 'D', teks: 'Central Program Utility' }] },
  { id: 'Q002', pertanyaan: 'Contoh dummy: protokol web aman yang umum digunakan adalah?', pilihan: [{ id: 'A', teks: 'FTP' }, { id: 'B', teks: 'HTTPS' }, { id: 'C', teks: 'Telnet' }, { id: 'D', teks: 'SMTP' }] },
  { id: 'Q003', pertanyaan: 'Contoh dummy: bahasa query untuk basis data relasional adalah?', pilihan: [{ id: 'A', teks: 'HTML' }, { id: 'B', teks: 'CSS' }, { id: 'C', teks: 'SQL' }, { id: 'D', teks: 'SVG' }] },
  { id: 'Q004', pertanyaan: 'Contoh dummy: struktur data dengan prinsip LIFO adalah?', pilihan: [{ id: 'A', teks: 'Queue' }, { id: 'B', teks: 'Tree' }, { id: 'C', teks: 'Stack' }, { id: 'D', teks: 'Graph' }] },
  { id: 'Q005', pertanyaan: 'Contoh dummy: status HTTP untuk permintaan sukses adalah?', pilihan: [{ id: 'A', teks: '200' }, { id: 'B', teks: '301' }, { id: 'C', teks: '404' }, { id: 'D', teks: '500' }] },
]
export const KUNCI: Record<string, string> = { Q001: 'A', Q002: 'B', Q003: 'C', Q004: 'C', Q005: 'A' }

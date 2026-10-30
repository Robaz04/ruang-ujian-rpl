export type Pilihan = { id: string; teks: string }
export type Soal = { id: string; pertanyaan: string; pilihan: Pilihan[] }

export const StatusUjian = { BELUM_MULAI: 'BELUM_MULAI', BERJALAN: 'BERJALAN', SELESAI: 'SELESAI' } as const
export type StatusUjian = (typeof StatusUjian)[keyof typeof StatusUjian]
export const StatusMahasiswa = { BELUM_MULAI: 'BELUM_MULAI', MENGERJAKAN: 'MENGERJAKAN', TERKUNCI: 'TERKUNCI', SELESAI: 'SELESAI' } as const
export type StatusMahasiswa = (typeof StatusMahasiswa)[keyof typeof StatusMahasiswa]

import { z } from 'zod'

export const loginMahasiswaSchema = z.object({ npm: z.string().trim().min(1, 'NPM wajib diisi').max(50), password: z.string().min(1, 'Password wajib diisi').max(200) })
export const loginAdminSchema = z.object({ username: z.string().trim().min(1, 'Username wajib diisi').max(50), password: z.string().min(1, 'Password wajib diisi').max(200) })
export type LoginMahasiswaInput = z.infer<typeof loginMahasiswaSchema>

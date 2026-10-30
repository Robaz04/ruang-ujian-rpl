import { z } from 'zod'

const passwordSchema = z.string().min(1, 'Password wajib diisi').max(200)
const usernameSchema = z.string().trim().min(1, 'Username wajib diisi').max(50)
const npmSchema = z.string().trim().min(1, 'NPM wajib diisi').max(50)

export const loginMahasiswaSchema = z.object({
  npm: npmSchema,
  password: passwordSchema,
})

export const loginAdminSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
})

export type LoginMahasiswaInput = z.infer<typeof loginMahasiswaSchema>
export type LoginAdminInput = z.infer<typeof loginAdminSchema>

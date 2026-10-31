import { createClient } from '@supabase/supabase-js'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

async function main() {
  const args = process.argv.slice(2)
  const username = args[0] ?? process.env.ADMIN_USERNAME
  const password = args[1] ?? process.env.ADMIN_PASSWORD
  const inputSchema = z.object({ username: z.string().min(1).max(50), password: z.string().min(1) })
  const input = inputSchema.parse({ username, password })
  const envSchema = z.object({ NEXT_PUBLIC_SUPABASE_URL: z.string().url(), SUPABASE_SERVICE_ROLE_KEY: z.string().min(1) })
  const env = envSchema.parse(process.env)
  const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  const password_hash = await bcrypt.hash(input.password, 10)
  const { error } = await db.from('admin').upsert({ username: input.username, password_hash }, { onConflict: 'username' })
  if (error) throw error
  console.info(`Seeded admin ${input.username}`)
}

void main().catch((error) => {
  console.error(error)
  process.exit(1)
})

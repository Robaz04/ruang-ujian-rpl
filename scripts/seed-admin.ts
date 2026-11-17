import { createClient } from '@supabase/supabase-js'
import { readFile } from 'node:fs/promises'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const DEFAULT_PASSWORD = 'admin123'

async function main() {
  const csvPath = process.argv[2] ?? 'scripts/asisten.csv'
  const lines = (await readFile(csvPath, 'utf8')).replace(/^\uFEFF/, '').trim().split(/\r?\n/)
  const header = lines.shift()?.split(',').map((value) => value.trim())
  if (header?.join(',') !== 'username,display_name,code_name') throw new Error('CSV header harus: username,display_name,code_name')

  const rowSchema = z.object({
    username: z.string().min(1).max(50).regex(/^[a-z0-9]+-[a-z0-9]+$/),
    display_name: z.string().min(1).max(100),
    code_name: z.string().min(1).max(10).regex(/^[A-Z0-9]+$/),
  })
  const records = lines.filter(Boolean).map((line, index) => {
    const [username, display_name, code_name, ...extra] = line.split(',').map((value) => value.trim())
    if (extra.length) throw new Error(`Baris CSV ${index + 2} memiliki kolom berlebih`)
    return rowSchema.parse({ username, display_name, code_name })
  })
  if (records.length === 0) throw new Error('CSV tidak memiliki data admin')
  if (new Set(records.map((record) => record.username)).size !== records.length) throw new Error('Username duplikat di CSV')
  if (new Set(records.map((record) => record.code_name)).size !== records.length) throw new Error('Code name duplikat di CSV')

  const envSchema = z.object({ NEXT_PUBLIC_SUPABASE_URL: z.string().url(), SUPABASE_SERVICE_ROLE_KEY: z.string().min(1) })
  const env = envSchema.parse(process.env)
  const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })

  let inserted = 0
  let updated = 0
  for (const record of records) {
    const { data: existing, error: lookupError } = await db.from('admin').select('username').eq('username', record.username).maybeSingle()
    if (lookupError) throw lookupError
    if (existing) {
      const { error } = await db.from('admin').update({ display_name: record.display_name, code_name: record.code_name }).eq('username', record.username)
      if (error) throw error
      updated += 1
      continue
    }

    const password_hash = await bcrypt.hash(DEFAULT_PASSWORD, 10)
    const { error } = await db.from('admin').insert({ ...record, password_hash, must_change_password: true })
    if (error) throw error
    inserted += 1
  }

  console.info(`Seed selesai: ${inserted} admin baru, ${updated} identitas diperbarui. Admin baru wajib mengganti password saat login pertama.`)
}

void main().catch((error) => {
  console.error(error)
  process.exit(1)
})

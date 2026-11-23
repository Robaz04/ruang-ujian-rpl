import { createClient } from '@supabase/supabase-js'
import { readFile } from 'node:fs/promises'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

async function main() {
  const csvPath = process.argv[2] ?? (await readFile('scripts/mahasiswa.csv', 'utf8').then(() => 'scripts/mahasiswa.csv').catch(() => 'scripts/contoh-mahasiswa.csv'))
  const rows = (await readFile(csvPath, 'utf8')).trim().split(/\r?\n/).slice(1).filter(Boolean)
  const records = rows.map((row) => {
    const [npm, ...name] = row.split(',')
    return { npm: z.string().min(1).parse(npm?.trim()), nama: z.string().min(1).parse(name.join(',').trim()) }
  })
  const envSchema = z.object({ NEXT_PUBLIC_SUPABASE_URL: z.string().url(), SUPABASE_SERVICE_ROLE_KEY: z.string().min(1) })
  const env = envSchema.parse(process.env)
  const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  for (const record of records) {
    const password_hash = await bcrypt.hash(record.npm, 10)
    const { error } = await db.from('mahasiswa').upsert({ ...record, password_hash }, { onConflict: 'npm' })
    if (error) throw error
  }
  console.info(`Seeded ${records.length} mahasiswa`)
}

void main().catch((error) => {
  console.error(error)
  process.exit(1)
})

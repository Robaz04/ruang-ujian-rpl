import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'

async function main() {
  const env = z.object({
    NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  }).parse(process.env)
  const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })

  const restrictedTables = ['mahasiswa', 'jawaban_mhs', 'admin', 'log_pelanggaran'] as const
  for (const table of restrictedTables) {
    const { data, error } = await client.from(table).select('*').limit(1)
    if (!error && data?.length) throw new Error(`Anon unexpectedly read rows from ${table}`)
    console.info(`${table}: access denied or no rows`)
  }

  const { error } = await client.from('config_ujian').select('id,status').eq('id', 1).single()
  if (error) throw new Error(`Anon could not read config_ujian: ${error.message}`)
  console.info('config_ujian: readable')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'RLS verification failed')
  process.exitCode = 1
})

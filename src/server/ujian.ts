import 'server-only'
import { db } from '@/server/db'
import { finalizeAll } from '@/server/finalize'
import type { StatusUjian } from '@/types/ujian'

export type ConfigUjian = {
  id: number
  status: StatusUjian
  durasi_menit: number
  waktu_mulai: string | null
  waktu_berakhir: string | null
  updated_at: string
}

export async function waktuServer(): Promise<string> {
  const { data, error } = await db.rpc('server_now')
  if (error || typeof data !== 'string') throw new Error('Gagal mendapatkan waktu server PostgreSQL')
  return data
}

export async function getConfig(): Promise<ConfigUjian> {
  const { data, error } = await db.from('config_ujian').select('*').eq('id', 1).single()
  if (error || !data) throw new Error('Gagal membaca konfigurasi ujian')
  return data as ConfigUjian
}

export async function cekDeadline(now = new Date()): Promise<ConfigUjian> {
  const config = await getConfig()
  if (config.status !== 'BERJALAN' || !config.waktu_berakhir || now.getTime() < Date.parse(config.waktu_berakhir)) return config

  const { data: stopped, error } = await db.from('config_ujian')
    .update({ status: 'SELESAI', updated_at: now.toISOString() })
    .eq('id', 1).eq('status', 'BERJALAN').lte('waktu_berakhir', now.toISOString())
    .select('*').maybeSingle()
  if (error) throw new Error('Gagal mengakhiri ujian setelah deadline')
  if (stopped) {
    await finalizeAll()
    return stopped as ConfigUjian
  }
  return getConfig()
}

'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase-browser'
type ConfigEvent = { status?: string; waktu_berakhir: string | null }
type ClockInput = ConfigEvent & { server_now: string }
type ClockSample = ClockInput & { sampled_at_client: number }
export function hitungSisaMs(serverNow: string, waktuBerakhir: string | null, clientNow: number, sampledAtClient: number): number | null {
  if (!waktuBerakhir) return null
  const offset = Date.parse(serverNow) - sampledAtClient
  return Math.max(0, Date.parse(waktuBerakhir) - (clientNow + offset))
}
export function useServerClock(initial: ClockInput | null, enabled = true, endpoint = '/api/status', poll = true) {
  const [sample, setSample] = useState<ClockSample | null>(null)
  const [clientNow, setClientNow] = useState(0)
  const sync = useCallback(async () => {
    try {
      const response = await fetch(endpoint, { cache: 'no-store' })
      if (!response.ok) return
      const data = await response.json() as { server_now: string; config: ConfigEvent }
      const sampledAtClient = Date.now()
      setSample({ ...data.config, server_now: data.server_now, sampled_at_client: sampledAtClient })
      setClientNow(sampledAtClient)
    } catch { /* Keep the latest server sample until the next sync. */ }
  }, [endpoint])
  const initialServerNow = initial?.server_now ?? null
  const initialDeadline = initial?.waktu_berakhir ?? null
  const initialStatus = initial?.status ?? null
  useEffect(() => {
    if (!initialServerNow || !initialStatus) return
    const updateSample = window.setTimeout(() => {
      const sampledAtClient = Date.now()
      setSample({ status: initialStatus, server_now: initialServerNow, waktu_berakhir: initialStatus === 'BERJALAN' ? initialDeadline : null, sampled_at_client: sampledAtClient })
      setClientNow(sampledAtClient)
    }, 0)
    return () => window.clearTimeout(updateSample)
  }, [initialServerNow, initialDeadline, initialStatus])
  useEffect(() => {
    if (!enabled) return
    const timer = window.setInterval(() => setClientNow(Date.now()), 1000)
    const resync = poll ? window.setInterval(sync, 60_000) : null
    const channel = supabaseBrowser.channel('ujian-config-clock').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'config_ujian' }, (payload) => {
      const row = payload.new as ConfigEvent
      const sampledAtClient = Date.now()
      setSample((current) => current ? { ...current, status: row.status, waktu_berakhir: row.status === 'BERJALAN' ? row.waktu_berakhir : null, server_now: new Date(sampledAtClient + (Date.parse(current.server_now) - current.sampled_at_client)).toISOString(), sampled_at_client: sampledAtClient } : current)
      setClientNow(sampledAtClient)
      if (poll) void sync()
    }).subscribe()
    const initialSync = poll ? window.setTimeout(() => void sync(), 0) : null
    return () => { if (initialSync) window.clearTimeout(initialSync); window.clearInterval(timer); if (resync) window.clearInterval(resync); void supabaseBrowser.removeChannel(channel) }
  }, [enabled, poll, sync])
  const sisaMs = sample?.status === 'BERJALAN' ? hitungSisaMs(sample.server_now, sample.waktu_berakhir, clientNow, sample.sampled_at_client) : null
  return { sisaMs, serverNow: sample?.server_now ?? null, sync }
}

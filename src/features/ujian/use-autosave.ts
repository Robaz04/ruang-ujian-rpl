'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

export type SnapshotJawaban = { jawaban: Record<string, string>; ditandai: string[] }
export type SaveState = 'idle' | 'menyimpan' | 'tersimpan' | 'gagal'

const AUTOSAVE_DELAY_MS = 20_000
const MAX_PERCobaan = 5

/**
 * Autosave jawaban: setiap perubahan menjadwalkan penyimpanan ±20 detik.
 * Gagal → retry dengan backoff eksponensial (maks 5 percobaan).
 * `flush` dipakai sebelum submit agar jawaban terakhir tersimpan dulu.
 */
export function useAutosave(snapshot: SnapshotJawaban, enabled: boolean) {
  const [state, setState] = useState<SaveState>('idle')
  const snapshotRef = useRef(snapshot)
  const timerRef = useRef<number | null>(null)
  const percobaanRef = useRef(0)
  const stateRef = useRef<SaveState>('idle')
  const kirimRef = useRef<() => Promise<boolean>>(async () => false)

  // Ref hanya boleh diperbarui di effect, bukan saat render.
  useEffect(() => {
    snapshotRef.current = snapshot
  }, [snapshot])

  const setSave = useCallback((value: SaveState) => {
    stateRef.current = value
    setState(value)
  }, [])

  const kirim = useCallback(async (): Promise<boolean> => {
    setSave('menyimpan')
    try {
      const response = await fetch('/api/ujian/autosave', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshotRef.current),
      })
      if (!response.ok) throw new Error(String(response.status))
      percobaanRef.current = 0
      setSave('tersimpan')
      return true
    } catch {
      percobaanRef.current += 1
      setSave('gagal')
      if (percobaanRef.current < MAX_PERCobaan) {
        const backoff = Math.min(30_000, 2_000 * 2 ** (percobaanRef.current - 1))
        timerRef.current = window.setTimeout(() => void kirimRef.current(), backoff)
      }
      return false
    }
  }, [setSave])

  // Simpan fungsi terbaru ke ref agar retry tidak mereferensikan closure lama.
  useEffect(() => {
    kirimRef.current = kirim
  }, [kirim])

  const jadwalkan = useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => void kirimRef.current(), AUTOSAVE_DELAY_MS)
  }, [])

  useEffect(() => {
    if (!enabled) return
    jadwalkan()
    return () => { if (timerRef.current) window.clearTimeout(timerRef.current) }
  }, [snapshot, enabled, jadwalkan])

  const flush = useCallback(async (): Promise<boolean> => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
    return kirimRef.current()
  }, [])

  return { state, flush }
}

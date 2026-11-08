'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  autosaveDelay,
  MAX_PERCobaan,
  readBuffer,
  removeBuffer,
  retryDelay,
  writeBuffer,
  type SnapshotJawaban,
} from './autosave-buffer'

export type { SnapshotJawaban } from './autosave-buffer'
export type SaveState = 'idle' | 'menyimpan' | 'tersimpan' | 'gagal'

type AutosaveOptions = {
  storageKey: string
  enabled: boolean
  onServerComplete?: () => void
}

export function useAutosave(snapshot: SnapshotJawaban, { storageKey, enabled, onServerComplete }: AutosaveOptions) {
  const [state, setState] = useState<SaveState>('idle')
  const [dirty, setDirty] = useState(false)
  const snapshotRef = useRef(snapshot)
  const enabledRef = useRef(enabled)
  const dirtyRef = useRef(false)
  const timerRef = useRef<number | null>(null)
  const inFlightRef = useRef(false)
  const attemptRef = useRef(0)
  const retryTimerRef = useRef<number | null>(null)
  const saveRef = useRef<() => Promise<boolean>>(async () => false)
  const completeRef = useRef(onServerComplete)

  useEffect(() => { snapshotRef.current = snapshot }, [snapshot])
  useEffect(() => { enabledRef.current = enabled }, [enabled])
  useEffect(() => { completeRef.current = onServerComplete }, [onServerComplete])

  const updateDirty = useCallback((value: boolean) => {
    dirtyRef.current = value
    setDirty(value)
  }, [])

  const save = useCallback(async (): Promise<boolean> => {
    if (!enabledRef.current || !dirtyRef.current) return !dirtyRef.current
    if (inFlightRef.current) return false
    inFlightRef.current = true
    setState('menyimpan')
    const sending = snapshotRef.current
    try {
      const response = await fetch('/api/ujian/autosave', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sending),
      })
      const result = await response.json().catch(() => ({})) as { status?: string; error?: string }
      if (result.status === 'SELESAI') {
        completeRef.current?.()
        updateDirty(false)
        setState('tersimpan')
        return true
      }
      if (!response.ok) throw new Error(result.error || String(response.status))

      const latest = snapshotRef.current
      const unchanged = latest === sending || (
        JSON.stringify(latest.jawaban) === JSON.stringify(sending.jawaban) &&
        JSON.stringify(latest.ditandai) === JSON.stringify(sending.ditandai)
      )
      if (unchanged) {
        writeBuffer(window.localStorage, storageKey, latest, false)
        updateDirty(false)
        setState('tersimpan')
      } else {
        writeBuffer(window.localStorage, storageKey, latest, true)
        updateDirty(true)
        setState('menyimpan')
      }
      attemptRef.current = 0
      return true
    } catch {
      attemptRef.current += 1
      updateDirty(true)
      writeBuffer(window.localStorage, storageKey, snapshotRef.current, true)
      setState('gagal')
      if (attemptRef.current < MAX_PERCobaan && enabledRef.current) {
        if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current)
        retryTimerRef.current = window.setTimeout(() => {
          retryTimerRef.current = null
          void saveRef.current()
        }, retryDelay(attemptRef.current))
      }
      return false
    } finally {
      inFlightRef.current = false
    }
  }, [storageKey, updateDirty])

  useEffect(() => { saveRef.current = save }, [save])

  useEffect(() => {
    if (!enabled) return
    const buffer = readBuffer(window.localStorage, storageKey)
    const sameAsBuffer = buffer &&
      JSON.stringify(buffer.jawaban) === JSON.stringify(snapshot.jawaban) &&
      JSON.stringify(buffer.ditandai) === JSON.stringify(snapshot.ditandai)
    const dirtyNow = sameAsBuffer ? buffer.dirty : true
    writeBuffer(window.localStorage, storageKey, snapshot, dirtyNow)
    const syncDirty = window.setTimeout(() => updateDirty(dirtyNow), 0)
    return () => window.clearTimeout(syncDirty)
  }, [snapshot, enabled, storageKey, updateDirty])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    const scheduleNext = () => {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        if (dirtyRef.current) void saveRef.current()
        if (!cancelled) scheduleNext()
      }, autosaveDelay())
    }
    scheduleNext()
    const handleOnline = () => { if (dirtyRef.current) void saveRef.current() }
    window.addEventListener('online', handleOnline)
    return () => {
      cancelled = true
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current)
      window.removeEventListener('online', handleOnline)
    }
  }, [enabled])

  const flush = useCallback(async () => {
    if (!dirtyRef.current) return true
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
    if (inFlightRef.current) return false
    return saveRef.current()
  }, [])

  const clear = useCallback(() => {
    removeBuffer(window.localStorage, storageKey)
    updateDirty(false)
    setState('idle')
  }, [storageKey, updateDirty])

  return { state, dirty, flush, clear }
}

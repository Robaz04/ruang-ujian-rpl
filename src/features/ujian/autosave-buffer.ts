export type SnapshotJawaban = { jawaban: Record<string, string>; ditandai: string[] }

export type AutosaveBuffer = SnapshotJawaban & { dirty: boolean }

export const AUTOSAVE_INTERVAL_MS = 20_000
export const AUTOSAVE_JITTER_MS = 3_000
export const MAX_PERCobaan = 5

export function autosaveKey(npm: string) {
  return `ujian:autosave:${npm}`
}

export function readBuffer(storage: Pick<Storage, 'getItem'>, key: string): AutosaveBuffer | null {
  try {
    const raw = storage.getItem(key)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isAutosaveBuffer(parsed)) return null
    return parsed
  } catch {
    return null
  }
}

export function writeBuffer(storage: Pick<Storage, 'setItem'>, key: string, snapshot: SnapshotJawaban, dirty: boolean) {
  const buffer: AutosaveBuffer = { jawaban: snapshot.jawaban, ditandai: snapshot.ditandai, dirty }
  try {
    storage.setItem(key, JSON.stringify(buffer))
    return true
  } catch {
    return false
  }
}

export function removeBuffer(storage: Pick<Storage, 'removeItem'>, key: string) {
  try {
    storage.removeItem(key)
  } catch {
    // Storage may be unavailable or blocked by browser settings.
  }
}

export function removeAllAutosaveBuffers(storage: Pick<Storage, 'length' | 'key' | 'removeItem'>) {
  try {
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index))
      .filter((key): key is string => Boolean(key?.startsWith('ujian:autosave:')))
    keys.forEach((key) => storage.removeItem(key))
  } catch {
    // Storage may be unavailable or blocked by browser settings.
  }
}

export function isAutosaveBuffer(value: unknown): value is AutosaveBuffer {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  if (Object.keys(candidate).some((key) => !['jawaban', 'ditandai', 'dirty'].includes(key)) || Object.keys(candidate).length !== 3) return false
  if (typeof candidate.dirty !== 'boolean' || !candidate.jawaban || typeof candidate.jawaban !== 'object' || Array.isArray(candidate.jawaban) || !Array.isArray(candidate.ditandai)) return false
  return Object.entries(candidate.jawaban).every(([questionId, optionId]) => questionId.length > 0 && typeof optionId === 'string') && candidate.ditandai.every((questionId) => typeof questionId === 'string')
}

export function autosaveDelay(random: () => number = Math.random) {
  return AUTOSAVE_INTERVAL_MS + Math.floor(random() * AUTOSAVE_JITTER_MS)
}

export function selectResumeSnapshot(serverSnapshot: SnapshotJawaban, localBuffer: AutosaveBuffer | null) {
  if (localBuffer?.dirty) return { snapshot: { jawaban: localBuffer.jawaban, ditandai: localBuffer.ditandai }, dirty: true, source: 'local' as const }
  return { snapshot: serverSnapshot, dirty: false, source: 'server' as const }
}

export function shouldFlush(dirty: boolean) {
  return dirty
}

export function retryDelay(attempt: number) {
  return Math.min(30_000, 2_000 * 2 ** Math.max(0, attempt - 1))
}

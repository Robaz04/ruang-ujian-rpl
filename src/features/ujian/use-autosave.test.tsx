import { describe, expect, it } from 'vitest'
import { autosaveDelay, autosaveKey, readBuffer, removeAllAutosaveBuffers, removeBuffer, retryDelay, selectResumeSnapshot, writeBuffer } from './autosave-buffer'

function memoryStorage() {
  const values = new Map<string, string>()
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
    key: (index: number) => Array.from(values.keys())[index] ?? null,
    get length() { return values.size },
  }
}

const local = { jawaban: { Q1: 'A2' }, ditandai: ['Q2'] }
const server = { jawaban: { Q3: 'A3' }, ditandai: [] as string[] }

describe('autosave buffer logic', () => {
  it('scopes the storage key to NPM and writes only question/option IDs plus dirty', () => {
    const storage = memoryStorage()
    const key = autosaveKey('00123')
    writeBuffer(storage, key, local, true)
    expect(key).toBe('ujian:autosave:00123')
    expect(JSON.parse(storage.getItem(key)!)).toEqual({ ...local, dirty: true })
  })

  it('reads valid data and rejects malformed or extra fields', () => {
    const storage = memoryStorage()
    const key = autosaveKey('00123')
    writeBuffer(storage, key, local, true)
    expect(readBuffer(storage, key)).toEqual({ ...local, dirty: true })
    storage.setItem(key, JSON.stringify({ ...local, dirty: true, textSoal: 'no' }))
    expect(readBuffer(storage, key)).toBeNull()
  })

  it('resumes dirty local snapshot but prefers server snapshot if local buffer is clean or missing', () => {
    expect(selectResumeSnapshot(server, { ...local, dirty: true })).toEqual({ snapshot: local, dirty: true, source: 'local' })
    expect(selectResumeSnapshot(server, { ...local, dirty: false })).toEqual({ snapshot: server, dirty: false, source: 'server' })
    expect(selectResumeSnapshot(server, null)).toEqual({ snapshot: server, dirty: false, source: 'server' })
  })

  it('uses the fixed interval plus 0-3 second jitter and exponential retry backoff', () => {
    expect(autosaveDelay(() => 0)).toBe(20_000)
    expect(autosaveDelay(() => 0.999)).toBe(22_997)
    expect(retryDelay(1)).toBe(2_000)
    expect(retryDelay(2)).toBe(4_000)
    expect(retryDelay(5)).toBe(30_000)
  })

  it('removes one student buffer on submit/completion and all autosave buffers on logout', () => {
    const storage = memoryStorage()
    const key = autosaveKey('00123')
    const other = autosaveKey('00456')
    writeBuffer(storage, key, local, true)
    writeBuffer(storage, other, server, true)
    removeBuffer(storage, key)
    expect(readBuffer(storage, key)).toBeNull()
    expect(readBuffer(storage, other)).not.toBeNull()
    removeAllAutosaveBuffers(storage)
    expect(readBuffer(storage, other)).toBeNull()
  })
})

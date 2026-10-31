import { describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/supabase-browser', () => ({ supabaseBrowser: {} }))
import { hitungSisaMs } from '@/features/ujian/use-server-clock'
describe('hitungSisaMs', () => {
  const sampledAtClient = Date.parse('2026-10-31T10:00:00.000Z')
  it('counts down elapsed client time using a fixed server offset', () => {
    expect(hitungSisaMs('2026-10-31T10:00:00.000Z', '2026-10-31T10:05:00.000Z', sampledAtClient + 30_000, sampledAtClient)).toBe(270_000)
  })
  it('never returns negative time', () => expect(hitungSisaMs('2026-10-31T10:06:00.000Z', '2026-10-31T10:05:00.000Z', sampledAtClient, sampledAtClient)).toBe(0))
  it('returns null when there is no deadline', () => expect(hitungSisaMs('2026-10-31T10:00:00.000Z', null, sampledAtClient, sampledAtClient)).toBeNull())
})

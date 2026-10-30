export const LOCKOUT_MS = 60_000

export function nextFailureCount(current: number, blockUntil: string | null, now: number) {
  return blockUntil && new Date(blockUntil).getTime() <= now ? 1 : current + 1
}

export function failureUpdate(failures: number, now: number) {
  const blocked = failures >= 5
  return {
    gagal_login: blocked ? 0 : failures,
    blokir_login_sampai: blocked ? new Date(now + LOCKOUT_MS).toISOString() : null,
  }
}

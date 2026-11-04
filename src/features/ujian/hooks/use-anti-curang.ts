"use client";

import { useEffect, useRef } from "react";

interface UseAntiCurangOptions {
  enabled: boolean;
  onLock: () => Promise<void> | void;
}

/**
 * Hook untuk mendeteksi pelanggaran (blur, visibility hidden, pagehide)
 * dan memanggil callback untuk mengunci ujian.
 */
export function useAntiCurang({ enabled, onLock }: UseAntiCurangOptions) {
  const lockingRef = useRef(false)
  const onLockRef = useRef(onLock)
  useEffect(() => { onLockRef.current = onLock }, [onLock])

  useEffect(() => {
    if (!enabled) return

    const handleViolation = () => {
      if (lockingRef.current) return
      lockingRef.current = true
      void Promise.resolve()
        .then(() => onLockRef.current())
        .catch((error: unknown) => {
          console.error('[useAntiCurang] Lock request failed; local lock remains active:', error)
        })
        .finally(() => {
          lockingRef.current = false
        })
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') handleViolation()
    }

    window.addEventListener('blur', handleViolation)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('pagehide', handleViolation)

    return () => {
      window.removeEventListener('blur', handleViolation)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('pagehide', handleViolation)
    }
  }, [enabled])
}

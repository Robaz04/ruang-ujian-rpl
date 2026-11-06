"use client";

import { useEffect, useRef } from "react";

interface UseAntiCurangOptions {
  enabled: boolean;
  onLock: () => Promise<void> | void;
}

/**
 * Hook untuk mendeteksi pelanggaran (blur dengan delay, visibility hidden, pagehide)
 * dan memanggil callback untuk mengunci ujian.
 */
export function useAntiCurang({ enabled, onLock }: UseAntiCurangOptions) {
  const lockingRef = useRef(false);
  const onLockRef = useRef(onLock);
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null); // Menyimpan reference timeout blur

  useEffect(() => {
    onLockRef.current = onLock;
  }, [onLock]);

  useEffect(() => {
    if (!enabled) return;

    const handleViolation = () => {
      if (lockingRef.current) return;
      lockingRef.current = true;

      void Promise.resolve()
        .then(() => onLockRef.current())
        .catch((error: unknown) => {
          console.error('[useAntiCurang] Lock request failed; local lock remains active:', error);
        })
        .finally(() => {
          lockingRef.current = false;
        });
    };

    // 1. Handler untuk Blur (Diberi Jeda Toleransi 3 Detik)
    const handleBlur = () => {
      if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);

      blurTimeoutRef.current = setTimeout(() => {
        handleViolation();
      }, 3000); // 3000 ms = 3 detik toleransi untuk menyilang notifikasi
    };

    // 2. Handler untuk Focus (Membatalkan hukuman jika kembali sebelum 3 detik)
    const handleFocus = () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
    };

    // 3. Handler untuk Visibility Change (Langsung picu tanpa delay jika pindah tab)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        // Jika pindah tab, langsung kunci tanpa tunggu timeout blur
        if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
        handleViolation();
      }
    };

    // 4. Handler untuk memblokir fungsi default tombol Alt
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        e.preventDefault(); // Mencegah fokus pindah ke menu browser atas
      }
    };

    // Pasang semua listeners
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handleViolation);
    window.addEventListener('keydown', handleKeyDown);

    // Cleanup listeners saat unmount atau enabled = false
    return () => {
      if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);

      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handleViolation);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled]);
}
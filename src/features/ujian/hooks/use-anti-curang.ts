"use client";

import { useEffect, useRef } from "react";

interface UseAntiCurangOptions {
  enabled: boolean;
  onLock: () => Promise<void> | void;
  isFinished?: boolean;
}

/**
 * Hook untuk mendeteksi pelanggaran (blur dengan delay, visibility hidden, pagehide)
 * dan memanggil callback untuk mengunci ujian.
 */
export function useAntiCurang({ enabled, onLock, isFinished = false }: UseAntiCurangOptions) {
  const lockingRef = useRef(false);
  const onLockRef = useRef(onLock);
  const isFinishedRef = useRef(isFinished);
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null); // Menyimpan reference timeout blur

  useEffect(() => {
    onLockRef.current = onLock;
  }, [onLock]);

  useEffect(() => {
    isFinishedRef.current = isFinished;
  }, [isFinished]);

  useEffect(() => {
    if (!enabled) return;

    const triggerImmediateLock = () => {
      // Jika ujian sudah selesai/sedang submit sah, jangan pernah kunci
      if (isFinishedRef.current) return;

      // Jika ada blur timeout yang sedang berjalan, batalkan delay dan langsung eksekusi kunci
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }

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

    // 1. Handler untuk Blur (Diberi Jeda Toleransi 3 Detik hanya jika masih berada di halaman ujian)
    const handleBlur = () => {
      if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);

      blurTimeoutRef.current = setTimeout(() => {
        triggerImmediateLock();
      }, 3000); // 3000 ms = 3 detik toleransi untuk menyilang notifikasi/pop-up
    };

    // 2. Handler untuk Focus (Membatalkan hukuman jika kembali sebelum 3 detik)
    const handleFocus = () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
    };

    // 3. Handler untuk Visibility Change (Langsung picu tanpa delay jika pindah tab atau minimize)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        triggerImmediateLock();
      }
    };

    // 4. Handler untuk BeforeUnload (Dialog Konfirmasi Mencegah Accidental Refresh / Tutup Tab)
    // Menampilkan dialog native browser agar peserta tidak sengaja kehilangan sesi ujian
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isFinishedRef.current) return;
      e.preventDefault();
      e.returnValue = ''; // Memicu prompt konfirmasi browser: "Leave site? Changes you made may not be saved."
      return '';
    };

    // 5. Handler saat halaman BENAR-BENAR ditinggalkan (Setelah user klik Leave / navigasi final)
    const handlePageNavigation = () => {
      if (!isFinishedRef.current) {
        triggerImmediateLock();
      }
    };

    // 6. Handler untuk memblokir fungsi default tombol Alt
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        e.preventDefault(); // Mencegah fokus pindah ke menu browser atas
      }
    };

    // Pasang semua listeners
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageNavigation);
    window.addEventListener('popstate', handlePageNavigation);
    window.addEventListener('keydown', handleKeyDown);

    // Cleanup listeners saat unmount atau enabled = false
    return () => {
      // Hanya trigger lock saat unmount JIKA ujian belum selesai secara sah
      if (!isFinishedRef.current) {
        triggerImmediateLock();
      }

      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageNavigation);
      window.removeEventListener('popstate', handlePageNavigation);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled]);
}
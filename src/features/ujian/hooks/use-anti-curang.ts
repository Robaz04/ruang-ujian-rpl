"use client";

import { useEffect, useRef } from "react";

interface UseAntiCurangOptions {
  enabled: boolean;
  onLock: () => void;
  onFlush?: () => void;
}

/**
 * Hook untuk mendeteksi pelanggaran (blur, visibility hidden, pagehide)
 * dan memanggil callback untuk mengunci ujian.
 */
export function useAntiCurang({
  enabled,
  onLock,
  onFlush,
}: UseAntiCurangOptions) {
  const lockingRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    const handleViolation = async () => {
      // Hindari multiple trigger
      if (lockingRef.current) return;
      lockingRef.current = true;

      try {
        // Flush autosave jika ada
        if (onFlush) {
          await onFlush();
        }

        // Panggil callback lock (akan memanggil API /kunci)
        await onLock();
      } catch (err) {
        console.error("[useAntiCurang] Error saat mengunci:", err);
        // Tetap panggil onLock untuk lock UI secara lokal
        onLock();
      } finally {
        lockingRef.current = false;
      }
    };

    // Listener blur (window kehilangan focus)
    const handleBlur = () => {
      handleViolation();
    };

    // Listener visibilitychange (tab hidden)
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        handleViolation();
      }
    };

    // Listener pagehide (navigasi keluar)
    const handlePageHide = () => {
      handleViolation();
    };

    window.addEventListener("blur", handleBlur);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [enabled, onLock, onFlush]);
}

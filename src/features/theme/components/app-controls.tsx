"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { removeAllAutosaveBuffers } from "@/features/ujian/autosave-buffer";
import { useTheme } from "@/features/theme/theme-provider";
import { useModal } from "@/features/modal/components/modal-provider";

function SunIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 2.5v2m0 15v2m9.5-9.5h-2m-15 0h-2m16.22-6.72-1.42 1.42M6.7 17.3l-1.42 1.42m13.44 0-1.42-1.42M6.7 6.7 5.28 5.28" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path d="M20.2 15.5A8.7 8.7 0 0 1 8.5 3.8 8.8 8.8 0 1 0 20.2 15.5Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 4-4-4-4m4 4H9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  );
}

const AUTH_PAGES = ["/login", "/admin/login"];
const MAHASISWA_PAGES = ["/", "/ujian", "/selesai"];

export function AppControls() {
  const { theme, toggleTheme, ready: themeReady } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { confirm } = useModal();
  const [nama, setNama] = useState<string | null>(null);

  const isAuthPage = AUTH_PAGES.includes(pathname);
  const isAdmin = pathname.startsWith("/admin");
  const isMahasiswa = MAHASISWA_PAGES.includes(pathname);
  const nextTheme = theme === "dark" ? "light" : "dark";

  // Nama mahasiswa untuk navbar pill (opsional; tidak memengaruhi fungsi lain).
  useEffect(() => {
    if (!isMahasiswa) return;
    let aktif = true;
    const ambilNama = window.setTimeout(() => {
      fetch("/api/status", { cache: "no-store" })
        .then((response) => (response.ok ? response.json() as Promise<{ mhs?: { nama?: string } }> : null))
        .then((data) => { if (aktif && data?.mhs?.nama) setNama(data.mhs.nama); })
        .catch(() => { /* Nama opsional di navbar. */ });
    }, 0);
    return () => { aktif = false; window.clearTimeout(ambilNama); };
  }, [isMahasiswa]);

  const logout = useCallback(async () => {
    const isDiUjian = pathname === "/ujian";
    const dikonfirmasi = await confirm({
      title: isDiUjian ? "Keluar saat ujian berlangsung?" : "Keluar dari aplikasi?",
      message: isDiUjian
        ? "Ujian Anda masih berjalan! Jika Anda keluar sekarang, sesi ujian Anda akan terkunci dan Anda membutuhkan kode bypass dari asisten untuk masuk kembali."
        : "Apakah Anda yakin ingin keluar? Sesi Anda akan berakhir dan Anda perlu login kembali.",
      confirmLabel: isDiUjian ? "Ya, tetap keluar" : "Ya, keluar",
      cancelLabel: "Batal",
    });
    if (!dikonfirmasi) return;
    const response = await fetch(isAdmin ? "/api/admin/logout" : "/api/auth/logout", { method: "POST" });
    if (response.ok && !isAdmin) removeAllAutosaveBuffers(window.localStorage);
    router.replace(isAdmin ? "/admin/login" : "/login");
    router.refresh();
  }, [confirm, isAdmin, router, pathname]);

  return (
    <>
      <div className="app-controls">
        <button
          aria-label={`Ganti ke tema ${nextTheme === "dark" ? "gelap" : "terang"}`}
          className="app-controls__button"
          onClick={toggleTheme}
          title={`Ganti ke tema ${nextTheme === "dark" ? "gelap" : "terang"}`}
          type="button"
        >
          {themeReady ? (theme === "dark" ? <SunIcon /> : <MoonIcon />) : <span aria-hidden="true" className="theme-toggle__placeholder" />}
        </button>
        {isAdmin && !isAuthPage && (
          <button
            aria-label="Keluar"
            className="app-controls__button app-controls__button--logout"
            onClick={() => void logout()}
            title="Keluar"
            type="button"
          >
            <LogoutIcon />
          </button>
        )}
      </div>
      {isMahasiswa && (
        <nav aria-label="Navigasi mahasiswa" className="mhs-nav">
          <span className="mhs-nav__brand">
            <img alt="Logo Teknik Informatika Unpad" className="mhs-nav__mark" src="/logo/ti_unpad.png" />
            <span className="mhs-nav__brand-text">Ruang Ujian RPL</span>
          </span>
          {nama && <span className="mhs-nav__name">{nama}</span>}
          <button
            className="mhs-nav__logout"
            onClick={() => void logout()}
            type="button"
          >
            <LogoutIcon />
            <span>Keluar</span>
          </button>
        </nav>
      )}
    </>
  );
}

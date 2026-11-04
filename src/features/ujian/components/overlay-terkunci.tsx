"use client";

import { useState, useRef, useEffect } from "react";
import "../styles/overlay-terkunci.css";

interface OverlayTerkunciProps {
  onUnlock: (kode: string) => Promise<void>;
  error?: string | null;
  sisaDetik?: number;
}

export function OverlayTerkunci({
  onUnlock,
  error,
  sisaDetik,
}: OverlayTerkunciProps) {
  const [kode, setKode] = useState("");
  const [loading, setLoading] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Focus input pertama saat mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    // Hanya terima digit
    if (value && !/^\d$/.test(value)) return;

    const newKode = kode.split("");
    newKode[index] = value;
    const newKodeStr = newKode.join("");
    setKode(newKodeStr);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit saat 6 digit lengkap
    if (newKodeStr.length === 6 && !loading) {
      handleSubmit(newKodeStr);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !kode[index] && index > 0) {
      // Backspace pada input kosong, pindah ke input sebelumnya
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").slice(0, 6);
    if (!/^\d+$/.test(pastedData)) return;

    setKode(pastedData.padEnd(6, ""));
    
    // Focus ke input setelah digit terakhir yang di-paste
    const nextIndex = Math.min(pastedData.length, 5);
    inputRefs.current[nextIndex]?.focus();

    // Auto-submit jika 6 digit
    if (pastedData.length === 6 && !loading) {
      handleSubmit(pastedData);
    }
  };

  const handleSubmit = async (kodeSubmit: string) => {
    if (kodeSubmit.length !== 6 || loading) return;

    setLoading(true);
    try {
      await onUnlock(kodeSubmit);
    } finally {
      setLoading(false);
    }
  };

  // Prevent escape and outside click
  const handleOverlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div className="overlay-terkunci" onClick={handleOverlayClick}>
      <div className="overlay-terkunci__content">
        <div className="overlay-terkunci__icon">
          <LockIcon />
        </div>
        
        <h2 className="overlay-terkunci__title">Ujian Terkunci</h2>
        
        <p className="overlay-terkunci__message">
          Anda telah berpindah tab atau window. Masukkan kode bypass untuk
          melanjutkan ujian.
        </p>

        <div className="overlay-terkunci__inputs" onPaste={handlePaste}>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <input
              key={index}
              ref={(el) => { inputRefs.current[index] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={kode[index] || ""}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="overlay-terkunci__input"
              disabled={loading || !!sisaDetik}
            />
          ))}
        </div>

        {error && (
          <div className="overlay-terkunci__error" role="alert">
            {error}
          </div>
        )}

        {sisaDetik && sisaDetik > 0 && (
          <div className="overlay-terkunci__blokir">
            Terlalu banyak percobaan salah. Coba lagi dalam {sisaDetik} detik.
          </div>
        )}

        <div className="overlay-terkunci__actions">
          <p className="overlay-terkunci__hint">
            Hubungi pengawas ujian untuk mendapatkan kode bypass.
          </p>
          <button
            type="button"
            className="overlay-terkunci__btn-help"
            onClick={() => setShowHelp((prev) => !prev)}
          >
            {showHelp ? "Tutup Info Kontak" : "Hubungi Asisten / Pengawas"}
          </button>
        </div>

        {showHelp && (
          <div className="overlay-terkunci__help-box">
            <h4>Bantuan Pengawas Ujian</h4>
            <p>1. <strong>Di Ruangan Lab:</strong> Silakan angkat tangan dan panggil asisten/dosen pengawas yang bertugas di ruangan.</p>
            <p>2. <strong>Bila Ujian Online/Remote:</strong> Hubungi asisten melalui WhatsApp grup praktikum atau sampaikan kendala ke admin lab.</p>
            <p className="overlay-terkunci__help-note">Pastikan menyebutkan <strong>Nama Lengkap & NPM</strong> saat meminta kode bypass.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function LockIcon() {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

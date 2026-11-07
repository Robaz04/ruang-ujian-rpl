"use client";

import { useState, useEffect } from "react";
import { useModal } from "@/features/modal/components/modal-provider";
import "../styles/monitor-table.css";

interface Mahasiswa {
  npm: string;
  nama: string;
  status: string;
  pelanggaran: number;
  kode_bypass?: string;
  sisa_blokir_detik?: number | null;
}

interface MonitorTableProps {
  mahasiswa: Mahasiswa[];
  onRefresh: () => void;
}

const STORAGE_KEY = "ruang_ujian_bypass_token_meta";

function getStoredMeta(): Record<string, { kode: string; createdAt: number }> {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredMeta(data: Record<string, { kode: string; createdAt: number }>) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

export function MonitorTable({ mahasiswa, onRefresh }: MonitorTableProps) {
  const [filter, setFilter] = useState<string>("semua");
  const [search, setSearch] = useState("");
  const [countdown, setCountdown] = useState<Record<string, number>>({});
  // Track metadata waktu dibuatnya kode bypass per mahasiswa (npm -> { kode: string, createdAt: number })
  const [tokenMeta, setTokenMeta] = useState<Record<string, { kode: string; createdAt: number }>>({});
  // Sisa waktu token & persen per mahasiswa (npm -> { sisa: number, persen: number })
  const [tokenTimers, setTokenTimers] = useState<Record<string, { sisa: number; persen: number }>>({});
  const { confirm } = useModal();

  // Sinkronkan metadata kode bypass:
  // - Jika kode baru terdeteksi pada mahasiswa, reset waktu mulai
  // - Jika halaman direfresh tapi kodenya masih sama, pertahankan waktu mulai asli dari sessionStorage
  useEffect(() => {
    setTokenMeta((prev) => {
      const baseline = Object.keys(prev).length > 0 ? prev : getStoredMeta();
      const next = { ...baseline };
      let changed = false;
      const activeNpms = new Set<string>();

      for (const mhs of mahasiswa) {
        if (mhs.status === "TERKUNCI" && mhs.kode_bypass) {
          activeNpms.add(mhs.npm);
          // Jika belum ada atau kodenya baru/berbeda, catat waktu mulai baru
          if (!next[mhs.npm] || next[mhs.npm].kode !== mhs.kode_bypass) {
            next[mhs.npm] = { kode: mhs.kode_bypass, createdAt: Date.now() };
            changed = true;
          }
        }
      }

      // Bersihkan mahasiswa yang sudah tidak terkunci
      for (const npm of Object.keys(next)) {
        if (!activeNpms.has(npm)) {
          delete next[npm];
          changed = true;
        }
      }

      if (changed || Object.keys(prev).length === 0) {
        saveStoredMeta(next);
        return next;
      }
      return prev;
    });
  }, [mahasiswa]);

  // Update timer visual sisa token 60 detik per mahasiswa setiap detik
  useEffect(() => {
    const updateTimers = () => {
      const now = Date.now();
      const nextTimers: Record<string, { sisa: number; persen: number }> = {};
      let anyExpired = false;

      for (const [npm, meta] of Object.entries(tokenMeta)) {
        const elapsed = Math.floor((now - meta.createdAt) / 1000);
        const sisa = Math.max(0, 60 - elapsed);
        const persen = Math.round((sisa / 60) * 100);
        nextTimers[npm] = { sisa, persen };
        if (sisa === 0) {
          anyExpired = true;
        }
      }

      setTokenTimers(nextTimers);

      if (anyExpired) {
        onRefresh();
      }
    };

    updateTimers();
    const interval = window.setInterval(updateTimers, 1000);
    return () => window.clearInterval(interval);
  }, [tokenMeta, onRefresh]);

  // Countdown hanya untuk masa blokir key, diturunkan dari nilai server terbaru.
  useEffect(() => {
    const interval = window.setInterval(() => {
      setCountdown((current) => {
        const next = { ...current }
        for (const mhs of mahasiswa) {
          if (mhs.status !== 'TERKUNCI' || !mhs.sisa_blokir_detik || mhs.sisa_blokir_detik <= 0) {
            delete next[mhs.npm]
            continue
          }
          next[mhs.npm] = Math.max(0, (current[mhs.npm] ?? mhs.sisa_blokir_detik) - 1)
        }
        return next
      })
    }, 1000)
    return () => window.clearInterval(interval)
  }, [mahasiswa])

  const handleReset = async (npm: string, nama: string) => {
    const dikonfirmasi = await confirm({
      title: "Reset mahasiswa?",
      message: `Reset ${nama} (${npm}) ke status BELUM_MULAI? Semua data ujian akan dihapus dan sesi akan diinvalidasi.`,
      confirmLabel: "Ya, reset",
      cancelLabel: "Batal",
    });

    if (!dikonfirmasi) return;

    try {
      const response = await fetch("/api/admin/reset-mahasiswa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ npm }),
      });

      if (!response.ok) throw new Error("Gagal mereset mahasiswa");

      onRefresh();
    } catch (err) {
      console.error("[MonitorTable] Reset error:", err);
      alert("Gagal mereset mahasiswa. Coba lagi.");
    }
  };

  // Filter dan search
  const filtered = mahasiswa.filter((mhs) => {
    if (filter !== "semua" && mhs.status !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return mhs.npm.toLowerCase().includes(q) || mhs.nama.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <section className="monitor-table" aria-labelledby="monitor-title">
      <header className="monitor-table__header">
        <h2 id="monitor-title">Monitor Mahasiswa</h2>
        <div className="monitor-table__controls">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="monitor-table__filter"
            aria-label="Filter status"
          >
            <option value="semua">Semua Status</option>
            <option value="BELUM_MULAI">Belum Mulai</option>
            <option value="MENGERJAKAN">Mengerjakan</option>
            <option value="TERKUNCI">Terkunci</option>
            <option value="SELESAI">Selesai</option>
          </select>
          <input
            type="text"
            placeholder="Cari NPM atau nama..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="monitor-table__search"
            aria-label="Cari mahasiswa"
          />
        </div>
      </header>

      <div className="monitor-table__wrapper">
        <table className="monitor-table__table">
          <thead>
            <tr>
              <th>NPM</th>
              <th>Nama</th>
              <th>Status</th>
              <th>Pelanggaran</th>
              <th>Kode Bypass</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="monitor-table__empty">
                  Tidak ada mahasiswa ditemukan
                </td>
              </tr>
            ) : (
              filtered.map((mhs) => (
                <tr key={mhs.npm}>
                  <td>{mhs.npm}</td>
                  <td>{mhs.nama}</td>
                  <td>
                    <span className={`monitor-badge monitor-badge--${mhs.status.toLowerCase()}`}>
                      {mhs.status.replace("_", " ")}
                    </span>
                  </td>
                  <td>
                    {mhs.pelanggaran > 0 ? (
                      <span className="monitor-badge monitor-badge--pelanggaran">
                        {mhs.pelanggaran}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    {mhs.status === "TERKUNCI" && mhs.kode_bypass ? (() => {
                      const timer = tokenTimers[mhs.npm] ?? (() => {
                        const meta = tokenMeta[mhs.npm] ?? getStoredMeta()[mhs.npm];
                        if (meta && meta.kode === mhs.kode_bypass) {
                          const elapsed = Math.floor((Date.now() - meta.createdAt) / 1000);
                          const sisa = Math.max(0, 60 - elapsed);
                          return { sisa, persen: Math.round((sisa / 60) * 100) };
                        }
                        return { sisa: 60, persen: 100 };
                      })();
                      return (
                        <div className="monitor-kode">
                          <div className="monitor-kode__row">
                            <code className="monitor-kode__value">{mhs.kode_bypass}</code>
                            <span
                              className={`monitor-kode__timer-pill ${
                                timer.sisa <= 15
                                  ? "monitor-kode__timer-pill--danger"
                                  : timer.sisa <= 30
                                  ? "monitor-kode__timer-pill--warning"
                                  : ""
                              }`}
                              title="Sisa masa aktif kode sebelum direset"
                            >
                              {timer.sisa}s
                            </span>
                          </div>
                          <div
                            className="monitor-kode__bar-track"
                            role="progressbar"
                            aria-valuenow={timer.persen}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            title={`Sisa waktu token: ${timer.sisa}s (${timer.persen}%)`}
                          >
                            <div
                              className={`monitor-kode__bar-fill ${
                                timer.sisa <= 15
                                  ? "monitor-kode__bar-fill--danger"
                                  : timer.sisa <= 30
                                  ? "monitor-kode__bar-fill--warning"
                                  : ""
                              }`}
                              style={{ width: `${timer.persen}%` }}
                            />
                          </div>
                          {mhs.sisa_blokir_detik != null && mhs.sisa_blokir_detik > 0 && (
                            <span className="monitor-kode__countdown" aria-label="Sisa waktu pemblokiran kode">
                              Dapat mencoba lagi dalam {countdown[mhs.npm] ?? mhs.sisa_blokir_detik} detik
                            </span>
                          )}
                        </div>
                      );
                    })() : (
                      "—"
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="button button--small button--secondary"
                      onClick={() => handleReset(mhs.npm, mhs.nama)}
                    >
                      Reset
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

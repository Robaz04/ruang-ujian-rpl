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

export function MonitorTable({ mahasiswa, onRefresh }: MonitorTableProps) {
  const [filter, setFilter] = useState<string>("semua");
  const [search, setSearch] = useState("");
  const [countdown, setCountdown] = useState<Record<string, number>>({});
  const { confirm } = useModal();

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
                    {mhs.status === "TERKUNCI" && mhs.kode_bypass ? (
                      <div className="monitor-kode">
                        <code className="monitor-kode__value">{mhs.kode_bypass}</code>
                        {mhs.sisa_blokir_detik != null && mhs.sisa_blokir_detik > 0 && (
                          <span className="monitor-kode__countdown" aria-label="Sisa waktu pemblokiran kode">
                            Dapat mencoba lagi dalam {countdown[mhs.npm] ?? mhs.sisa_blokir_detik} detik
                          </span>
                        )}
                      </div>
                    ) : (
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

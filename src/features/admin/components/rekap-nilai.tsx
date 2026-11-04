"use client";

import { useState, useEffect } from "react";
import { AdminSidebar } from "./admin-sidebar";
import "../styles/rekap.css";

interface MahasiswaRekap {
  npm: string;
  nama: string;
  skor: number | null;
  jumlah_benar: number | null;
  jumlah_pelanggaran: number;
  mulai_at: string | null;
  selesai_at: string | null;
}

export function RekapNilai() {
  const [mahasiswa, setMahasiswa] = useState<MahasiswaRekap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch("/api/admin/rekap");
        if (!response.ok) throw new Error("Gagal memuat rekap nilai");
        const data = await response.json();
        setMahasiswa(data.mahasiswa ?? []);
      } catch (err) {
        console.error("[RekapNilai] Load error:", err);
        setError("Gagal memuat rekap nilai. Coba muat ulang halaman.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  const handleExport = () => {
    window.open("/api/admin/rekap?format=csv", "_blank");
  };

  const formatTimestamp = (ts: string | null) => {
    if (!ts) return "—";
    const date = new Date(ts);
    return date.toLocaleString("id-ID", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      <AdminSidebar />
      <main className="rekap-page">
        <header className="rekap-page__header">
          <div>
            <h1>Rekap Nilai</h1>
            <p>Daftar nilai mahasiswa yang telah menyelesaikan ujian</p>
          </div>
          <button
            type="button"
            className="button button--primary"
            onClick={handleExport}
            disabled={loading || mahasiswa.length === 0}
          >
            Export CSV
          </button>
        </header>

        {error && (
          <div className="rekap-page__error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rekap-table__wrapper" style={{ padding: "18px" }}>
            <div style={{ display: "grid", gap: "12px" }}>
              <div className="skeleton skeleton--text" style={{ height: "40px", width: "100%" }} />
              <div className="skeleton skeleton--text" style={{ height: "30px", width: "100%" }} />
              <div className="skeleton skeleton--text" style={{ height: "30px", width: "100%" }} />
              <div className="skeleton skeleton--text" style={{ height: "30px", width: "100%" }} />
            </div>
          </div>
        ) : mahasiswa.length === 0 ? (
        <div className="rekap-page__empty">
          Belum ada mahasiswa yang menyelesaikan ujian.
        </div>
      ) : (
        <div className="rekap-table__wrapper">
          <table className="rekap-table">
            <thead>
              <tr>
                <th>NPM</th>
                <th>Nama</th>
                <th>Skor</th>
                <th>Benar</th>
                <th>Pelanggaran</th>
                <th>Mulai</th>
                <th>Selesai</th>
              </tr>
            </thead>
            <tbody>
              {mahasiswa.map((mhs) => (
                <tr key={mhs.npm}>
                  <td>{mhs.npm}</td>
                  <td>{mhs.nama}</td>
                  <td className="rekap-table__skor">
                    {mhs.skor !== null ? mhs.skor : "—"}
                  </td>
                  <td>{mhs.jumlah_benar !== null ? mhs.jumlah_benar : "—"}</td>
                  <td>
                    {mhs.jumlah_pelanggaran > 0 ? (
                      <span className="rekap-badge rekap-badge--pelanggaran">
                        {mhs.jumlah_pelanggaran}
                      </span>
                    ) : (
                      "0"
                    )}
                  </td>
                  <td className="rekap-table__time">{formatTimestamp(mhs.mulai_at)}</td>
                  <td className="rekap-table__time">{formatTimestamp(mhs.selesai_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </main>
    </>
  );
}

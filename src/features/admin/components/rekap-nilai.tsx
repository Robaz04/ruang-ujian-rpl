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

type AdminIdentity = { display_name: string | null; code_name: string | null }

export function RekapNilai({ admin }: { admin: AdminIdentity }) {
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
      <AdminSidebar admin={admin} />
      <main className="rekap-page">
        <header className="rekap-page__header">
          <div>
            <h1>Rekap Nilai</h1>
            <p>Daftar nilai mahasiswa yang telah menyelesaikan ujian</p>
            <button
              type="button"
              className="button button--primary rekap-page__export"
              onClick={handleExport}
              disabled={loading || mahasiswa.length === 0}
            >
              Export CSV
            </button>
          </div>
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
        <>
          <p className="rekap-page__count">
            {mahasiswa.length} mahasiswa telah menyelesaikan ujian
          </p>
          <div className="rekap-table__wrapper">
            <table className="rekap-table">
              <thead>
                <tr>
                  <th>NPM</th>
                  <th>Nama</th>
                  <th className="rekap-table__num">Skor</th>
                  <th className="rekap-table__num">Benar</th>
                  <th className="rekap-table__num">Pelanggaran</th>
                  <th className="rekap-table__num">Mulai</th>
                  <th className="rekap-table__num">Selesai</th>
                </tr>
              </thead>
              <tbody>
                {mahasiswa.map((mhs) => (
                  <tr key={mhs.npm}>
                    <td className="rekap-table__npm">{mhs.npm}</td>
                    <td>{mhs.nama}</td>
                    <td className="rekap-table__skor rekap-table__num">
                      {mhs.skor !== null ? mhs.skor : "—"}
                    </td>
                    <td className="rekap-table__num">{mhs.jumlah_benar !== null ? mhs.jumlah_benar : "—"}</td>
                    <td className="rekap-table__num">
                      {mhs.jumlah_pelanggaran > 0 ? (
                        <span className="rekap-badge rekap-badge--pelanggaran">
                          {mhs.jumlah_pelanggaran}
                        </span>
                      ) : (
                        "0"
                      )}
                    </td>
                    <td className="rekap-table__time rekap-table__num">{formatTimestamp(mhs.mulai_at)}</td>
                    <td className="rekap-table__time rekap-table__num">{formatTimestamp(mhs.selesai_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      </main>
    </>
  );
}

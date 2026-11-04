'use client'
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'

type StatusData = {
  config: { status: string; waktu_berakhir: string | null; durasi_menit?: number }
  mhs: { nama: string; status_mhs: string }
  server_now: string
}

export function SelesaiScreen() {
  const [status, setStatus] = useState<StatusData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showHelp, setShowHelp] = useState(false)

  const cek = useCallback(async () => {
    try {
      const response = await fetch('/api/status', { cache: 'no-store' })
      if (!response.ok) return
      const data = await response.json() as StatusData
      setStatus(data)
    } catch {
      /* Biarkan tampilan menunggu; status tidak bocor. */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void cek(), 0)
    return () => window.clearTimeout(initialLoad)
  }, [cek])

  const sudahSelesai = status?.mhs.status_mhs === 'SELESAI'
  const ujianMasihBerjalan = status?.config.status === 'BERJALAN' && !sudahSelesai

  if (loading) {
    return (
      <main className="login-screen">
        <section className="login-panel" aria-live="polite">
          <header className="login-panel__header">
            <img alt="Logo Teknik Informatika Unpad" className="login-mark" src="/logo/ti_unpad.png" />
            <div className="skeleton skeleton--title" style={{ width: '60%', margin: '0 auto 8px' }} />
            <div className="skeleton skeleton--text" style={{ width: '40%', margin: '0 auto' }} />
          </header>
          <div style={{ display: 'grid', gap: '12px', margin: '24px 0' }}>
            <div className="skeleton skeleton--text" style={{ width: '90%', margin: '0 auto' }} />
            <div className="skeleton skeleton--text" style={{ width: '75%', margin: '0 auto' }} />
            <div className="skeleton skeleton--button" style={{ width: '100%', margin: '14px 0 0' }} />
          </div>
          <p className="login-panel__footer">Memverifikasi status ujian Anda…</p>
        </section>
      </main>
    )
  }

  // Kasus: Ujian masih berjalan (mahasiswa belum selesai atau terkunci)
  if (ujianMasihBerjalan) {
    return (
      <main className="login-screen">
        <section className="login-panel" aria-live="polite">
          <header className="login-panel__header">
            <img alt="Logo Teknik Informatika Unpad" className="login-mark" src="/logo/ti_unpad.png" />
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--warning)',
                background: 'rgba(138, 82, 0, 0.12)',
                border: '1px solid rgba(138, 82, 0, 0.25)',
                marginBottom: '12px',
              }}
            >
              ● Ujian Sedang Berjalan
            </span>
            <h1 style={{ fontSize: '24px', letterSpacing: '-0.02em' }}>Sesi Anda Masih Aktif</h1>
            {status?.mhs.nama && <p style={{ color: 'var(--ink-muted)', marginTop: '4px' }}>Mahasiswa: {status.mhs.nama}</p>}
          </header>

          <div
            style={{
              padding: '16px',
              borderRadius: '8px',
              background: 'rgba(180, 35, 24, 0.08)',
              border: '1px solid rgba(180, 35, 24, 0.2)',
              marginBottom: '20px',
              textAlign: 'center',
            }}
          >
            <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>
              Ujian Anda masih berjalan dan belum diselesaikan. Status sesi Anda saat ini <strong>{status?.mhs.status_mhs === 'TERKUNCI' ? 'Terkunci' : 'Aktif'}</strong> karena meninggalkan halaman ujian.
            </p>
            <p style={{ margin: '8px 0 0', fontSize: '13px', color: 'var(--ink-muted)' }}>
              Silakan kembali ke ruang ujian dan mintalah kode bypass kepada asisten pengawas jika sesi terkunci.
            </p>
          </div>

          <div style={{ display: 'grid', gap: '10px' }}>
            <Link
              href="/ujian"
              className="button button--primary"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
                background: 'var(--danger)',
                borderColor: 'var(--danger)',
              }}
            >
              Kembali ke Ruang Ujian →
            </Link>

            <button
              type="button"
              className="button button--secondary"
              onClick={() => setShowHelp((prev) => !prev)}
            >
              {showHelp ? 'Tutup Kontak Asisten' : 'Hubungi Asisten / Pengawas'}
            </button>

            <Link
              href="/"
              style={{
                textAlign: 'center',
                fontSize: '13px',
                color: 'var(--ink-muted)',
                marginTop: '6px',
                textDecoration: 'underline',
                textUnderlineOffset: '3px',
              }}
            >
              Ke Halaman Beranda
            </Link>
          </div>

          {showHelp && (
            <div
              style={{
                marginTop: '18px',
                padding: '14px 16px',
                borderRadius: '8px',
                background: 'var(--surface-muted)',
                border: '1px solid var(--border)',
                fontSize: '13px',
                lineHeight: 1.5,
              }}
            >
              <h4 style={{ margin: '0 0 6px', fontSize: '13px', fontWeight: 600 }}>Informasi Pengawas</h4>
              <p style={{ margin: '4px 0', color: 'var(--ink-muted)' }}>
                1. <strong>Di Ruangan Lab:</strong> Angkat tangan dan panggil pengawas di meja pengawas.
              </p>
              <p style={{ margin: '4px 0', color: 'var(--ink-muted)' }}>
                2. <strong>Bila Ujian Daring:</strong> Hubungi asisten melalui WhatsApp grup praktikum resmi.
              </p>
            </div>
          )}

          <p className="login-panel__footer">Praktikum Software Engineering 2026</p>
        </section>
      </main>
    )
  }

  // Kasus: Ujian selesai
  return (
    <main className="login-screen">
      <section className="login-panel" aria-live="polite">
        <header className="login-panel__header">
          <img alt="Logo Teknik Informatika Unpad" className="login-mark" src="/logo/ti_unpad.png" />
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--success)',
              background: 'rgba(23, 107, 69, 0.1)',
              border: '1px solid rgba(23, 107, 69, 0.25)',
              marginBottom: '12px',
            }}
          >
            ✓ Terkumpul & Difinalisasi
          </span>
          <h1 style={{ fontSize: '26px', letterSpacing: '-0.02em' }}>Ujian Telah Selesai</h1>
          {status?.mhs.nama && <p style={{ color: 'var(--ink-muted)', marginTop: '4px' }}>Terima kasih, <strong>{status.mhs.nama}</strong></p>}
        </header>

        <div
          style={{
            padding: '16px 18px',
            borderRadius: '10px',
            background: 'var(--surface-muted)',
            border: '1px solid var(--border)',
            marginBottom: '22px',
            fontSize: '14px',
            lineHeight: 1.55,
            color: 'var(--ink)',
          }}
        >
          <p style={{ margin: '0 0 8px', fontWeight: 600 }}>Status Perekaman Jawaban:</p>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '13px' }}>
            Seluruh jawaban yang Anda kirim telah berhasil diamankan di basis data. Nilai akhir akan diproses dan diumumkan oleh tim dosen serta asisten praktikum.
          </p>
        </div>

        <div style={{ display: 'grid', gap: '10px' }}>
          <Link
            href="/"
            className="button button--primary"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
            }}
          >
            ← Kembali ke Beranda
          </Link>
        </div>

        <p className="login-panel__footer">
          Ruang Ujian RPL &bull; Praktikum Software Engineering 2026
        </p>
      </section>
    </main>
  )
}

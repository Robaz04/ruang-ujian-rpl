'use client'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { supabaseBrowser } from '@/lib/supabase-browser'
import { useServerClock } from '@/features/ujian/use-server-clock'
import { AnimatedText } from '@/components/ui/animated-text'
import { ActionButton } from '@/components/ui/action-button'
import '../styles/session-invalid.css'

export type Status = {
  config: { status: string; waktu_berakhir: string | null; durasi_menit: number }
  mhs: { nama: string; status_mhs: string }
  server_now: string
}

interface WaitingRoomProps {
  initialStatus?: Status | null
}

const formatDurasi = (menit?: number | null) => {
  if (typeof menit !== 'number' || isNaN(menit) || menit <= 0) return '—'
  const jam = Math.floor(menit / 60)
  const sisaMenit = menit % 60
  if (jam === 0) return `${menit} menit`
  if (sisaMenit === 0) return `${jam} jam`
  return `${jam} jam ${sisaMenit} menit`
}

export function WaitingRoom({ initialStatus = null }: WaitingRoomProps) {
  const router = useRouter()
  const [status, setStatus] = useState<Status | null>(initialStatus)
  const [error, setError] = useState(false)
  const [sessionInvalid, setSessionInvalid] = useState(false)
  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/status', { cache: 'no-store' })
      if (response.status === 401) {
        setSessionInvalid(true)
        return
      }
      if (!response.ok) throw new Error('status')
      setStatus(await response.json() as Status)
      setError(false)
    } catch { setError(true) }
  }, [])
  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      if (!initialStatus) void refresh();
    }, 0);
    const fallback = window.setInterval(refresh, 10_000)
    const channel = supabaseBrowser.channel('waiting-room-config').on('postgres_changes', { event: '*', schema: 'public', table: 'config_ujian' }, () => void refresh()).subscribe()
    return () => { window.clearTimeout(initialLoad); window.clearInterval(fallback); void supabaseBrowser.removeChannel(channel) }
  }, [refresh, initialStatus])

  const { sisaMs } = useServerClock(
    status && status.config.status === 'BERJALAN' ? { server_now: status.server_now, waktu_berakhir: status.config.waktu_berakhir } : null,
    status?.config.status === 'BERJALAN',
    '/api/status',
    false,
  )

  const selesai = status?.mhs.status_mhs === 'SELESAI'
  const terkunci = status?.mhs.status_mhs === 'TERKUNCI'
  const berjalan = status?.config.status === 'BERJALAN'
  const bisaMulai = !selesai && !terkunci && berjalan

  const sisaTeks = sisaMs == null
    ? null
    : `${Math.floor(sisaMs / 60_000).toString().padStart(2, '0')}:${Math.floor((sisaMs % 60_000) / 1000).toString().padStart(2, '0')}`

  // Overlay logout paksa jika session invalid
  if (sessionInvalid) {
    return (
      <div className="session-invalid-overlay">
        <div className="session-invalid-overlay__content">
          <h2>Sesi Tidak Valid</h2>
          <p>Ada seseorang lain yang masuk menggunakan akun kamu. Kamu akan keluar dari sesi ini.</p>
          <button
            type="button"
            className="button button--primary"
            onClick={() => router.push('/login')}
          >
            Keluar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="landing">
      <main className="landing__main">
        <section aria-labelledby="landing-hero-title" className="landing__hero">
          <p className="landing__eyebrow">Praktikum Software Engineering 2026</p>
          <h1 id="landing-hero-title">
            <AnimatedText text="Selamat datang," className="inline-block" animationType="letters" />
            {status?.mhs.nama && (
              <motion.span
                className="landing__hero-name"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.6,
                  delay: 0.65,
                  ease: [0.25, 0.1, 0.25, 1] as const,
                }}
              >
                {status.mhs.nama}
              </motion.span>
            )}
          </h1>
          <p className="landing__lead">
            {status ? (
              selesai
                ? 'Kamu telah melaksanakan ujian ini, jika kamu tidak melakukannya, silakan kontak asisten.'
                : terkunci
                  ? 'Sesi ujian kamu terkunci karena meninggalkan halaman ujian. Klik tombol di bawah untuk kembali ke ruang ujian dan masukkan kode bypass.'
                  : 'Baca tata tertib di bawah, lalu masuk ke ruang ujian saat sesi dibuka oleh asisten praktikum.'
            ) : (
              'Memuat informasi sesi ujian Anda...'
            )}
          </p>
          <div className="landing__status-row" aria-live="polite">
            {status ? (
              <>
                {/* State: sudah selesai ujian */}
                {selesai && (
                  <div className="landing__info-box landing__info-box--selesai" role="status">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    Ujian kamu telah selesai dilaksanakan
                  </div>
                )}
                {/* State: terkunci */}
                {terkunci && !selesai && (
                  <div className="landing__info-box landing__info-box--terkunci" role="status">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    {berjalan
                      ? 'Sesi ujian kamu terkunci silakan hubungi asisten untuk membuka kembali sesi ujian'
                      : 'Sesi ujian kamu terkunci karena meninggalkan halaman ujian'}
                  </div>
                )}
                {/* State: ujian sedang berjalan & boleh masuk */}
                {bisaMulai && (
                  <div className="landing__info-box landing__info-box--berjalan" role="status">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    Ujian sedang berlangsung
                    {sisaTeks !== null && (
                      <span className="landing__info-box-countdown">
                        — sisa <strong>{sisaTeks}</strong>
                      </span>
                    )}
                  </div>
                )}
                {/* State: tidak ada ujian */}
                {!selesai && !terkunci && !berjalan && (
                  <div className="landing__info-box landing__info-box--tunggu" role="status">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    Saat ini tidak ada ujian yang sedang berlangsung
                  </div>
                )}
              </>
            ) : (
              <div className="skeleton skeleton--badge" />
            )}
          </div>
          {bisaMulai && (
            <ActionButton
              href="/ujian"
              label="Masuk Ruang Ujian"
              direction="right"
              className="landing__cta"
            />
          )}
          {terkunci && berjalan && (
            <ActionButton
              href="/ujian"
              label="Masuk Ruang Ujian (Terkunci)"
              direction="right"
              variant="danger"
              className="landing__cta"
            />
          )}
          {error && <p className="login-form__error" role="status">Status ujian belum dapat dimuat. Sistem mencoba kembali secara otomatis.</p>}
        </section>

        <section aria-labelledby="landing-info-title" className="landing__cards">
          <h2 id="landing-info-title" className="sr-only">Informasi ujian</h2>
          <article className="landing__card">
            <h3>Status Ujian</h3>
            {status ? (
              <>
                <p>{status.config.status === 'BERJALAN' ? 'Ujian sedang berjalan' : status.config.status === 'SELESAI' ? 'Tidak ada ujian saat ini' : 'Menunggu sesi dibuka'}</p>
                <span className="landing__card-meta">Status mengikuti ada sesi ujian atau tidak</span>
              </>
            ) : (
              <>
                <div className="skeleton skeleton--text" style={{ width: '80%', height: '18px', margin: '14px 0 8px' }} />
                <div className="skeleton skeleton--text" style={{ width: '50%' }} />
              </>
            )}
          </article>
          <article className="landing__card">
            <h3>Durasi</h3>
            {status ? (
              <>
                <p>{formatDurasi(status.config.durasi_menit)}</p>
                <span className="landing__card-meta">Waktu dihitung sejak ujian dimulai</span>
              </>
            ) : (
              <>
                <div className="skeleton skeleton--text" style={{ width: '60%', height: '18px', margin: '14px 0 8px' }} />
                <div className="skeleton skeleton--text" style={{ width: '70%' }} />
              </>
            )}
          </article>
          <article className="landing__card">
            <h3>Status Anda</h3>
            {status ? (
              <>
                <p>{selesai ? 'Sudah mengumpulkan' : terkunci ? 'Terkunci oleh asisten' : berjalan ? 'Belum mengumpulkan' : 'Belum mulai'}</p>
                <span className="landing__card-meta">{`Terdaftar sebagai ${status.mhs.nama}`}</span>
              </>
            ) : (
              <>
                <div className="skeleton skeleton--text" style={{ width: '75%', height: '18px', margin: '14px 0 8px' }} />
                <div className="skeleton skeleton--text" style={{ width: '65%' }} />
              </>
            )}
          </article>
        </section>

        <section aria-labelledby="landing-rules-title" className="landing__rules">
          <h2 id="landing-rules-title">Tata Tertib Ujian</h2>
          <ol>
            <li>Gunakan device yang sama selama ujian berlangsung.</li>
            <li>Jangan berpindah tab, meminimalkan, atau menutup halaman ujian, sesi akan terkunci.</li>
            <li>Sesi ujian dimulai ketika asisten menekan tombol mulai.</li>
            <li>Jika terlambat mengerjakan ujian, waktu tetap berjalan otomatis sejak asisten memulai sesi ujian.</li>
            <li>Saat waktu habis, jawaban dikumpulkan otomatis oleh sistem.</li>
            <li>Jika terkunci, segera hubungi asisten.</li>
          </ol>
        </section>
      </main>

      <footer className="landing__footer">
        <span className="landing__footer-brand">Ruang Ujian RPL</span>
        <span className="landing__footer-text">Praktikum Software Engineering 2026</span>
        <span className="landing__footer-logos">
          <img alt="Logo Teknik Informatika Unpad" className="landing__footer-logo" src="/logo/ti_unpad.png" />
          <img alt="Logo Universitas Padjadjaran" className="landing__footer-logo" src="/logo/unpad.svg" />
        </span>
      </footer>
    </div>
  )
}

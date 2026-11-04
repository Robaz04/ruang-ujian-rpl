'use client'
import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabaseBrowser } from '@/lib/supabase-browser'
import { useServerClock } from '@/features/ujian/use-server-clock'
import '../styles/session-invalid.css'

type Status = {
  config: { status: string; waktu_berakhir: string | null; durasi_menit: number }
  mhs: { nama: string; status_mhs: string }
  server_now: string
}

const formatDurasi = (menit?: number | null) => {
  if (typeof menit !== 'number' || isNaN(menit) || menit <= 0) return '—'
  const jam = Math.floor(menit / 60)
  const sisaMenit = menit % 60
  if (jam === 0) return `${menit} menit`
  if (sisaMenit === 0) return `${jam} jam`
  return `${jam} jam ${sisaMenit} menit`
}

export function WaitingRoom() {
  const router = useRouter()
  const [status, setStatus] = useState<Status | null>(null)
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
    const initialLoad = window.setTimeout(() => void refresh(), 0)
    const fallback = window.setInterval(refresh, 7_000)
    const channel = supabaseBrowser.channel('waiting-room-config').on('postgres_changes', { event: '*', schema: 'public', table: 'config_ujian' }, () => void refresh()).subscribe()
    return () => { window.clearTimeout(initialLoad); window.clearInterval(fallback); void supabaseBrowser.removeChannel(channel) }
  }, [refresh])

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
            Selamat datang,
            {status ? (
              <span className="landing__hero-name">{status.mhs.nama}</span>
            ) : (
              <span className="skeleton skeleton--title" style={{ display: 'inline-block', width: '220px', height: '36px', verticalAlign: 'middle', marginLeft: '12px' }} />
            )}
          </h1>
          <p className="landing__lead">
            {status ? (
              selesai
                ? 'Anda telah melaksanakan ujian ini, jika Anda tidak melakukannya, silakan kontak administrator.'
                : terkunci
                  ? 'Sesi ujian Anda terkunci karena meninggalkan halaman ujian. Klik tombol di bawah untuk kembali ke ruang ujian dan masukkan kode bypass.'
                  : 'Baca tata tertib di bawah, lalu masuk ke ruang ujian saat sesi dibuka oleh asisten praktikum.'
            ) : (
              'Memuat informasi sesi ujian Anda...'
            )}
          </p>
          <div className="landing__status-row" aria-live="polite">
            {status ? (
              <>
                <span className={`landing__badge landing__badge--${berjalan ? 'jalan' : selesai ? 'selesai' : 'tunggu'}`}>
                  {selesai ? 'Selesai' : terkunci ? 'Terkunci' : berjalan ? 'Sedang Berlangsung' : 'Belum Dimulai'}
                </span>
                {berjalan && sisaTeks !== null && (
                  <span className="landing__countdown" role="timer" aria-label={`Sisa waktu ${sisaTeks}`}>
                    Sisa waktu <strong>{sisaTeks}</strong>
                  </span>
                )}
              </>
            ) : (
              <div className="skeleton skeleton--badge" />
            )}
          </div>
          {bisaMulai && (
            <a className="button button--primary landing__cta" href="/ujian">
              Masuk Ruang Ujian
              <span aria-hidden="true">→</span>
            </a>
          )}
          {terkunci && berjalan && (
            <a className="button button--primary landing__cta" href="/ujian" style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }}>
              Masuk Ruang Ujian (Terkunci)
              <span aria-hidden="true">→</span>
            </a>
          )}
          {status && !selesai && !berjalan && (
            <p className="landing__locked">Ujian akan aktif setelah asisten menekan tombol mulai di dashboard admin.</p>
          )}
          {error && <p className="login-form__error" role="status">Status ujian belum dapat dimuat. Sistem mencoba kembali secara otomatis.</p>}
        </section>

        <section aria-labelledby="landing-info-title" className="landing__cards">
          <h2 id="landing-info-title" className="sr-only">Informasi ujian</h2>
          <article className="landing__card">
            <h3>Status Ujian</h3>
            {status ? (
              <>
                <p>{status.config.status === 'BERJALAN' ? 'Sesi ujian sedang berlangsung' : status.config.status === 'SELESAI' ? 'Sesi ujian telah berakhir' : 'Menunggu sesi dibuka'}</p>
                <span className="landing__card-meta">Sinkron otomatis dengan server</span>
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
                <p>{selesai ? 'Sudah mengumpulkan' : terkunci ? 'Terkunci oleh pengawas' : berjalan ? 'Belum mengumpulkan' : 'Belum mulai'}</p>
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
            <li>Gunakan peramban yang sama selama ujian berlangsung.</li>
            <li>Jangan berpindah tab, meminimalkan, atau menutup halaman ujian — sesi akan terkunci.</li>
            <li>Jawaban tersimpan otomatis setiap 20 detik; tetap tunggu indikator “Tersimpan” sebelum menutup.</li>
            <li>Saat waktu habis, jawaban dikumpulkan otomatis oleh sistem.</li>
            <li>Jika terkunci, segera hubungi pengawas ruangan.</li>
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

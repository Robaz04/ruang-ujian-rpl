'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useServerClock } from '@/features/ujian/use-server-clock'
import { useAutosave } from '@/features/ujian/use-autosave'
import { useModal } from '@/features/modal/components/modal-provider'
import { useAntiCurang } from '@/features/ujian/hooks/use-anti-curang'
import { OverlayTerkunci } from './overlay-terkunci'
import '../styles/anti-curang.css'
import '../../waiting-room/styles/session-invalid.css'

type SoalTampil = { id: string; pertanyaan: string; pilihan: { id: string; teks: string }[] }
type DataMulai = {
  status: 'MENGERJAKAN' | 'TERKUNCI'
  soal?: SoalTampil[]
  jawaban?: Record<string, string>
  ditandai?: string[]
  waktu_berakhir?: string | null
  server_now: string
}
type Fase = 'memuat' | 'terkunci' | 'mengerjakan' | 'selesai' | 'tidak-berjalan'

const HURUF = ['A', 'B', 'C', 'D', 'E', 'F']
const formatSisa = (ms: number) => {
  const totalDetik = Math.ceil(ms / 1000)
  const menit = Math.floor(totalDetik / 60)
  const detik = totalDetik % 60
  return `${String(menit).padStart(2, '0')}:${String(detik).padStart(2, '0')}`
}

export function UjianScreen() {
  const router = useRouter()
  const [fase, setFase] = useState<Fase>('memuat')
  const [soal, setSoal] = useState<SoalTampil[]>([])
  const [jawaban, setJawaban] = useState<Record<string, string>>({})
  const [ditandai, setDitandai] = useState<string[]>([])
  const [waktuBerakhir, setWaktuBerakhir] = useState<string | null>(null)
  const [serverNow, setServerNow] = useState<string | null>(null)
  const [indeks, setIndeks] = useState(0)
  const [errorMuat, setErrorMuat] = useState(false)
  const [pesanWaktuHabis, setPesanWaktuHabis] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [terkunciLokal, setTerkunciLokal] = useState(false)
  const [errorKunci, setErrorKunci] = useState<string | null>(null)
  const [sisaBlokir, setSisaBlokir] = useState<number | undefined>(undefined)
  const [sessionInvalid, setSessionInvalid] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const { confirm } = useModal()

  const muat = useCallback(async () => {
    setErrorMuat(false)
    try {
      const response = await fetch('/api/ujian/mulai', { method: 'POST' })
      if (response.status === 401) {
        setSessionInvalid(true)
        return
      }
      if (!response.ok) {
        const errorData = await response.json() as { error?: string }
        if (response.status === 409 && errorData.error === 'UJIAN_SELESAI') {
          router.replace('/selesai')
          return
        }
        if (response.status === 409 && errorData.error === 'UJIAN_TIDAK_BERJALAN') {
          setFase('tidak-berjalan')
          return
        }
        throw new Error(String(response.status))
      }
      const data = await response.json() as DataMulai
      if (data.status === 'TERKUNCI') {
        setFase('terkunci')
        return
      }
      setSoal(data.soal ?? [])
      setJawaban(data.jawaban ?? {})
      setDitandai(data.ditandai ?? [])
      setWaktuBerakhir(data.waktu_berakhir ?? null)
      setServerNow(data.server_now)
      setFase('mengerjakan')
    } catch { setErrorMuat(true) }
  }, [router])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void muat(), 0)
    return () => window.clearTimeout(initialLoad)
  }, [muat])

  const snapshot = useMemo(() => ({ jawaban, ditandai }), [jawaban, ditandai])
  const { state: saveState, flush } = useAutosave(snapshot, fase === 'mengerjakan')
  const { sisaMs } = useServerClock(
    fase === 'mengerjakan' && serverNow ? { server_now: serverNow, waktu_berakhir: waktuBerakhir } : null,
    fase === 'mengerjakan',
    '/api/status',
    true,
  )

  const kirim = useCallback(async (otomatis: boolean) => {
    if (submitting) return
    setSubmitting(true)
    await flush()
    try {
      const response = await fetch('/api/ujian/submit', { method: 'POST' })
      if (!response.ok) throw new Error(String(response.status))
      setPesanWaktuHabis(otomatis)
      setFase('selesai')
      router.replace('/selesai')
    } catch {
      setSubmitting(false)
      setPesanWaktuHabis(false)
      setErrorMuat(true)
    }
  }, [submitting, flush, router])

  // Auto-submit saat waktu habis (PRD: server tetap penentu akhir).
  useEffect(() => {
    if (fase !== 'mengerjakan' || sisaMs === null || sisaMs > 0) return
    const autoSubmit = window.setTimeout(() => void kirim(true), 0)
    return () => window.clearTimeout(autoSubmit)
  }, [fase, sisaMs, kirim])

  const pilihJawaban = useCallback((idSoal: string, idOpsi: string) => {
    setJawaban((current) => ({ ...current, [idSoal]: idOpsi }))
  }, [router])
  const toggleFlag = useCallback(() => {
    const aktif = soal[indeks]
    if (!aktif) return
    setDitandai((current) => current.includes(aktif.id) ? current.filter((id) => id !== aktif.id) : [...current, aktif.id])
  }, [soal, indeks])
  const lanjut = useCallback(() => setIndeks((i) => Math.min(i + 1, soal.length - 1)), [soal.length])
  const mundur = useCallback(() => setIndeks((i) => Math.max(i - 1, 0)), [])

  const submitManual = useCallback(async () => {
    const belumDijawab = soal.filter((s) => !jawaban[s.id]).length
    const dikonfirmasi = await confirm({
      title: 'Akhiri ujian?',
      message: belumDijawab > 0
        ? `Masih ada ${belumDijawab} soal belum dijawab. Jawaban belum lengkap, yakin ingin mengakhiri ujian?`
        : 'Semua soal sudah dijawab. Yakin ingin mengakhiri ujian?',
      confirmLabel: 'Ya, akhiri',
    })
    if (!dikonfirmasi) return
    void kirim(false)
  }, [soal, jawaban, kirim, confirm])

  const handleLock = useCallback(async () => {
    // Sembunyikan soal seketika sebelum operasi jaringan.
    setTerkunciLokal(true)
    setSoal([])

    const body = JSON.stringify(snapshot)
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const response = await fetch('/api/ujian/kunci', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        })
        if (response.status === 401) {
          setSessionInvalid(true)
          return
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return
      } catch (err) {
        console.error(`[UjianScreen] Lock request attempt ${attempt + 1} failed:`, err)
        if (attempt < 2) await new Promise((resolve) => window.setTimeout(resolve, 500 * 2 ** attempt))
      }
    }
    // Tetap terkunci lokal; minta mahasiswa menghubungi pengawas jika server tidak terjangkau.
  }, [snapshot])

  const handleUnlock = useCallback(async (kode: string) => {
    setErrorKunci(null)
    setSisaBlokir(undefined)

    try {
      const response = await fetch('/api/ujian/buka', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kode }),
      })

      const data = await response.json()

      if (!response.ok) {
        if (data.error === 'BLOKIR') {
          setErrorKunci(data.message)
          setSisaBlokir(data.sisaDetik)
          // Countdown blokir
          const interval = setInterval(() => {
            setSisaBlokir((prev) => {
              if (!prev || prev <= 1) {
                clearInterval(interval)
                return undefined
              }
              return prev - 1
            })
          }, 1000)
          return
        }
        setErrorKunci(data.message || 'Kode salah. Silakan coba lagi.')
        return
      }

      // Berhasil: restore soal dan status
      setSoal(data.soal ?? [])
      setJawaban(data.jawaban ?? {})
      setDitandai(data.flagged ?? data.ditandai ?? [])
      setTerkunciLokal(false)
      setFase('mengerjakan')
      setErrorKunci(null)
      setSisaBlokir(undefined)
    } catch (err) {
      console.error('[UjianScreen] Gagal memanggil /buka:', err)
      setErrorKunci('Gagal menghubungi server. Coba lagi.')
    }
  }, [router])

  // Hook anti-curang: trigger lock saat blur/visibility/pagehide
  useAntiCurang({
    enabled: fase === 'mengerjakan' && !terkunciLokal,
    onLock: handleLock,
  })

  // Render overlay session invalid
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

  if (fase === 'memuat') {
    return (
      <main className="login-screen">
        <section className="login-panel" aria-live="polite">
          <header className="login-panel__header">
            <img alt="Logo Teknik Informatika Unpad" className="login-mark" src="/logo/ti_unpad.png" />
            <h1>Ruang Ujian RPL</h1>
          </header>
          <div style={{ display: 'grid', gap: '10px', margin: '20px 0' }}>
            <div className="skeleton skeleton--text" style={{ height: '18px', width: '75%', margin: '0 auto' }} />
            <div className="skeleton skeleton--text" style={{ height: '14px', width: '50%', margin: '0 auto' }} />
          </div>
          <p className="waiting-room__state" role="status">Memuat soal ujian…</p>
          {errorMuat && (
            <p className="login-form__error" role="alert" style={{ marginTop: '14px' }}>
              Gagal memuat ujian. <button type="button" className="login-form__help" onClick={() => void muat()}>Coba lagi</button>
            </p>
          )}
        </section>
      </main>
    )
  }
  if (fase === 'tidak-berjalan') {
    return (
      <main className="login-screen">
        <section className="login-panel" aria-live="polite">
          <header className="login-panel__header">
            <img alt="Logo Teknik Informatika Unpad" className="login-mark" src="/logo/ti_unpad.png" />
            <h1>Tidak Ada Ujian Saat Ini</h1>
          </header>
          <p className="waiting-room__state" role="status">
            Apabila kamu memiliki jadwal ujian sekarang, silakan hubungi asisten.
          </p>
          <div style={{ display: 'grid', gap: '10px', marginTop: '22px' }}>
            <button type="button" className="button button--secondary" onClick={() => setShowHelp((prev) => !prev)}>
              {showHelp ? 'Tutup Info Asisten' : 'Hubungi Asisten'}
            </button>
            {showHelp && (
              <div className="overlay-terkunci__help-box">
                <h4>Bantuan Asisten</h4>
                <p>Hubungi asisten praktikum melalui grup WhatsApp resmi atau sampaikan kendala kepada pengawas ruangan.</p>
                <p className="overlay-terkunci__help-note">Sertakan nama lengkap dan NPM.</p>
              </div>
            )}
            <Link href="/" className="button button--primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
              ← Kembali ke Home
            </Link>
          </div>
        </section>
      </main>
    )
  }
  if (fase === 'terkunci' || terkunciLokal) {
    return <OverlayTerkunci onUnlock={handleUnlock} error={errorKunci} sisaDetik={sisaBlokir} />
  }
  if (fase === 'selesai') {
    return (
      <main className="login-screen">
        <section className="login-panel" aria-live="polite">
          <header className="login-panel__header">
            <img alt="Logo Teknik Informatika Unpad" className="login-mark" src="/logo/ti_unpad.png" />
            <h1>Ujian Selesai</h1>
          </header>
          <p className="waiting-room__state" role="status">{pesanWaktuHabis ? 'Waktu ujian telah habis, jawaban Anda disimpan otomatis' : 'Selamat, ujian Anda telah selesai'}</p>
        </section>
      </main>
    )
  }

  const aktif = soal[indeks]
  const sisaTeks = sisaMs === null ? '—:—' : formatSisa(sisaMs)
  const belumDijawab = soal.filter((s) => !jawaban[s.id]).length

  return (
    <main className="ujian-screen" onContextMenu={(event) => event.preventDefault()}>
      <header className="ujian-topbar">
        <div className="ujian-topbar__left">
          <div className="ujian-brand">Ruang Ujian RPL</div>
          <div className="ujian-timer" role="timer" aria-live="off">{sisaTeks}</div>
        </div>
        <div className="ujian-save" role="status">
          {saveState === 'menyimpan' && 'Menyimpan…'}
          {saveState === 'tersimpan' && 'Tersimpan'}
          {saveState === 'gagal' && 'Belum tersimpan'}
        </div>
      </header>
      <div className="ujian-layout">
        <section className="ujian-soal" aria-labelledby="ujian-soal-judul">
          <header className="ujian-soal__header">
            <h1 id="ujian-soal-judul">Soal {indeks + 1} dari {soal.length}</h1>
            <button type="button" className={ditandai.includes(aktif.id) ? 'ujian-flag ujian-flag--aktif' : 'ujian-flag'} onClick={toggleFlag} aria-pressed={ditandai.includes(aktif.id)}>
              {ditandai.includes(aktif.id) ? '★ Ditandai' : '☆ Tandai'}
            </button>
          </header>
          <p className="ujian-pertanyaan">{aktif.pertanyaan}</p>
          <ol className="ujian-pilihan">
            {aktif.pilihan.map((pilihan, i) => {
              const huruf = HURUF[i] ?? String(i + 1)
              const dipilih = jawaban[aktif.id] === pilihan.id
              return (
                <li key={pilihan.id}>
                  <button type="button" className={dipilih ? 'ujian-opsi ujian-opsi--dipilih' : 'ujian-opsi'} onClick={() => pilihJawaban(aktif.id, pilihan.id)} aria-pressed={dipilih}>
                    <span className="ujian-opsi__huruf">{huruf}</span>
                    <span className="ujian-opsi__teks">{pilihan.teks}</span>
                  </button>
                </li>
              )
            })}
          </ol>
          <nav className="ujian-nav" aria-label="Navigasi soal">
            <button type="button" className="button button--secondary" onClick={mundur} disabled={indeks === 0}>Sebelumnya</button>
            <button type="button" className="button button--secondary" onClick={lanjut} disabled={indeks === soal.length - 1}>Berikutnya</button>
          </nav>
        </section>
        <aside className="ujian-panel" aria-label="Panel ujian">
          <h2>Navigasi Soal</h2>
          <ol className="ujian-grid">
            {soal.map((s, i) => {
              const dipilih = Boolean(jawaban[s.id])
              const ditandaiSoal = ditandai.includes(s.id)
              const cls = ['ujian-grid__item']
              if (i === indeks) cls.push('ujian-grid__item--aktif')
              if (ditandaiSoal) cls.push('ujian-grid__item--flag')
              if (dipilih) cls.push('ujian-grid__item--jawab')
              return <li key={s.id}><button type="button" className={cls.join(' ')} onClick={() => setIndeks(i)} aria-label={`Soal ${i + 1}${ditandaiSoal ? ', ditandai' : ''}${dipilih ? ', terjawab' : ''}`}>{i + 1}</button></li>
            })}
          </ol>
          <dl className="ujian-ringkas">
            <div><dt>Terjawab</dt><dd>{soal.length - belumDijawab}/{soal.length}</dd></div>
            <div><dt>Ditandai</dt><dd>{ditandai.length}</dd></div>
          </dl>
          <button type="button" className="button button--primary ujian-submit" onClick={submitManual} disabled={submitting}>
            {submitting ? 'Mengirim…' : 'Akhiri Ujian'}
          </button>
        </aside>
      </div>
    </main>
  )
}

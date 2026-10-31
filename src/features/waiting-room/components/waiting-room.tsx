'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase-browser'
type Status = { config: { status: string; waktu_berakhir: string | null }; mhs: { nama: string; status_mhs: string }; server_now: string }
export function WaitingRoom() {
  const [status, setStatus] = useState<Status | null>(null)
  const [error, setError] = useState(false)
  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/status', { cache: 'no-store' })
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

  const selesai = status?.mhs.status_mhs === 'SELESAI'
  const terkunci = status?.mhs.status_mhs === 'TERKUNCI'
  const berjalan = status?.config.status === 'BERJALAN'
  return (
    <main className="login-screen">
      <section aria-labelledby="waiting-title" className="login-panel">
        <header className="login-panel__header">
          <div aria-hidden="true" className="login-mark">R</div>
          <h1 id="waiting-title">{status ? `Selamat datang, ${status.mhs.nama}` : 'Ruang Ujian RPL'}</h1>
          <p>{selesai ? 'Anda telah melaksanakan ujian ini, jika Anda tidak melakukannya, silakan kontak administrator' : 'Ruang ujian mahasiswa.'}</p>
        </header>
        {error && <p className="login-form__error" role="status">Status ujian belum dapat dimuat. Sistem mencoba kembali secara otomatis.</p>}
        {!selesai && <p className="waiting-room__state" role="status">{status ? (berjalan ? 'Ujian sedang berlangsung.' : 'Ujian Belum Dimulai') : 'Memuat status ujian…'}</p>}
        {!selesai && !terkunci && berjalan && (
          <a className="button button--primary waiting-button" href="/ujian">Mulai Ujian</a>
        )}
        {terkunci && !selesai && <p className="waiting-room__state" role="status">Anda meninggalkan halaman ujian. Minta kunci kepada pengawas untuk melanjutkan</p>}
        <p className="login-panel__footer">Status ujian: {status?.config.status ?? 'Belum tersedia'}</p>
      </section>
    </main>
  )
}

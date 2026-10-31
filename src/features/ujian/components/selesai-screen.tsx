'use client'
import { useCallback, useEffect, useState } from 'react'

type StatusMhs = { mhs: { status_mhs: string } }

export function SelesaiScreen() {
  const [selesai, setSelesai] = useState(false)
  const cek = useCallback(async () => {
    try {
      const response = await fetch('/api/status', { cache: 'no-store' })
      if (!response.ok) return
      const data = await response.json() as StatusMhs
      if (data.mhs.status_mhs === 'SELESAI') setSelesai(true)
    } catch { /* Biarkan tampilan menunggu; status tidak bocor. */ }
  }, [])
  useEffect(() => {
    const initialLoad = window.setTimeout(() => void cek(), 0)
    return () => window.clearTimeout(initialLoad)
  }, [cek])

  return (
    <main className="login-screen">
      <section className="login-panel" aria-live="polite">
        <header className="login-panel__header">
          <img alt="Logo Teknik Informatika Unpad" className="login-mark" src="/logo/ti_unpad.png" />
          <h1>Ujian Selesai</h1>
        </header>
        {selesai
          ? <p className="waiting-room__state" role="status">Selamat, ujian Anda telah selesai</p>
          : <p className="waiting-room__state" role="status">Memuat status ujian…</p>}
        <p className="login-panel__footer">Terima kasih telah mengikuti ujian.</p>
      </section>
    </main>
  )
}

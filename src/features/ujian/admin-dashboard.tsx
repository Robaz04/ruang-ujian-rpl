'use client'
import { useCallback, useEffect, useState } from 'react'
import { useServerClock } from '@/features/ujian/use-server-clock'
import { useModal } from '@/features/modal/components/modal-provider'
import { MonitorTable } from '@/features/admin/components/monitor-table'
import { AdminSidebar } from '@/features/admin/components/admin-sidebar'

interface Mahasiswa {
  npm: string;
  nama: string;
  status: string;
  pelanggaran: number;
  kode_bypass?: string;
  sisa_blokir_detik?: number | null;
}

type Monitor = {
  config: { status: string; waktu_berakhir: string | null };
  server_now: string;
  summary: Record<string, number>;
  mahasiswa: Mahasiswa[];
}
interface AdminProfile {
  username: string
  display_name: string | null
  code_name: string | null
  must_change_password: boolean
}

export function AdminDashboard({ admin }: { admin: AdminProfile }) {
  const [monitor, setMonitor] = useState<Monitor | null>(null)
  const [duration, setDuration] = useState(60)
  const [custom, setCustom] = useState(5)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { sisaMs, sync: syncClock } = useServerClock(monitor ? { status: monitor.config.status, server_now: monitor.server_now, waktu_berakhir: monitor.config.waktu_berakhir } : null, true, '/api/admin/monitor', false)
  const { confirm, alert } = useModal()
  useEffect(() => {
    if (!admin.must_change_password) return
    void alert({
      title: 'Ganti password awal',
      message: 'Silakan ganti password Anda segera untuk menjaga keamanan akun. Anda bisa melakukannya sekarang atau nanti.',
      actionLabel: 'Ganti Password',
      actionHref: '/admin/ganti-password',
      okLabel: 'Nanti',
    })
  }, [admin.must_change_password, alert])

  async function stopUjian() {
    const dikonfirmasi = await confirm({
      title: 'Hentikan ujian?',
      message: 'Ujian akan dihentikan dan jawaban semua mahasiswa aktif difinalisasi. Tindakan ini tidak dapat dibatalkan.',
      confirmLabel: 'Ya, hentikan',
      cancelLabel: 'Batal',
    })
    if (!dikonfirmasi) return
    void action('/api/admin/stop')
  }
  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/monitor', { cache: 'no-store' })
      if (!response.ok) throw new Error('Gagal memuat status ujian.')
      setMonitor(await response.json() as Monitor)
      setError('')
    } catch { setError('Status ujian belum dapat dimuat. Coba muat ulang.') }
  }, [])
  useEffect(() => {
    const initialLoad = window.setTimeout(() => void refresh(), 0)
    const id = window.setInterval(refresh, 3000)
    return () => { window.clearTimeout(initialLoad); window.clearInterval(id) }
  }, [refresh])
  useEffect(() => {
    if (monitor?.config.status !== 'BERJALAN' || sisaMs !== 0) return
    const stopAtDeadline = window.setTimeout(() => { void refresh(); void syncClock() }, 0)
    return () => window.clearTimeout(stopAtDeadline)
  }, [monitor?.config.status, sisaMs, refresh, syncClock])
  async function action(endpoint: string, body?: object) {
    setBusy(true); setError('')
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      if (!response.ok) throw new Error('Aksi tidak dapat dilakukan. Periksa status ujian dan coba lagi.')
      await refresh()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Terjadi kesalahan.') }
    finally { setBusy(false) }
  }
  const sisa = sisaMs == null ? '—' : `${Math.floor(sisaMs / 60_000).toString().padStart(2, '0')}:${Math.floor((sisaMs % 60_000) / 1000).toString().padStart(2, '0')}`
  const statusLabels: Record<string, string> = {
    BELUM_MULAI: 'Belum mulai',
    MENGERJAKAN: 'Mengerjakan',
    TERKUNCI: 'Terkunci',
    SELESAI: 'Selesai',
  }
  return (
    <>
      <AdminSidebar admin={admin} />
      <main className="admin-dashboard">
        <header className="admin-dashboard__header">
          <div>
            <h1>Dashboard ujian</h1>
            <p>Kontrol siklus ujian Ruang Ujian RPL.</p>
          </div>
        </header>
        {error && <p className="admin-dashboard__error" role="alert">{error}</p>}
        <section aria-label="Kontrol ujian" className="dashboard-controls">
          <div className="dashboard-controls__status">
            <span>Status</span>
            <strong>
              {monitor ? (
                <span className="dashboard-status" data-status={monitor.config.status}>
                  {monitor.config.status.replace('_', ' ')}
                </span>
              ) : (
                <span className="skeleton skeleton--badge" style={{ display: 'inline-block', height: '24px', width: '100px', verticalAlign: 'middle' }} />
              )}
            </strong>
            <span>Sisa waktu</span>
            <strong className="dashboard-time">{sisa}</strong>
          </div>
          <div className="dashboard-actions">
            <div className="dashboard-actions__group">
              <span className="dashboard-actions__group-label">Mulai ujian</span>
              <div className="dashboard-actions__row">
                <label htmlFor="exam-duration">Durasi (menit)</label>
                <input id="exam-duration" min={1} onChange={(event) => setDuration(Number(event.target.value))} type="number" value={duration} />
                <button className="button button--primary" disabled={busy || monitor?.config.status === 'BERJALAN' || !Number.isInteger(duration) || duration < 1} onClick={() => void action('/api/admin/start', { durasi_menit: duration })} type="button">Mulai ujian</button>
              </div>
            </div>
            <div className="dashboard-actions__group">
              <span className="dashboard-actions__group-label">Perpanjang waktu</span>
              <div className="dashboard-actions__row">
                <button className="button button--secondary" disabled={busy || monitor?.config.status !== 'BERJALAN'} onClick={() => void action('/api/admin/extend', { menit: 5 })} type="button">Tambah 5 menit</button>
                <button className="button button--secondary" disabled={busy || monitor?.config.status !== 'BERJALAN'} onClick={() => void action('/api/admin/extend', { menit: 10 })} type="button">Tambah 10 menit</button>
                <label htmlFor="extend-minutes">Tambahan (menit)</label>
                <input id="extend-minutes" min={1} onChange={(event) => setCustom(Number(event.target.value))} type="number" value={custom} />
                <button className="button button--secondary" disabled={busy || monitor?.config.status !== 'BERJALAN' || !Number.isInteger(custom) || custom < 1} onClick={() => void action('/api/admin/extend', { menit: custom })} type="button">Tambah waktu</button>
              </div>
            </div>
            <button className="button button--danger dashboard-actions__stop" disabled={busy || monitor?.config.status !== 'BERJALAN'} onClick={() => void stopUjian()} type="button">Hentikan ujian</button>
          </div>
        </section>
        <section aria-labelledby="counts-title" className="dashboard-counts">
          <h2 id="counts-title">Jumlah mahasiswa per status</h2>
          <dl>
            {['BELUM_MULAI', 'MENGERJAKAN', 'TERKUNCI', 'SELESAI'].map((key) => (
              <div key={key}>
                <dt>{statusLabels[key] ?? key}</dt>
                <dd>
                  {monitor?.summary ? (
                    monitor.summary[key] ?? 0
                  ) : (
                    <span className="skeleton skeleton--text" style={{ width: '40px', height: '24px', margin: '4px 0 0' }} />
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        {monitor && monitor.mahasiswa ? (
          <MonitorTable mahasiswa={monitor.mahasiswa} onRefresh={refresh} />
        ) : (
          <section className="dashboard-counts" style={{ marginTop: '24px' }}>
            <div style={{ display: 'grid', gap: '14px', padding: '16px 0' }}>
              <div className="skeleton skeleton--text" style={{ height: '36px', width: '100%' }} />
              <div className="skeleton skeleton--text" style={{ height: '24px', width: '100%' }} />
              <div className="skeleton skeleton--text" style={{ height: '24px', width: '100%' }} />
            </div>
          </section>
        )}
      </main>
    </>
  )
}

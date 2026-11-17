'use client'

import { type FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LoginWebGLBackground } from '@/features/auth/components/login-webgl-background'

export function ChangeAdminPasswordForm() {
  const router = useRouter()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaved(false)
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password baru tidak sama.')
      return
    }
    if (newPassword.length < 8) {
      setError('Password baru minimal 8 karakter.')
      return
    }

    setBusy(true)
    try {
      const response = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) {
        setError(result.error === 'INVALID_CURRENT_PASSWORD' ? 'Password saat ini salah.' : 'Password belum dapat diubah. Coba lagi.')
        return
      }
      setSaved(true)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      window.setTimeout(() => {
        router.replace('/admin/dashboard')
        router.refresh()
      }, 900)
    } catch {
      setError('Koneksi bermasalah. Periksa internet lalu coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="admin-password-page">
      <LoginWebGLBackground />
      <section className="admin-password-panel" aria-labelledby="admin-password-title">
        <a className="admin-password-back" href="/admin/dashboard">← Kembali ke dashboard</a>
        <h1 id="admin-password-title">Ganti Password</h1>
        <p>Gunakan password baru minimal 8 karakter.</p>
        <form className="login-form" onSubmit={submit}>
          <div className="login-form__field">
            <label htmlFor="admin-current-password">Password saat ini</label>
            <input autoComplete="current-password" id="admin-current-password" required type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
          </div>
          <div className="login-form__field">
            <label htmlFor="admin-new-password">Password baru</label>
            <input autoComplete="new-password" id="admin-new-password" minLength={8} required type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
          </div>
          <div className="login-form__field">
            <label htmlFor="admin-confirm-password">Konfirmasi password baru</label>
            <input autoComplete="new-password" id="admin-confirm-password" minLength={8} required type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
          </div>
          {error && <p className="login-form__error" role="alert">{error}</p>}
          {saved && <p className="admin-password-success" role="status">Password berhasil diganti.</p>}
          <button className="button button--primary" disabled={busy} type="submit">{busy ? 'Menyimpan…' : 'Simpan password baru'}</button>
        </form>
      </section>
    </main>
  )
}


import { requireAdmin, requireMahasiswa } from '@/server/auth'
import { cekDeadline, waktuServer } from '@/server/ujian'
import { redirect } from 'next/navigation'
import { WaitingRoom, type Status } from '@/features/waiting-room/components/waiting-room'

export default async function Home() {
  const [admin, mahasiswa] = await Promise.all([requireAdmin(), requireMahasiswa()])

  if (admin) {
    redirect('/admin/dashboard')
  }

  if (!mahasiswa) {
    redirect('/login')
  }

  const now = await waktuServer()
  const config = await cekDeadline(new Date(now))

  const initialStatus: Status = {
    config: {
      status: config.status,
      waktu_berakhir: config.waktu_berakhir,
      durasi_menit: config.durasi_menit,
    },
    mhs: {
      nama: mahasiswa.nama,
      status_mhs: mahasiswa.status_mhs,
    },
    server_now: now,
  }

  return <WaitingRoom initialStatus={initialStatus} />
}

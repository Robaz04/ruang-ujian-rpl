import type { Metadata } from 'next'
import { SelesaiScreen } from '@/features/ujian/components/selesai-screen'

export const metadata: Metadata = { title: 'Selesai | Ruang Ujian RPL', description: 'Halaman selesai ujian.' }

export default function SelesaiPage() {
  return <SelesaiScreen />
}

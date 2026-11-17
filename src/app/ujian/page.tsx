import type { Metadata } from 'next'
import { UjianScreen } from '@/features/ujian/components/ujian-screen'

export const metadata: Metadata = { title: 'Ujian | Ruang Ujian RPL', description: 'Halaman pengerjaan ujian.' }

export default function UjianPage() {
  return <UjianScreen />
}

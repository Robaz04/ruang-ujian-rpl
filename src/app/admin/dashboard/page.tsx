import { redirect } from 'next/navigation'
import { requireAdmin } from '@/server/auth'
import { AdminDashboard } from '@/features/ujian/admin-dashboard'
export default async function AdminDashboardPage() {
  const admin = await requireAdmin()
  if (!admin) redirect('/admin/login')
  return <AdminDashboard admin={admin} />
}

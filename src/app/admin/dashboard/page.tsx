import { redirect } from 'next/navigation'
import { requireAdmin } from '@/server/auth'
import { AdminDashboard } from '@/features/ujian/admin-dashboard'
export default async function AdminDashboardPage() {
  if (!await requireAdmin()) redirect('/admin/login')
  return <AdminDashboard />
}

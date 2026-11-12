import { redirect } from 'next/navigation'
import { requireAdmin } from '@/server/auth'
import { ChangeAdminPasswordForm } from '@/features/auth/components/change-admin-password-form'

export default async function ChangeAdminPasswordPage() {
  if (!await requireAdmin()) redirect('/admin/login')
  return <ChangeAdminPasswordForm />
}


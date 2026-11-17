import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin, requireMahasiswa } from "@/server/auth";
import { AdminLoginScreen } from "@/features/auth/components/admin-login-screen";

export const metadata: Metadata = {
  title: "Masuk Admin | Quiz RPL 2026",
  description: "Masuk ke panel administrasi Ruang Ujian RPL.",
};

export default async function AdminLoginPage() {
  const [admin, mahasiswa] = await Promise.all([requireAdmin(), requireMahasiswa()]);

  if (admin) {
    redirect("/admin/dashboard");
  }

  if (mahasiswa) {
    redirect("/");
  }

  return <AdminLoginScreen />;
}

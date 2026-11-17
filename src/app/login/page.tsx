import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin, requireMahasiswa } from "@/server/auth";
import { StudentLoginScreen } from "@/features/auth/components/student-login-screen";

export const metadata: Metadata = {
  title: "Masuk | Quiz RPL 2026",
  description: "Masuk ke Ruang Ujian RPL untuk mengikuti ujian.",
};

export default async function LoginPage() {
  const [admin, mahasiswa] = await Promise.all([requireAdmin(), requireMahasiswa()]);

  if (admin) {
    redirect("/admin/dashboard");
  }

  if (mahasiswa) {
    redirect("/");
  }

  return <StudentLoginScreen />;
}

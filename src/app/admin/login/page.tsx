import type { Metadata } from "next";
import { AdminLoginScreen } from "@/features/auth/components/admin-login-screen";

export const metadata: Metadata = {
  title: "Masuk Admin | Quiz RPL 2026",
  description: "Masuk ke panel administrasi Ruang Ujian RPL.",
};

export default function AdminLoginPage() {
  return <AdminLoginScreen />;
}

import type { Metadata } from "next";
import { StudentLoginScreen } from "@/features/auth/components/student-login-screen";

export const metadata: Metadata = {
  title: "Masuk | Quiz RPL 2026",
  description: "Masuk ke Ruang Ujian RPL untuk mengikuti ujian.",
};

export default function LoginPage() {
  return <StudentLoginScreen />;
}

import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/auth";
import { RekapNilai } from "@/features/admin/components/rekap-nilai";

export default async function RekapPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/admin/login");

  return <RekapNilai admin={admin} />;
}

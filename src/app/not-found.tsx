import { NotFound } from "@/features/404/components/page-404";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "404 - Halaman Tidak Ditemukan | Ruang Ujian RPL",
  description: "Halaman yang kamu cari tidak ditemukan.",
};

export default function NotFoundPage() {
  return <NotFound />;
}


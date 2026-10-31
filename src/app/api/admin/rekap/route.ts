import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth";
import { db } from "@/server/db";

function escapeCSV(value: string | number | null): string {
  if (value === null) return "";
  const str = String(value);
  
  // Escape formula injection: awali =+-@ dengan '
  if (/^[=+\-@]/.test(str)) {
    return `'${str}`;
  }
  
  // Quote jika ada koma, newline, atau quote
  if (str.includes(",") || str.includes("\n") || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  
  return str;
}

export async function GET(request: Request) {
  if (!(await requireAdmin()))
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") || "json";

  // Ambil semua mahasiswa SELESAI dengan skor
  const { data: mahasiswaList, error: fetchErr } = await db
    .from("mahasiswa")
    .select("npm, nama, status_mhs, skor, jumlah_benar, jumlah_pelanggaran, mulai_at, selesai_at")
    .order("npm");

  if (fetchErr) {
    console.error("[/api/admin/rekap] Fetch error:", fetchErr);
    return NextResponse.json({ error: "Gagal memuat data" }, { status: 500 });
  }

  // Filter hanya SELESAI
  const selesai = (mahasiswaList ?? []).filter((m) => m.status_mhs === "SELESAI");

  if (format === "csv") {
    const headers = [
      "NPM",
      "Nama",
      "Skor",
      "Jumlah Benar",
      "Jumlah Pelanggaran",
      "Waktu Mulai",
      "Waktu Selesai",
    ];

    const rows = selesai.map((m) => [
      escapeCSV(m.npm),
      escapeCSV(m.nama),
      escapeCSV(m.skor),
      escapeCSV(m.jumlah_benar),
      escapeCSV(m.jumlah_pelanggaran ?? 0),
      escapeCSV(m.mulai_at),
      escapeCSV(m.selesai_at),
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="rekap-nilai.csv"',
      },
    });
  }

  // JSON format
  return NextResponse.json({
    mahasiswa: selesai.map((m) => ({
      npm: m.npm,
      nama: m.nama,
      skor: m.skor,
      jumlah_benar: m.jumlah_benar,
      jumlah_pelanggaran: m.jumlah_pelanggaran ?? 0,
      mulai_at: m.mulai_at,
      selesai_at: m.selesai_at,
    })),
  });
}

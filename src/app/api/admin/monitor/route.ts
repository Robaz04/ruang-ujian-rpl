import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth";
import { db } from "@/server/db";
import { cekDeadline, waktuServer } from "@/server/ujian";
import { kodeSaatIni } from "@/server/kunci";

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  if (!(await requireAdmin()))
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401, ...noStore });

  const now = await waktuServer();
  const config = await cekDeadline(new Date(now));

  // Ambil semua mahasiswa
  const { data: mahasiswaList, error: fetchErr } = await db
    .from("mahasiswa")
    .select("npm, nama, status_mhs, jumlah_pelanggaran, blokir_kunci_sampai")
    .order("npm");

  if (fetchErr) {
    console.error("[/api/admin/monitor] Fetch error:", fetchErr);
    return NextResponse.json({ error: "Gagal memuat data" }, { status: 500, ...noStore });
  }

  // Hitung summary per status
  const summary = {
    BELUM_MULAI: 0,
    MENGERJAKAN: 0,
    TERKUNCI: 0,
    SELESAI: 0,
  };

  const list = (mahasiswaList ?? []).map((mhs) => {
    const status = mhs.status_mhs as keyof typeof summary;
    summary[status] = (summary[status] ?? 0) + 1;

    const base = {
      npm: mhs.npm,
      nama: mhs.nama,
      status: mhs.status_mhs,
      pelanggaran: mhs.jumlah_pelanggaran ?? 0,
    };

    // Hanya untuk TERKUNCI: tambahkan kode bypass dan sisa blokir
    if (mhs.status_mhs === "TERKUNCI") {
      const kode = kodeSaatIni(mhs.npm, Date.now());
      let sisaBlokir: number | null = null;

      if (mhs.blokir_kunci_sampai) {
        const blokirMs = new Date(mhs.blokir_kunci_sampai).getTime();
        const nowMs = Date.now();
        if (nowMs < blokirMs) {
          sisaBlokir = Math.ceil((blokirMs - nowMs) / 1000);
        }
      }

      return {
        ...base,
        kode_bypass: kode,
        sisa_blokir_detik: sisaBlokir,
      };
    }

    return base;
  });

  return NextResponse.json(
    {
      config: {
        status: config.status,
        waktu_berakhir: config.waktu_berakhir,
      },
      server_now: now,
      summary,
      mahasiswa: list,
    },
    noStore
  );
}

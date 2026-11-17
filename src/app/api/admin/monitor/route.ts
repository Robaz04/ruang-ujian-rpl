import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth";
import { db } from "@/server/db";
import { cekDeadline, waktuServer } from "@/server/ujian";
import { kodeSaatIni } from "@/server/kunci";

const noStore = { headers: { "Cache-Control": "no-store" } };

export const maxDuration = 30;

export async function GET() {
  if (!(await requireAdmin()))
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401, ...noStore });

  const now = await waktuServer();
  const config = await cekDeadline(new Date(now));

  // Ambil daftar mahasiswa/status, counter pelanggaran, dan waktu blokir.
  const { data: mahasiswaList, error: fetchErr } = await db.from('mahasiswa')
    .select('npm, nama, status_mhs, jumlah_pelanggaran, blokir_kunci_sampai')
    .order('npm')

  if (fetchErr) {
    console.error('[/api/admin/monitor] Fetch error:', fetchErr)
    return NextResponse.json({ error: 'Gagal memuat data' }, { status: 500, ...noStore })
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
    if (status in summary) summary[status] += 1;

    const base = {
      npm: mhs.npm,
      nama: mhs.nama,
      status: mhs.status_mhs,
      pelanggaran: mhs.jumlah_pelanggaran ?? 0,
    };
    if (mhs.status_mhs !== 'TERKUNCI') return base;

    const lockUntil = mhs.blokir_kunci_sampai ? Date.parse(mhs.blokir_kunci_sampai) : 0;
    const serverNowMs = Date.parse(now);
    const remaining = lockUntil > serverNowMs ? Math.ceil((lockUntil - serverNowMs) / 1000) : null;
    return { ...base, kode_bypass: kodeSaatIni(mhs.npm, serverNowMs, mhs.jumlah_pelanggaran ?? 0), sisa_blokir_detik: remaining };
  });

  return NextResponse.json(
    {
      config: { status: config.status, waktu_berakhir: config.waktu_berakhir },
      server_now: now,
      summary,
      mahasiswa: list,
    },
    noStore,
  )
}

import { NextResponse } from "next/server";
import { requireMahasiswa } from "@/server/auth";
import { db } from "@/server/db";
import { z } from "zod";

const bodySchema = z.object({
  jawaban: z.record(z.string(), z.string()).optional(),
});

export async function POST(request: Request) {
  const mhs = await requireMahasiswa();
  if (!mhs) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  // Parse body (jawaban terakhir opsional)
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const { jawaban } = bodySchema.parse(body);

  // Ambil data mahasiswa saat ini
  const { data: current, error: fetchErr } = await db
    .from("mahasiswa")
    .select("status_mhs, npm, jawaban, jumlah_pelanggaran")
    .eq("npm", mhs.npm)
    .single();

  if (fetchErr || !current) {
    return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
  }

  // Hanya transisi MENGERJAKAN → TERKUNCI yang menambah counter
  if (current.status_mhs !== "MENGERJAKAN") {
    // Request beruntun tidak menghitung ganda
    return NextResponse.json({ status: current.status_mhs });
  }

  // Simpan jawaban terakhir jika ada
  const jawabanFinal = jawaban ?? current.jawaban ?? {};

  // Update status ke TERKUNCI + increment jumlah_pelanggaran
  const { error: updateErr } = await db
    .from("mahasiswa")
    .update({
      status_mhs: "TERKUNCI",
      jumlah_pelanggaran: (current.jumlah_pelanggaran ?? 0) + 1,
      jawaban: jawabanFinal,
    })
    .eq("npm", mhs.npm)
    .eq("status_mhs", "MENGERJAKAN"); // Conditional update

  if (updateErr) {
    console.error("[/api/ujian/kunci] Update error:", updateErr);
    return NextResponse.json({ error: "Gagal mengunci" }, { status: 500 });
  }

  // Tulis log pelanggaran
  const { error: logErr } = await db.from("log_pelanggaran").insert({
    npm: mhs.npm,
    jenis: "BLUR_TAB",
    keterangan: "Mahasiswa berpindah tab atau blur",
  });

  if (logErr) {
    console.error("[/api/ujian/kunci] Log error:", logErr);
  }

  return NextResponse.json({ status: "TERKUNCI" });
}

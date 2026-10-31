import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth";
import { db } from "@/server/db";
import { z } from "zod";

const bodySchema = z.object({
  npm: z.string().min(1),
});

export async function POST(request: Request) {
  if (!(await requireAdmin()))
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  // Parse body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }

  const { npm } = parsed.data;

  // Reset mahasiswa: hapus skor, seed, counter, session_token
  // Status → BELUM_MULAI
  const { error: updateErr } = await db
    .from("mahasiswa")
    .update({
      status_mhs: "BELUM_MULAI",
      skor: null,
      jumlah_benar: null,
      seed: null,
      mulai_at: null,
      selesai_at: null,
      jumlah_pelanggaran: 0,
      gagal_kunci: 0,
      blokir_kunci_sampai: null,
      session_token: null,
    })
    .eq("npm", npm);

  if (updateErr) {
    console.error("[/api/admin/reset-mahasiswa] Update error:", updateErr);
    return NextResponse.json({ error: "Gagal mereset mahasiswa" }, { status: 500 });
  }

  // Hapus jawaban dari tabel jawaban_mhs
  const { error: deleteErr } = await db
    .from("jawaban_mhs")
    .delete()
    .eq("npm", npm);

  if (deleteErr) {
    console.error("[/api/admin/reset-mahasiswa] Delete jawaban error:", deleteErr);
    // Non-fatal, lanjutkan
  }

  return NextResponse.json({ success: true });
}

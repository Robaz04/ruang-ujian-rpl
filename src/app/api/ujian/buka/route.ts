import { NextResponse } from "next/server";
import { requireMahasiswa } from "@/server/auth";
import { db } from "@/server/db";
import { verifikasi } from "@/server/kunci";
import { soalUntuk } from "@/server/acak";
import { z } from "zod";

const bodySchema = z.object({
  kode: z.string().length(6),
});

const BLOKIR_DETIK = 60;
const MAX_GAGAL = 5;

export async function POST(request: Request) {
  const mhs = await requireMahasiswa();
  if (!mhs) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  // Parse body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }
  const { kode } = bodySchema.parse(body);

  // Ambil data mahasiswa
  const { data: current, error: fetchErr } = await db
    .from("mahasiswa")
    .select("*")
    .eq("npm", mhs.npm)
    .single();

  if (fetchErr || !current) {
    return NextResponse.json({ error: "Data tidak ditemukan" }, { status: 404 });
  }

  // Cek apakah sedang diblokir
  if (current.blokir_kunci_sampai) {
    const blokirSampai = new Date(current.blokir_kunci_sampai).getTime();
    const now = Date.now();
    if (now < blokirSampai) {
      const sisaDetik = Math.ceil((blokirSampai - now) / 1000);
      return NextResponse.json(
        {
          error: "BLOKIR",
          message: `Terlalu banyak percobaan salah. Coba lagi dalam ${sisaDetik} detik.`,
          sisaDetik,
        },
        { status: 429 }
      );
    }
  }

  // Verifikasi kode
  const valid = verifikasi(mhs.npm, kode);

  if (!valid) {
    // Salah: increment gagal_kunci
    const gagalBaru = (current.gagal_kunci ?? 0) + 1;
    const update: {
      gagal_kunci: number;
      blokir_kunci_sampai?: string;
    } = {
      gagal_kunci: gagalBaru,
    };

    // Log kunci salah
    await db.from("log_pelanggaran").insert({
      npm: mhs.npm,
      jenis: "KUNCI_SALAH",
      keterangan: `Kode salah (percobaan ${gagalBaru})`,
    });

    // Blokir setelah 5 kali gagal
    if (gagalBaru >= MAX_GAGAL) {
      const blokirSampai = new Date(Date.now() + BLOKIR_DETIK * 1000).toISOString();
      update.blokir_kunci_sampai = blokirSampai;
      update.gagal_kunci = 0; // Reset counter setelah blokir

      await db
        .from("mahasiswa")
        .update(update)
        .eq("npm", mhs.npm);

      return NextResponse.json(
        {
          error: "BLOKIR",
          message: `Terlalu banyak percobaan salah. Coba lagi dalam ${BLOKIR_DETIK} detik.`,
          sisaDetik: BLOKIR_DETIK,
        },
        { status: 429 }
      );
    }

    await db
      .from("mahasiswa")
      .update(update)
      .eq("npm", mhs.npm);

    return NextResponse.json(
      {
        error: "KODE_SALAH",
        message: "Kode salah. Silakan coba lagi.",
        percobaan: gagalBaru,
      },
      { status: 400 }
    );
  }

  // Kode benar: reset counter, ubah status ke MENGERJAKAN
  const { error: updateErr } = await db
    .from("mahasiswa")
    .update({
      status_mhs: "MENGERJAKAN",
      gagal_kunci: 0,
      blokir_kunci_sampai: null,
    })
    .eq("npm", mhs.npm);

  if (updateErr) {
    console.error("[/api/ujian/buka] Update error:", updateErr);
    return NextResponse.json({ error: "Gagal membuka ujian" }, { status: 500 });
  }

  // Kirim soal seperti /mulai (dengan seed yang sama)
  if (!current.seed) {
    return NextResponse.json({ error: "Seed tidak ditemukan" }, { status: 500 });
  }

  const soal = soalUntuk(current.seed);

  return NextResponse.json(
    {
      status: "MENGERJAKAN",
      soal,
      jawaban: current.jawaban ?? {},
      flagged: current.flagged ?? [],
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}

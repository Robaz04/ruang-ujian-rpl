import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const WINDOW_DETIK = 60; // 1 menit (60 detik)
const PANJANG_KODE = 6;

function getSecret(): string {
  const secret = process.env.BYPASS_SECRET;
  if (!secret) {
    throw new Error("BYPASS_SECRET tidak ditemukan di environment");
  }
  return secret;
}

/**
 * Hitung nomor window waktu untuk timestamp tertentu.
 * Window 0 dimulai dari epoch Unix.
 */
function hitungWindow(timestampMs: number): number {
  return Math.floor(timestampMs / 1000 / WINDOW_DETIK);
}

/**
 * Generate kode bypass 6 digit untuk NPM, window, dan nomor counter/pelanggaran tertentu.
 */
function kodeBypass(npm: string, window: number, counter: number = 0): string {
  const secret = getSecret();
  const data = `${npm}-${window}-${counter}`;
  const hmac = createHmac("sha256", secret);
  hmac.update(data);
  const hash = hmac.digest("hex");

  // Ambil 6 digit dari hash (mod 1000000 untuk dapat 6 digit)
  const num = parseInt(hash.slice(0, 8), 16) % 1000000;
  return num.toString().padStart(PANJANG_KODE, "0");
}

/**
 * Dapatkan kode bypass untuk NPM saat ini (window sekarang dan counter pelanggaran).
 */
export function kodeSaatIni(
  npm: string,
  nowMs: number = Date.now(),
  counter: number = 0
): string {
  const window = hitungWindow(nowMs);
  return kodeBypass(npm, window, counter);
}

/**
 * Verifikasi kode yang diinput user terhadap window waktu dan counter pelanggaran.
 * Terima kode di window sekarang atau window sebelumnya (grace period).
 */
export function verifikasi(
  npm: string,
  inputKode: string,
  nowMs: number = Date.now(),
  counter: number = 0
): boolean {
  // Validasi format input
  if (typeof inputKode !== "string") return false;
  if (inputKode.length !== PANJANG_KODE) return false;
  if (!/^\d{6}$/.test(inputKode)) return false;

  const windowSekarang = hitungWindow(nowMs);

  // Cek window sekarang
  const kodeSekarang = kodeBypass(npm, windowSekarang, counter);
  if (timingSafeEqualString(kodeSekarang, inputKode)) {
    return true;
  }

  // Cek window sebelumnya (grace period)
  const kodeSebelumnya = kodeBypass(npm, windowSekarang - 1, counter);
  if (timingSafeEqualString(kodeSebelumnya, inputKode)) {
    return true;
  }

  return false;
}

/**
 * Timing-safe string comparison menggunakan timingSafeEqual dari crypto.
 */
function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return timingSafeEqual(bufA, bufB);
}

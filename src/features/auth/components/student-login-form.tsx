"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { loginMahasiswaSchema } from "@/types/login";

type LoginError = "INVALID_CREDENTIALS" | "LOGIN_BLOCKED" | "INTERNAL_ERROR" | "NETWORK_ERROR";
type LoginResponse = { ok?: true; error?: LoginError };

const ERROR_COPY: Record<LoginError, string> = {
  INVALID_CREDENTIALS: "NPM atau password salah. Periksa kembali data Anda.",
  LOGIN_BLOCKED: "Terlalu banyak percobaan. Silakan tunggu 60 detik sebelum mencoba lagi.",
  INTERNAL_ERROR: "Login belum dapat diproses. Coba lagi beberapa saat.",
  NETWORK_ERROR: "Koneksi bermasalah. Periksa internet Anda lalu coba lagi.",
};

export function StudentLoginForm() {
  const router = useRouter();
  const [npm, setNpm] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = loginMahasiswaSchema.safeParse({ npm, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa kembali data login Anda.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = (await response.json()) as LoginResponse;
      if (!response.ok) {
        const errorCode = body.error && body.error in ERROR_COPY ? body.error : "INTERNAL_ERROR";
        setError(ERROR_COPY[errorCode]);
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError(ERROR_COPY.NETWORK_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit} noValidate>
      <div className="login-form__field">
        <label htmlFor="login-npm">NPM</label>
        <input autoComplete="username" id="login-npm" inputMode="numeric" maxLength={50} name="npm" onChange={(event) => setNpm(event.target.value)} placeholder="Masukkan NPM" required value={npm} />
      </div>
      <div className="login-form__field">
        <label htmlFor="login-password">Password</label>
        <input autoComplete="current-password" id="login-password" name="password" onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan password" required type="password" value={password} />
      </div>
      <div aria-atomic="true" aria-live="polite" className="login-form__message">
        {error && <p className="login-form__error" role="alert">{error}</p>}
      </div>
      <button className="button button--primary login-form__submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? <><span aria-hidden="true" className="button__spinner" /> Memeriksa login...</> : "Masuk"}
      </button>
      <a className="login-form__help" href="https://wa.me/6281212341234" rel="noreferrer" target="_blank">
        Hubungi asisten <span className="sr-only">(membuka WhatsApp di tab baru)</span>
      </a>
    </form>
  );
}

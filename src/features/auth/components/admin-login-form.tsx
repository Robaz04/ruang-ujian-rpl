"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

const adminLoginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi.").max(50),
  password: z.string().min(1, "Password wajib diisi.").max(200),
});

type LoginError = "INVALID_CREDENTIALS" | "LOGIN_BLOCKED" | "INTERNAL_ERROR" | "NETWORK_ERROR";
type LoginResponse = { ok?: true; error?: LoginError };

const ERROR_COPY: Record<LoginError, string> = {
  INVALID_CREDENTIALS: "Username atau password salah. Periksa kembali data Anda.",
  LOGIN_BLOCKED: "Terlalu banyak percobaan. Silakan tunggu 60 detik sebelum mencoba lagi.",
  INTERNAL_ERROR: "Login belum dapat diproses. Coba lagi beberapa saat.",
  NETWORK_ERROR: "Koneksi bermasalah. Periksa internet Anda lalu coba lagi.",
};

export function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = adminLoginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Periksa kembali data login Anda.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/admin/login", {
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
      router.replace("/admin");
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
        <label htmlFor="admin-login-username">Username</label>
        <input autoComplete="username" id="admin-login-username" maxLength={50} name="username" onChange={(event) => setUsername(event.target.value)} placeholder="Masukkan username" required value={username} />
      </div>
      <div className="login-form__field">
        <label htmlFor="admin-login-password">Password</label>
        <input autoComplete="current-password" id="admin-login-password" name="password" onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan password" required type="password" value={password} />
      </div>
      <div aria-atomic="true" aria-live="polite" className="login-form__message">
        {error && <p className="login-form__error" role="alert">{error}</p>}
      </div>
      <button className="button button--primary login-form__submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? <><span aria-hidden="true" className="button__spinner" /> Memeriksa login...</> : "Masuk"}
      </button>
    </form>
  );
}

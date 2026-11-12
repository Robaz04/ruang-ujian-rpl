"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { loginAdminSchema } from "@/types/login";

type LoginError = "INVALID_CREDENTIALS" | "LOGIN_BLOCKED" | "INTERNAL_ERROR" | "NETWORK_ERROR";
type LoginResponse = { ok?: true; admin?: { must_change_password: boolean }; error?: LoginError };

const ERROR_COPY: Record<LoginError, string> = {
  INVALID_CREDENTIALS: "Username atau password salah. Periksa kembali data Anda.",
  LOGIN_BLOCKED: "Terlalu banyak percobaan. Silakan tunggu 60 detik sebelum mencoba lagi.",
  INTERNAL_ERROR: "Login belum dapat diproses. Coba lagi beberapa saat.",
  NETWORK_ERROR: "Koneksi bermasalah. Periksa internet Anda lalu coba lagi.",
};

function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 24 24" width="18">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.7" />
      {hidden && <path d="m4 4 16 16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />}
    </svg>
  );
}

export function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [lihatPassword, setLihatPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = loginAdminSchema.safeParse({ username, password });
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
      router.replace("/admin/dashboard");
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
        <div className="login-form__password">
          <input autoComplete="current-password" id="admin-login-password" name="password" onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan password" required type={lihatPassword ? "text" : "password"} value={password} />
          <button aria-label={lihatPassword ? "Sembunyikan password" : "Tampilkan password"} aria-pressed={lihatPassword} className="login-form__eye" onClick={() => setLihatPassword((nilai) => !nilai)} type="button">
            <EyeIcon hidden={lihatPassword} />
          </button>
        </div>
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

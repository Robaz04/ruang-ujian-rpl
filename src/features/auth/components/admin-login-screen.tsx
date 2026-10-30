import { AdminLoginForm } from "@/features/auth/components/admin-login-form";
import { LoginWebGLBackground } from "@/features/auth/components/login-webgl-background";

export function AdminLoginScreen() {
  return (
    <main className="login-screen">
      <LoginWebGLBackground />
      <section aria-labelledby="admin-login-title" className="login-panel">
        <header className="login-panel__header">
          <div aria-hidden="true" className="login-mark">R</div>
          <h1 id="admin-login-title">Quiz RPL 2026</h1>
          <p>Masuk ke dashboard asisten praktikum.</p>
        </header>
        <AdminLoginForm />
      </section>
      <footer className="login-screen__footer">Ruang Ujian RPL <span aria-hidden="true">·</span> Ujian yang tertib dan terfokus</footer>
    </main>
  );
}

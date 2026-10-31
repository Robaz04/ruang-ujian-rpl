import { AdminLoginForm } from "@/features/auth/components/admin-login-form";
import { LoginWebGLBackground } from "@/features/auth/components/login-webgl-background";

export function AdminLoginScreen() {
  return (
    <main className="login-screen">
      <LoginWebGLBackground />
      <section aria-labelledby="admin-login-title" className="login-panel">
        <header className="login-panel__header">
          <img alt="Logo Teknik Informatika Unpad" className="login-mark" src="/logo/ti_unpad.png" />
          <h1 id="admin-login-title">Quiz RPL 2026</h1>
          <p>Masuk ke dashboard asisten praktikum.</p>
        </header>
        <AdminLoginForm />
      </section>
      <footer className="login-screen__footer">Praktikum Software Engineering 2026</footer>
    </main>
  );
}

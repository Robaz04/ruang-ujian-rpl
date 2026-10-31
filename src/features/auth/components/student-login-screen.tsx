import { LoginWebGLBackground } from "@/features/auth/components/login-webgl-background";
import { StudentLoginForm } from "@/features/auth/components/student-login-form";

export function StudentLoginScreen() {
  return (
    <main className="login-screen">
      <LoginWebGLBackground />
      <section aria-labelledby="login-title" className="login-panel">
        <header className="login-panel__header">
          <img alt="Logo Teknik Informatika Unpad" className="login-mark" src="/logo/ti_unpad.png" />
          <h1 id="login-title">Quiz RPL 2026</h1>
          <p>Masuk untuk melanjutkan ke ruang ujian.</p>
        </header>
        <StudentLoginForm />
        <p className="login-panel__footer">Gunakan NPM sebagai username dan password.</p>
      </section>
      <footer className="login-screen__footer">Praktikum Software Engineering 2026</footer>
    </main>
  );
}

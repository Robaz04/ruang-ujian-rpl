import { redirect } from "next/navigation";
import { requireMahasiswa } from "@/server/auth";

export default async function Home() {
  const mahasiswa = await requireMahasiswa();
  if (!mahasiswa) redirect("/login");

  return (
    <main className="login-screen">
      <section aria-labelledby="welcome-title" className="login-panel">
        <header className="login-panel__header">
          <div aria-hidden="true" className="login-mark">R</div>
          <h1 id="welcome-title">Selamat datang, {mahasiswa.nama}</h1>
          <p>Anda sudah masuk ke Ruang Ujian RPL.</p>
        </header>
        <p className="login-panel__footer">Status ujian Anda: {mahasiswa.status_mhs}</p>
      </section>
    </main>
  );
}

import Image from "next/image";
import Link from "next/link";
import LoginForm from "@/components/LoginForm";

export const metadata = { title: "Area amministratore · Omaritalica" };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <div className="onda-tricolore" />
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-16">
        <div className="mb-6 text-center">
          <Image src="/logo.png" alt="Omaritalica" width={88} height={88} className="mx-auto" priority />
          <h1 className="mt-2 text-2xl font-bold">Area amministratore</h1>
          <p className="mt-1 text-sm text-inchiostro/60">Ruolo master: accesso separato dalle credenziali degli insegnanti.</p>
        </div>
        <div className="card">
          <LoginForm endpoint="/api/auth/admin" redirectTo="/admin/dashboard" usernameLabel="Username admin" />
        </div>
        <p className="mt-4 text-center text-xs text-inchiostro/50">
          Sei un insegnante? <Link className="font-semibold text-verde" href="/login">Vai al tuo accesso</Link>
        </p>
      </div>
    </main>
  );
}

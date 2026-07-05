import Image from "next/image";
import Link from "next/link";
import LoginForm from "@/components/LoginForm";

export const metadata = { title: "Accesso insegnanti · Omaritalica" };

export default function TeacherLoginPage() {
  return (
    <main className="flex min-h-screen flex-col">
      <div className="onda-tricolore" />
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-16">
        <div className="mb-6 text-center">
          <Image src="/logo.png" alt="Omaritalica" width={88} height={88} className="mx-auto" priority />
          <h1 className="mt-2 text-2xl font-bold">Accesso insegnanti</h1>
          <p className="mt-1 text-sm text-inchiostro/60">Entra con le credenziali che ti ha assegnato l&apos;accademia.</p>
        </div>
        <div className="card">
          <LoginForm endpoint="/api/auth/teacher" redirectTo="/teacher/dashboard" usernameLabel="Username" />
        </div>
        <p className="mt-4 text-center text-xs text-inchiostro/50">
          Sei l&apos;amministratore? <Link className="font-semibold text-verde" href="/admin/login">Vai all&apos;area admin</Link>
        </p>
      </div>
    </main>
  );
}

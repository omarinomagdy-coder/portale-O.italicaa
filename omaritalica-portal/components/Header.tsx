import Image from "next/image";
import Link from "next/link";

export default function Header({
  subtitle,
  userName,
  showLogout,
}: {
  subtitle: string;
  userName?: string;
  showLogout?: boolean;
}) {
  return (
    <header className="border-b border-sabbia bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/logo.png" alt="Omaritalica" width={44} height={44} priority />
          <div>
            <p className="font-display text-base font-bold leading-tight">Omaritalica</p>
            <p className="text-xs text-inchiostro/55">{subtitle}</p>
          </div>
        </Link>
        <div className="flex items-center gap-3">
          {userName && <span className="hidden text-sm text-inchiostro/70 sm:inline">{userName}</span>}
          {showLogout && (
            <form action="/api/auth/logout" method="post">
              <button className="btn-fantasma !px-3 !py-1.5 text-xs" type="submit">
                Esci
              </button>
            </form>
          )}
        </div>
      </div>
      <div className="onda-tricolore" />
    </header>
  );
}

import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col">
      <div className="onda-tricolore" />
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16">
        <Image src="/logo.png" alt="Omaritalica" width={140} height={140} priority />
        <h1 className="mt-4 text-center text-3xl font-bold sm:text-4xl">
          Portale Progressi
        </h1>
        <p className="mt-2 max-w-md text-center text-sm text-inchiostro/60">
          Piani mensili, routine giornaliera e valutazioni di Omaritalica Academy — tutto in un posto solo.
        </p>

        <div className="mt-10 grid w-full gap-4 sm:grid-cols-2">
          <Link href="/login" className="card transition hover:border-verde">
            <p className="font-display text-lg font-bold text-verde-scuro">Sono un insegnante</p>
            <p className="mt-1 text-sm text-inchiostro/60">
              Accedi con username e password per gestire routine, valutazioni e piani dei tuoi studenti.
            </p>
          </Link>
          <Link href="/admin/login" className="card transition hover:border-rosso">
            <p className="font-display text-lg font-bold text-rosso-scuro">Area amministratore</p>
            <p className="mt-1 text-sm text-inchiostro/60">
              Panoramica completa di insegnanti, studenti, valutazioni e routine.
            </p>
          </Link>
        </div>

        <div className="card mt-4 w-full border-dashed">
          <p className="font-display text-sm font-bold">Sei uno studente?</p>
          <p className="mt-1 text-sm text-inchiostro/60">
            Non ti serve nessuna password: apri il link personale che ti ha inviato il tuo insegnante
            (es. <code className="rounded bg-sabbia px-1.5 py-0.5 text-xs">/progresso/tuo-codice</code>) e
            trovi il tuo piano, lo streak e la lezione del giorno.
          </p>
        </div>
      </div>
    </main>
  );
}

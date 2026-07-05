"use client";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="onda-tricolore fixed inset-x-0 top-0" />
      <p className="text-4xl" aria-hidden>🇮🇹</p>
      <h1 className="mt-3 text-xl font-bold">Qualcosa è andato storto</h1>
      <p className="mt-2 max-w-md text-sm text-inchiostro/60">
        Il portale non è riuscito a completare l&apos;operazione. Di solito dipende da una proprietà
        rinominata in Notion o da un problema temporaneo di rete.
      </p>
      <button className="btn-verde mt-5" onClick={reset}>Riprova</button>
    </main>
  );
}

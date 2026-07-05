import Image from "next/image";
import Header from "@/components/Header";
import ProgressBar from "@/components/ProgressBar";
import StreakBadge from "@/components/StreakBadge";
import {
  findStudentByCodice,
  getPlansForStudent,
  getRecentRoutine,
  PROP,
  readCheckbox,
  readDate,
  readNumber,
  readText,
} from "@/lib/notion";
import { computeLiveStreak, todayISO } from "@/lib/streak";

export const dynamic = "force-dynamic";

export default async function ProgressoPage({ params }: { params: { codice: string } }) {
  const codice = decodeURIComponent(params.codice);
  // Mai mostrare errori tecnici a uno studente: qualsiasi problema
  // (schema, rete, token) viene trattato come "link non valido".
  const student = await findStudentByCodice(codice).catch((e) => {
    console.error("Lookup codice accesso:", e);
    return null;
  });

  if (!student) {
    return (
      <main className="flex min-h-screen flex-col">
        <div className="onda-tricolore" />
        <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
          <Image src="/logo.png" alt="Omaritalica" width={96} height={96} />
          <h1 className="mt-4 text-xl font-bold">Link non valido</h1>
          <p className="mt-2 text-sm text-inchiostro/60">
            Questo codice di accesso non corrisponde a nessuno studente. Controlla il link che ti ha
            inviato il tuo insegnante o scrivici su WhatsApp.
          </p>
        </div>
      </main>
    );
  }

  const nome = readText(student.properties, PROP.crm.nome) || "Studente";
  const today = todayISO();
  const [plans, routine] = await Promise.all([
    getPlansForStudent(student.id),
    getRecentRoutine(student.id, 30),
  ]);

  const records = routine.map((r) => ({
    date: readDate(r.properties, PROP.routine.data) ?? "",
    completed: readCheckbox(r.properties, PROP.routine.completata),
    streak: readNumber(r.properties, PROP.routine.streak) ?? 0,
    argomento: readText(r.properties, PROP.routine.argomento),
    sbloccato: readCheckbox(r.properties, PROP.routine.sbloccato),
  }));

  const todayRec = records.find((r) => r.date === today);
  const todayDone = !!todayRec?.completed && !!todayRec?.sbloccato;
  const liveStreak = computeLiveStreak(records);

  // Piano corrente: prova a matchare mese/anno correnti, altrimenti il primo attivo.
  const meseCorrente = new Intl.DateTimeFormat("it-IT", { month: "long", timeZone: "Europe/Rome" })
    .format(new Date());
  const annoCorrente = today.slice(0, 4);
  const currentPlan =
    plans.find(
      (p) =>
        readText(p.properties, PROP.piani.mese).toLowerCase() === meseCorrente.toLowerCase() &&
        readText(p.properties, PROP.piani.anno) === annoCorrente
    ) ??
    plans.find((p) => readText(p.properties, PROP.piani.stato).toLowerCase() === "in corso") ??
    plans[0];

  const argomenti = currentPlan
    ? readText(currentPlan.properties, PROP.piani.argomenti).split("\n").map((a) => a.trim()).filter(Boolean)
    : [];
  const pct = currentPlan ? readNumber(currentPlan.properties, PROP.piani.percentuale) ?? 0 : 0;

  // Prossimo contenuto = primo argomento oltre la percentuale completata.
  const doneCount = Math.floor((pct / 100) * argomenti.length);
  const prossimoArgomento = argomenti[Math.min(doneCount, Math.max(argomenti.length - 1, 0))] ?? null;

  return (
    <>
      <Header subtitle="Il tuo percorso" />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <section>
          <h1 className="text-2xl font-bold">Ciao, {nome.split(" ")[0]}! 🇮🇹</h1>
          <p className="mt-1 text-sm text-inchiostro/60">
            Questo è il tuo spazio personale: qui vedi il piano del mese, il tuo streak e la lezione del giorno.
          </p>
        </section>

        <StreakBadge streak={liveStreak} />

        {/* Card di gating */}
        {todayDone ? (
          <section className="card border-verde/40 bg-verde-tenue/60">
            <div className="flex items-start gap-3">
              <span aria-hidden className="text-2xl">🔓</span>
              <div>
                <p className="font-display font-bold text-verde-scuro">Contenuto di oggi sbloccato!</p>
                <p className="mt-1 text-sm text-inchiostro/70">
                  Hai completato la routine di oggi{todayRec?.argomento ? <> su <strong>{todayRec.argomento}</strong></> : null}.
                  {prossimoArgomento && (
                    <> Il prossimo passo del tuo piano è: <strong>{prossimoArgomento}</strong>.</>
                  )}
                </p>
              </div>
            </div>
          </section>
        ) : (
          <section className="card border-rosso/30 bg-rosso-tenue/50">
            <div className="flex items-start gap-3">
              <span aria-hidden className="text-2xl">🔒</span>
              <div>
                <p className="font-display font-bold text-rosso-scuro">La prossima lezione è ancora bloccata</p>
                <p className="mt-1 text-sm text-inchiostro/70">
                  Completa la routine di oggi con il tuo insegnante per sbloccare
                  {prossimoArgomento ? <> <strong>{prossimoArgomento}</strong></> : " il prossimo contenuto"}.
                  Bastano pochi minuti — e lo streak ti ringrazierà. 🔥
                </p>
              </div>
            </div>
          </section>
        )}

        <section className="card">
          <h2 className="text-lg font-bold">
            {currentPlan ? readText(currentPlan.properties, PROP.piani.nome) || "Piano del mese" : "Piano del mese"}
          </h2>
          {currentPlan ? (
            <div className="mt-3 space-y-4">
              <p className="text-xs text-inchiostro/55">
                {[
                  readText(currentPlan.properties, PROP.piani.mese),
                  readText(currentPlan.properties, PROP.piani.anno),
                  readText(currentPlan.properties, PROP.piani.livello) && `Livello ${readText(currentPlan.properties, PROP.piani.livello)}`,
                ].filter(Boolean).join(" · ")}
              </p>
              <ProgressBar value={pct} />
              {readText(currentPlan.properties, PROP.piani.obiettivo) && (
                <p className="text-sm">
                  <span className="font-semibold">Obiettivo del mese:</span>{" "}
                  {readText(currentPlan.properties, PROP.piani.obiettivo)}
                </p>
              )}
              {argomenti.length > 0 && (
                <ol className="space-y-1.5">
                  {argomenti.map((a, i) => {
                    const done = i < doneCount;
                    const isNext = i === doneCount;
                    const locked = isNext && !todayDone;
                    return (
                      <li
                        key={i}
                        className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                          done
                            ? "text-inchiostro/45 line-through"
                            : isNext
                              ? locked
                                ? "bg-rosso-tenue/60 font-semibold text-rosso-scuro"
                                : "bg-verde-tenue font-semibold text-verde-scuro"
                              : "text-inchiostro/75"
                        }`}
                      >
                        <span aria-hidden>{done ? "✓" : isNext ? (locked ? "🔒" : "▶") : "•"}</span>
                        {a}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-inchiostro/60">
              Il tuo insegnante non ha ancora pubblicato il piano di questo mese. Torna a controllare presto!
            </p>
          )}
        </section>

        <section className="card">
          <h2 className="text-lg font-bold">Ultimi giorni</h2>
          {records.length === 0 ? (
            <p className="mt-2 text-sm text-inchiostro/60">La tua routine apparirà qui giorno per giorno.</p>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {records.slice(0, 7).map((r) => (
                <li key={r.date} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-inchiostro/70">
                    {r.date}
                    {r.argomento ? ` — ${r.argomento}` : ""}
                  </span>
                  <span className={`pill ${r.completed ? "bg-verde-tenue text-verde-scuro" : "bg-rosso-tenue text-rosso-scuro"}`}>
                    {r.completed ? "Fatta ✓" : "Saltata"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="pb-4 text-center text-xs text-inchiostro/45">
          Omaritalica Academy · Questa pagina è in sola lettura: per qualsiasi modifica parla con il tuo insegnante.
        </p>
      </main>
    </>
  );
}

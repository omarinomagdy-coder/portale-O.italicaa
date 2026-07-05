import { redirect } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import PlanForm, { StudentOption } from "@/components/PlanForm";
import { getSession } from "@/lib/session";
import { validateSchema } from "@/lib/schema";
import { ensureAccessCodes } from "@/lib/accessCode";
import SchemaAlert from "@/components/SchemaAlert";
import {
  getPlansForTeacher,
  getRoutineByStudentAndDate,
  listStudents,
  PROP,
  readCheckbox,
  readNumber,
  readText,
} from "@/lib/notion";
import { todayISO } from "@/lib/streak";

export const dynamic = "force-dynamic";

export default async function TeacherDashboard() {
  const session = getSession();
  if (!session || session.role !== "teacher") redirect("/login");

  // Validazione schema: se mancano proprietà su Notion, mostriamo errori
  // chiari invece di crashare.
  const issues = await validateSchema();
  if (issues.length > 0) {
    return (
      <>
        <Header subtitle="Area insegnante" userName={session.name} showLogout />
        <main className="mx-auto max-w-5xl px-4 py-8">
          <SchemaAlert issues={issues} />
        </main>
      </>
    );
  }

  const [students, plans] = await Promise.all([
    listStudents(session.teacherId),
    getPlansForTeacher(session.teacherId),
  ]);
  // Genera il Codice Accesso per gli studenti attivi che non ce l'hanno.
  await ensureAccessCodes(students);
  const today = todayISO();

  const rows = await Promise.all(
    students.map(async (s) => {
      const routine = await getRoutineByStudentAndDate(s.id, today);
      return {
        id: s.id,
        nome: readText(s.properties, PROP.crm.nome) || "Senza nome",
        corso: readText(s.properties, PROP.crm.tipoCorso),
        stato: readText(s.properties, PROP.crm.statoAbbonamento),
        codice: readText(s.properties, PROP.crm.codiceAccesso),
        oggiCompletata: routine ? readCheckbox(routine.properties, PROP.routine.completata) : false,
      };
    })
  );

  const studentOptions: StudentOption[] = rows.map((r) => ({ id: r.id, name: r.nome }));

  return (
    <>
      <Header subtitle="Area insegnante" userName={session.name} showLogout />
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <section>
          <h1 className="text-2xl font-bold">Ciao, {session.name.split(" ")[0]} 👋</h1>
          <p className="mt-1 text-sm text-inchiostro/60">
            Oggi è {new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}.
            Hai {rows.length} {rows.length === 1 ? "studente assegnato" : "studenti assegnati"}.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">I tuoi studenti</h2>
          {rows.length === 0 ? (
            <div className="card text-sm text-inchiostro/60">
              Nessuno studente assegnato. Gli studenti vengono gestiti da Sales/Admin nel Sales CRM:
              chiedi di compilare la colonna &quot;Insegnante&quot; con il tuo nome sulle loro schede.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {rows.map((r) => (
                <Link key={r.id} href={`/teacher/studente/${r.id}`} className="card transition hover:border-verde">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display font-bold">{r.nome}</p>
                      <p className="mt-0.5 text-xs text-inchiostro/55">
                        {[r.corso, r.stato].filter(Boolean).join(" · ") || "—"}
                      </p>
                    </div>
                    <span className={`pill ${r.oggiCompletata ? "bg-verde-tenue text-verde-scuro" : "bg-rosso-tenue text-rosso-scuro"}`}>
                      {r.oggiCompletata ? "✓ Routine oggi" : "Routine da fare"}
                    </span>
                  </div>
                  {r.codice && (
                    <p className="mt-3 text-xs text-inchiostro/50">
                      Link studente: <code className="rounded bg-sabbia px-1.5 py-0.5">/progresso/{r.codice}</code>
                    </p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Nuovo piano mensile</h2>
          <div className="card">
            <PlanForm students={studentOptions} />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">I tuoi piani ({plans.length})</h2>
          {plans.length === 0 ? (
            <div className="card text-sm text-inchiostro/60">Ancora nessun piano: crea il primo qui sopra.</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {plans.map((p) => {
                const pct = readNumber(p.properties, PROP.piani.percentuale) ?? 0;
                return (
                  <div key={p.id} className="card">
                    <p className="font-display font-bold">{readText(p.properties, PROP.piani.nome) || "Piano"}</p>
                    <p className="mt-0.5 text-xs text-inchiostro/55">
                      {[
                        readText(p.properties, PROP.piani.mese),
                        readText(p.properties, PROP.piani.anno),
                        readText(p.properties, PROP.piani.livello),
                        readText(p.properties, PROP.piani.stato),
                      ].filter(Boolean).join(" · ")}
                    </p>
                    <p className="mt-2 text-xs font-semibold text-verde">{Math.round(pct)}% completato</p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </>
  );
}

import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import RoutineToggle from "@/components/RoutineToggle";
import EvaluationForm from "@/components/EvaluationForm";
import PlanForm, { PlanInitial, StudentOption } from "@/components/PlanForm";
import { getSession } from "@/lib/session";
import {
  getEvaluationsForStudent,
  getPlansForStudent,
  getRecentRoutine,
  getStudent,
  listStudents,
  PROP,
  readCheckbox,
  readDate,
  readNumber,
  readRelationIds,
  readText,
} from "@/lib/notion";
import { todayISO } from "@/lib/streak";

export const dynamic = "force-dynamic";

export default async function StudentDetailPage({ params }: { params: { id: string } }) {
  const session = getSession();
  if (!session || session.role !== "teacher") redirect("/login");

  let student;
  try {
    student = await getStudent(params.id);
  } catch {
    notFound();
  }

  const teacherIds = readRelationIds(student.properties, PROP.crm.insegnante);
  if (!teacherIds.includes(session.teacherId)) notFound();

  const nome = readText(student.properties, PROP.crm.nome) || "Studente";
  const codice = readText(student.properties, PROP.crm.codiceAccesso);
  const today = todayISO();

  const [routine, plans, evaluations, myStudents] = await Promise.all([
    getRecentRoutine(params.id, 14),
    getPlansForStudent(params.id),
    getEvaluationsForStudent(params.id),
    listStudents(session.teacherId),
  ]);

  const todayRec = routine.find((r) => readDate(r.properties, PROP.routine.data) === today);
  const todayCompleted = todayRec ? readCheckbox(todayRec.properties, PROP.routine.completata) : false;
  const studentOptions: StudentOption[] = myStudents.map((s) => ({
    id: s.id,
    name: readText(s.properties, PROP.crm.nome) || "Senza nome",
  }));

  const myPlans = plans.filter((p) =>
    readRelationIds(p.properties, PROP.piani.insegnante).includes(session.teacherId)
  );

  return (
    <>
      <Header subtitle="Area insegnante" userName={session.name} showLogout />
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <div>
          <Link href="/teacher/dashboard" className="text-xs font-semibold text-verde">← Tutti gli studenti</Link>
          <h1 className="mt-1 text-2xl font-bold">{nome}</h1>
          {codice && (
            <p className="mt-1 text-xs text-inchiostro/55">
              Link personale dello studente:{" "}
              <code className="rounded bg-sabbia px-1.5 py-0.5">/progresso/{codice}</code>
            </p>
          )}
        </div>

        <section className="card">
          <h2 className="mb-3 text-lg font-bold">Routine di oggi ({today})</h2>
          <RoutineToggle
            studentId={params.id}
            studentName={nome}
            initialCompleted={todayCompleted}
            initialArgomento={todayRec ? readText(todayRec.properties, PROP.routine.argomento) : ""}
          />
        </section>

        <section className="card">
          <h2 className="mb-3 text-lg font-bold">Nuova valutazione</h2>
          <EvaluationForm studentId={params.id} />
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Piani di {nome.split(" ")[0]}</h2>
          {myPlans.length === 0 ? (
            <div className="card text-sm text-inchiostro/60">Nessun piano collegato: creane uno qui sotto.</div>
          ) : (
            <div className="space-y-4">
              {myPlans.map((p) => {
                const initial: PlanInitial = {
                  planId: p.id,
                  nome: readText(p.properties, PROP.piani.nome),
                  mese: readText(p.properties, PROP.piani.mese),
                  anno: readText(p.properties, PROP.piani.anno),
                  livello: readText(p.properties, PROP.piani.livello),
                  tipoDestinatario: readText(p.properties, PROP.piani.tipoDestinatario),
                  studentIds: readRelationIds(p.properties, PROP.piani.studenti),
                  argomenti: readText(p.properties, PROP.piani.argomenti),
                  obiettivo: readText(p.properties, PROP.piani.obiettivo),
                  stato: readText(p.properties, PROP.piani.stato),
                  percentuale: readNumber(p.properties, PROP.piani.percentuale),
                };
                return (
                  <div key={p.id} className="card">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-inchiostro/50">
                      Modifica piano esistente
                    </p>
                    <PlanForm students={studentOptions} initial={initial} />
                  </div>
                );
              })}
            </div>
          )}
          <div className="card mt-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-inchiostro/50">Nuovo piano</p>
            <PlanForm students={studentOptions} />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Ultimi 14 giorni di routine</h2>
          <div className="card overflow-x-auto">
            {routine.length === 0 ? (
              <p className="text-sm text-inchiostro/60">Nessun record di routine per questo studente.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-sabbia text-left text-xs uppercase tracking-wide text-inchiostro/50">
                    <th className="py-2 pr-3">Data</th>
                    <th className="py-2 pr-3">Argomento</th>
                    <th className="py-2 pr-3">Completata</th>
                    <th className="py-2 pr-3">Streak</th>
                    <th className="py-2">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {routine.map((r) => (
                    <tr key={r.id} className="border-b border-sabbia/60 last:border-0">
                      <td className="py-2 pr-3 whitespace-nowrap">{readDate(r.properties, PROP.routine.data) ?? "—"}</td>
                      <td className="py-2 pr-3">{readText(r.properties, PROP.routine.argomento) || "—"}</td>
                      <td className="py-2 pr-3">
                        {readCheckbox(r.properties, PROP.routine.completata) ? (
                          <span className="pill bg-verde-tenue text-verde-scuro">Sì</span>
                        ) : (
                          <span className="pill bg-rosso-tenue text-rosso-scuro">No</span>
                        )}
                      </td>
                      <td className="py-2 pr-3">{readNumber(r.properties, PROP.routine.streak) ?? 0}</td>
                      <td className="py-2 text-inchiostro/70">{readText(r.properties, PROP.routine.note) || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Valutazioni recenti</h2>
          {evaluations.length === 0 ? (
            <div className="card text-sm text-inchiostro/60">Nessuna valutazione registrata.</div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {evaluations.slice(0, 8).map((v) => (
                <div key={v.id} className="card">
                  <div className="flex items-center justify-between gap-2">
                    <span className="pill bg-sabbia text-inchiostro/70">{readText(v.properties, PROP.valutazioni.tipo) || "—"}</span>
                    <span className="text-xs text-inchiostro/50">{readDate(v.properties, PROP.valutazioni.data) ?? ""}</span>
                  </div>
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">Coperto:</span> {readText(v.properties, PROP.valutazioni.argomentoCoperto) || "—"}
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold">Prossimo:</span> {readText(v.properties, PROP.valutazioni.prossimoArgomento) || "—"}
                  </p>
                  <p className="mt-1 text-xs text-inchiostro/60">
                    Livello {readText(v.properties, PROP.valutazioni.livello) || "—"} · Punteggio{" "}
                    {readNumber(v.properties, PROP.valutazioni.punteggio) ?? "—"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}

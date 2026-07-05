import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { getSession } from "@/lib/session";
import { validateSchema } from "@/lib/schema";
import { ensureAccessCodes } from "@/lib/accessCode";
import SchemaAlert from "@/components/SchemaAlert";
import {
  listAllEvaluations,
  listAllPlans,
  listStudents,
  listTeachers,
  PROP,
  readDate,
  readNumber,
  readRelationIds,
  readText,
} from "@/lib/notion";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const session = getSession();
  if (!session || session.role !== "admin") redirect("/admin/login");

  const issues = await validateSchema();
  if (issues.length > 0) {
    return (
      <>
        <Header subtitle="Area amministratore" userName="Ruolo master" showLogout />
        <main className="mx-auto max-w-5xl px-4 py-8">
          <SchemaAlert issues={issues} />
        </main>
      </>
    );
  }

  const [teachers, students, plans, evaluations] = await Promise.all([
    listTeachers(),
    listStudents(),
    listAllPlans(),
    listAllEvaluations(),
  ]);

  const teacherName = new Map(
    teachers.map((t) => [t.id, readText(t.properties, PROP.teachers.nome) || "Insegnante"])
  );
  const studentName = new Map(
    students.map((s) => [s.id, readText(s.properties, PROP.crm.nome) || "Studente"])
  );

  // Codice Accesso automatico per tutti gli studenti attivi senza codice.
  const generated = await ensureAccessCodes(students);

  const stats = [
    { label: "Insegnanti", value: teachers.length, tone: "text-verde-scuro" },
    { label: "Studenti", value: students.length, tone: "text-inchiostro" },
    { label: "Piani mensili", value: plans.length, tone: "text-verde-scuro" },
    { label: "Valutazioni", value: evaluations.length, tone: "text-rosso-scuro" },
  ];

  return (
    <>
      <Header subtitle="Area amministratore" userName="Ruolo master" showLogout />
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <section>
          <h1 className="text-2xl font-bold">Panoramica accademia</h1>
          {generated > 0 && (
            <p className="mt-2 rounded-xl bg-verde-tenue px-3 py-2 text-sm font-medium text-verde-scuro">
              ✓ Generat{generated === 1 ? "o 1 nuovo codice di accesso" : `i ${generated} nuovi codici di accesso`} per studenti attivi.
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="card !p-4 text-center">
                <p className={`font-display text-3xl font-bold ${s.tone}`}>{s.value}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-inchiostro/55">{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Insegnanti e studenti assegnati</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {teachers.map((t) => {
              const assigned = students.filter((s) =>
                readRelationIds(s.properties, PROP.crm.insegnante).includes(t.id)
              );
              return (
                <div key={t.id} className="card">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display font-bold">{teacherName.get(t.id)}</p>
                    <span className="pill bg-verde-tenue text-verde-scuro">
                      {assigned.length} {assigned.length === 1 ? "studente" : "studenti"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-inchiostro/70">
                    {assigned.length > 0
                      ? assigned.map((s) => readText(s.properties, PROP.crm.nome)).filter(Boolean).join(", ")
                      : "Nessuno studente assegnato."}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Tutti gli studenti ({students.length})</h2>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-sabbia text-left text-xs uppercase tracking-wide text-inchiostro/50">
                  <th className="py-2 pr-3">Nome</th>
                  <th className="py-2 pr-3">Corso</th>
                  <th className="py-2 pr-3">Abbonamento</th>
                  <th className="py-2 pr-3">Insegnante</th>
                  <th className="py-2">Link personale</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const codice = readText(s.properties, PROP.crm.codiceAccesso);
                  const tIds = readRelationIds(s.properties, PROP.crm.insegnante);
                  return (
                    <tr key={s.id} className="border-b border-sabbia/60 last:border-0">
                      <td className="py-2 pr-3 font-semibold">{readText(s.properties, PROP.crm.nome) || "—"}</td>
                      <td className="py-2 pr-3">{readText(s.properties, PROP.crm.tipoCorso) || "—"}</td>
                      <td className="py-2 pr-3">{readText(s.properties, PROP.crm.statoAbbonamento) || "—"}</td>
                      <td className="py-2 pr-3">{tIds.map((id) => teacherName.get(id)).filter(Boolean).join(", ") || "—"}</td>
                      <td className="py-2">
                        {codice ? (
                          <code className="rounded bg-sabbia px-1.5 py-0.5 text-xs">/progresso/{codice}</code>
                        ) : (
                          <span className="text-xs text-rosso-scuro">Codice mancante</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Piani mensili ({plans.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {plans.map((p) => {
              const pct = readNumber(p.properties, PROP.piani.percentuale) ?? 0;
              const tIds = readRelationIds(p.properties, PROP.piani.insegnante);
              const sIds = readRelationIds(p.properties, PROP.piani.studenti);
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
                  <p className="mt-1 text-xs text-inchiostro/60">
                    Insegnante: {tIds.map((id) => teacherName.get(id)).filter(Boolean).join(", ") || "—"} · Studenti:{" "}
                    {sIds.map((id) => studentName.get(id)).filter(Boolean).join(", ") || "—"}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-verde">{Math.round(pct)}% completato</p>
                </div>
              );
            })}
            {plans.length === 0 && <div className="card text-sm text-inchiostro/60">Nessun piano ancora.</div>}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Ultime valutazioni</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {evaluations.slice(0, 10).map((v) => {
              const sIds = readRelationIds(v.properties, PROP.valutazioni.studente);
              const tIds = readRelationIds(v.properties, PROP.valutazioni.insegnante);
              return (
                <div key={v.id} className="card">
                  <div className="flex items-center justify-between gap-2">
                    <span className="pill bg-sabbia text-inchiostro/70">{readText(v.properties, PROP.valutazioni.tipo) || "—"}</span>
                    <span className="text-xs text-inchiostro/50">{readDate(v.properties, PROP.valutazioni.data) ?? ""}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold">
                    {sIds.map((id) => studentName.get(id)).filter(Boolean).join(", ") || "Studente"}
                  </p>
                  <p className="text-xs text-inchiostro/60">
                    di {tIds.map((id) => teacherName.get(id)).filter(Boolean).join(", ") || "—"} · Punteggio{" "}
                    {readNumber(v.properties, PROP.valutazioni.punteggio) ?? "—"}
                  </p>
                  <p className="mt-1 text-sm text-inchiostro/70">
                    {readText(v.properties, PROP.valutazioni.argomentoCoperto) || "—"}
                  </p>
                </div>
              );
            })}
            {evaluations.length === 0 && <div className="card text-sm text-inchiostro/60">Nessuna valutazione ancora.</div>}
          </div>
        </section>
      </main>
    </>
  );
}

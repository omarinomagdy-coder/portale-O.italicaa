import type { SchemaIssue } from "@/lib/schema";

export default function SchemaAlert({ issues }: { issues: SchemaIssue[] }) {
  if (issues.length === 0) return null;
  return (
    <div className="card border-rosso/40 bg-rosso-tenue/60">
      <p className="font-display font-bold text-rosso-scuro">
        ⚠️ Configurazione Notion incompleta ({issues.length} {issues.length === 1 ? "problema" : "problemi"})
      </p>
      <p className="mt-1 text-sm text-inchiostro/70">
        Il portale non può funzionare correttamente finché non sistemi questi punti in Notion:
      </p>
      <ul className="mt-3 space-y-1.5">
        {issues.map((issue, i) => (
          <li key={i} className="rounded-lg bg-white/70 px-3 py-2 text-sm text-inchiostro/80">
            {issue.detail}
          </li>
        ))}
      </ul>
    </div>
  );
}

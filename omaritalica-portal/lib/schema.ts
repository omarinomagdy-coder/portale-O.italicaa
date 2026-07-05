import { notion } from "@/lib/notion";
import { DB, DB_LABEL, REQUIRED_SCHEMA } from "@/lib/config";

export type SchemaIssue = {
  database: string;
  property: string;
  problem: "missing" | "wrong_type" | "db_unreachable";
  detail: string;
};

/**
 * Confronta lo schema reale dei database Notion con REQUIRED_SCHEMA.
 * Non lancia mai eccezioni: restituisce una lista di problemi leggibili
 * (es. «Manca la proprietà "Insegnante" nel database Sales CRM»)
 * che le pagine mostrano all'utente invece di crashare.
 */
export async function validateSchema(): Promise<SchemaIssue[]> {
  const issues: SchemaIssue[] = [];

  await Promise.all(
    (Object.keys(DB) as (keyof typeof DB)[]).map(async (key) => {
      const label = DB_LABEL[key];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let db: any;
      try {
        db = await notion.databases.retrieve({ database_id: DB[key] });
      } catch (e) {
        issues.push({
          database: label,
          property: "—",
          problem: "db_unreachable",
          detail:
            `Database "${label}" non raggiungibile. Verifica che l'ID sia corretto e che il database ` +
            `sia condiviso con l'integrazione Notion (menu ··· → Connections).`,
        });
        return;
      }
      const props: Record<string, { type: string }> = db.properties ?? {};
      for (const req of REQUIRED_SCHEMA[key]) {
        const found = props[req.name];
        if (!found) {
          issues.push({
            database: label,
            property: req.name,
            problem: "missing",
            detail: `Manca la proprietà "${req.name}" nel database ${label}. Aggiungila in Notion (tipo: ${req.types[0]}).`,
          });
        } else if (!req.types.includes(found.type)) {
          issues.push({
            database: label,
            property: req.name,
            problem: "wrong_type",
            detail:
              `La proprietà "${req.name}" nel database ${label} è di tipo "${found.type}" ` +
              `ma il portale si aspetta: ${req.types.join(" o ")}.`,
          });
        }
      }
    })
  );

  return issues;
}

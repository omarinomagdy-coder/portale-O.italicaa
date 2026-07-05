import { findStudentByCodice, notion, PROP, readText, w, type NotionPage } from "@/lib/notion";
import { isActiveStatus } from "@/lib/config";

/** Slug latino dal nome (i nomi in arabo diventano il fallback "st"). */
function slugFromName(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .split("-")[0];
  return slug && slug.length >= 2 ? slug.slice(0, 12) : "st";
}

function randomDigits(n: number): string {
  let out = "";
  for (let i = 0; i < n; i++) out += Math.floor(Math.random() * 10);
  return out;
}

/**
 * Genera automaticamente il Codice Accesso per gli studenti ATTIVI che non
 * ce l'hanno ancora (es. "omar-4821"). Unicità garantita rispetto a tutti i
 * codici già presenti nel CRM. Restituisce quanti codici sono stati creati.
 *
 * Questa è l'unica scrittura del portale verso il Sales CRM: gli insegnanti
 * non possono creare, cancellare o modificare i dati commerciali.
 */
export async function ensureAccessCodes(allStudents: NotionPage[]): Promise<number> {
  const existing = new Set(
    allStudents
      .map((s) => readText(s.properties, PROP.crm.codiceAccesso).trim())
      .filter(Boolean)
  );

  const missing = allStudents.filter((s) => {
    const code = readText(s.properties, PROP.crm.codiceAccesso).trim();
    const status = readText(s.properties, PROP.crm.statoAbbonamento);
    return !code && isActiveStatus(status);
  });

  let created = 0;
  for (const student of missing) {
    const name = readText(student.properties, PROP.crm.nome);
    let code = "";
    for (let attempt = 0; attempt < 20; attempt++) {
      const candidate = `${slugFromName(name)}-${randomDigits(4)}`;
      if (existing.has(candidate)) continue;
      // doppio controllo di unicità direttamente su Notion (copre anche
      // il caso in cui questa funzione riceva solo un sottoinsieme di studenti)
      const clash = await findStudentByCodice(candidate).catch(() => null);
      if (!clash) {
        code = candidate;
        break;
      }
    }
    if (!code) continue; // estremamente improbabile: riproverà al prossimo caricamento

    try {
      await notion.pages.update({
        page_id: student.id,
        properties: {
          [PROP.crm.codiceAccesso]: w.richText(code),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any,
      });
      existing.add(code);
      // aggiorna anche l'oggetto in memoria così la pagina mostra subito il codice
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (student.properties as any)[PROP.crm.codiceAccesso] = {
        type: "rich_text",
        rich_text: [{ plain_text: code, text: { content: code } }],
      };
      created++;
    } catch (e) {
      console.error("Generazione Codice Accesso fallita per", name, e);
    }
  }
  return created;
}

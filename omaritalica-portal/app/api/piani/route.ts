import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { DB, listStudents, notion, PROP, w } from "@/lib/notion";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildProperties(body: any, teacherId: string, isCreate: boolean) {
  const properties: Record<string, unknown> = {
    [PROP.piani.mese]: w.select(String(body.mese ?? "")),
    [PROP.piani.anno]: w.number(body.anno ? Number(body.anno) : null),
    [PROP.piani.livello]: w.richText(String(body.livello ?? "")),
    [PROP.piani.tipoDestinatario]: w.select(String(body.tipoDestinatario ?? "Studente singolo")),
    [PROP.piani.studenti]: w.relation(body.studentIds),
    [PROP.piani.argomenti]: w.richText(String(body.argomenti ?? "")),
    [PROP.piani.obiettivo]: w.richText(String(body.obiettivo ?? "")),
    [PROP.piani.stato]: w.select(String(body.stato ?? "In corso")),
    [PROP.piani.percentuale]: w.number(
      typeof body.percentuale === "number" ? Math.max(0, Math.min(100, body.percentuale)) : null
    ),
  };
  if (isCreate) {
    properties[PROP.piani.nome] = w.title(String(body.nome ?? "Piano mensile"));
    properties[PROP.piani.insegnante] = w.relation([teacherId]);
  } else if (body.nome) {
    properties[PROP.piani.nome] = w.title(String(body.nome));
  }
  return properties;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function validate(body: any, teacherId: string): Promise<string | null> {
  if (!Array.isArray(body.studentIds) || body.studentIds.length === 0) {
    return "Seleziona almeno uno studente.";
  }
  if (body.tipoDestinatario === "Studente singolo" && body.studentIds.length > 1) {
    return "Un piano per studente singolo può avere un solo studente.";
  }
  // Tutti gli studenti selezionati devono essere assegnati all'insegnante.
  const myStudents = await listStudents(teacherId);
  const myIds = new Set(myStudents.map((s) => s.id));
  for (const id of body.studentIds) {
    if (!myIds.has(id)) return "Uno degli studenti selezionati non è assegnato a te.";
  }
  return null;
}

export async function POST(request: Request) {
  const session = getSession();
  if (!session || session.role !== "teacher") {
    return NextResponse.json({ error: "Solo gli insegnanti possono creare piani." }, { status: 401 });
  }
  try {
    const body = await request.json();
    const problem = await validate(body, session.teacherId);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });

    await notion.pages.create({
      parent: { database_id: DB.piani },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      properties: buildProperties(body, session.teacherId, true) as any,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Piani POST:", e);
    return NextResponse.json({ error: "Errore durante il salvataggio su Notion." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = getSession();
  if (!session || session.role !== "teacher") {
    return NextResponse.json({ error: "Solo gli insegnanti possono aggiornare piani." }, { status: 401 });
  }
  try {
    const body = await request.json();
    if (typeof body.planId !== "string" || !body.planId) {
      return NextResponse.json({ error: "planId mancante." }, { status: 400 });
    }
    const problem = await validate(body, session.teacherId);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });

    // Verifica che il piano appartenga all'insegnante.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const plan: any = await notion.pages.retrieve({ page_id: body.planId });
    const ownerIds: string[] = (plan.properties?.[PROP.piani.insegnante]?.relation ?? []).map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (r: any) => r.id
    );
    if (!ownerIds.includes(session.teacherId)) {
      return NextResponse.json({ error: "Questo piano non appartiene a te." }, { status: 403 });
    }

    await notion.pages.update({
      page_id: body.planId,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      properties: buildProperties(body, session.teacherId, false) as any,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Piani PATCH:", e);
    return NextResponse.json({ error: "Errore durante il salvataggio su Notion." }, { status: 500 });
  }
}

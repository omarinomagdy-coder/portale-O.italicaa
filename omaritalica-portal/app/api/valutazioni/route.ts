import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { DB, getStudent, notion, PROP, readRelationIds, readText, w } from "@/lib/notion";
import { todayISO } from "@/lib/streak";

const TIPI = ["Giorno", "Settimana", "Mese"];

export async function POST(request: Request) {
  const session = getSession();
  if (!session || session.role !== "teacher") {
    return NextResponse.json({ error: "Solo gli insegnanti possono inserire valutazioni." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { studentId, tipo, argomentoCoperto, prossimoArgomento, livello, punteggio, note } = body;
    if (typeof studentId !== "string" || !TIPI.includes(tipo)) {
      return NextResponse.json({ error: "Dati mancanti o tipo non valido." }, { status: 400 });
    }

    const student = await getStudent(studentId);
    const teacherIds = readRelationIds(student.properties, PROP.crm.insegnante);
    if (!teacherIds.includes(session.teacherId)) {
      return NextResponse.json({ error: "Questo studente non è assegnato a te." }, { status: 403 });
    }
    const studentName = readText(student.properties, PROP.crm.nome) || "Studente";
    const isoDate = todayISO();

    await notion.pages.create({
      parent: { database_id: DB.valutazioni },
      properties: {
        [PROP.valutazioni.titolo]: w.title(`${studentName} — ${tipo} — ${isoDate}`),
        [PROP.valutazioni.studente]: w.relation([studentId]),
        [PROP.valutazioni.insegnante]: w.relation([session.teacherId]),
        [PROP.valutazioni.data]: w.date(isoDate),
        [PROP.valutazioni.tipo]: w.select(tipo),
        [PROP.valutazioni.argomentoCoperto]: w.richText(String(argomentoCoperto ?? "")),
        [PROP.valutazioni.prossimoArgomento]: w.richText(String(prossimoArgomento ?? "")),
        [PROP.valutazioni.livello]: w.richText(String(livello ?? "")),
        [PROP.valutazioni.punteggio]: w.number(typeof punteggio === "number" ? punteggio : null),
        [PROP.valutazioni.note]: w.richText(String(note ?? "")),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any,
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Valutazioni:", e);
    return NextResponse.json({ error: "Errore durante il salvataggio su Notion." }, { status: 500 });
  }
}

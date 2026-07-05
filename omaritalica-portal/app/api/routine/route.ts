import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { setRoutineCompletion } from "@/lib/streak";
import { getStudent, PROP, readRelationIds, readText } from "@/lib/notion";

export async function POST(request: Request) {
  const session = getSession();
  if (!session || (session.role !== "teacher" && session.role !== "admin")) {
    return NextResponse.json({ error: "Accesso non autorizzato." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { studentId, completed, argomento, tempoMin, note } = body;
    if (typeof studentId !== "string" || typeof completed !== "boolean") {
      return NextResponse.json({ error: "Dati mancanti." }, { status: 400 });
    }

    const student = await getStudent(studentId);
    const studentName = readText(student.properties, PROP.crm.nome) || "Studente";

    // Un insegnante può agire solo sui propri studenti.
    if (session.role === "teacher") {
      const teacherIds = readRelationIds(student.properties, PROP.crm.insegnante);
      if (!teacherIds.includes(session.teacherId)) {
        return NextResponse.json({ error: "Questo studente non è assegnato a te." }, { status: 403 });
      }
    }

    const result = await setRoutineCompletion({
      studentId,
      completed,
      argomento: typeof argomento === "string" ? argomento : undefined,
      tempoMin: typeof tempoMin === "number" ? tempoMin : undefined,
      note: typeof note === "string" ? note : undefined,
      studentName,
    });

    return NextResponse.json({ ok: true, streak: result.streak });
  } catch (e) {
    console.error("Routine:", e);
    return NextResponse.json({ error: "Errore durante il salvataggio su Notion." }, { status: 500 });
  }
}

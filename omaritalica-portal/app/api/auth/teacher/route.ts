import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { findTeacherByUsername, PROP, readText } from "@/lib/notion";
import { sessionCookie } from "@/lib/session";

/**
 * Login insegnante.
 * La password viene letta dal database Teachers su Notion e confrontata SOLO
 * lato server: non lascia mai questo processo e non viene mai inviata al client.
 * Se TEACHER_PASSWORDS_HASHED=true il campo Password contiene un hash bcrypt.
 */
export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();
    if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
      return NextResponse.json({ error: "Inserisci username e password." }, { status: 400 });
    }

    const teacher = await findTeacherByUsername(username.trim());
    if (!teacher) {
      return NextResponse.json({ error: "Credenziali non valide." }, { status: 401 });
    }

    const stored = readText(teacher.properties, PROP.teachers.password);
    const hashed = process.env.TEACHER_PASSWORDS_HASHED === "true";
    const valid = hashed ? await bcrypt.compare(password, stored) : stored.length > 0 && stored === password;

    if (!valid) {
      return NextResponse.json({ error: "Credenziali non valide." }, { status: 401 });
    }

    const name = readText(teacher.properties, PROP.teachers.nome) || username;
    const response = NextResponse.json({ ok: true });
    response.cookies.set(sessionCookie({ role: "teacher", teacherId: teacher.id, name }));
    return response;
  } catch (e) {
    console.error("Login insegnante:", e);
    return NextResponse.json({ error: "Errore del server. Riprova." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { sessionCookie } from "@/lib/session";

function safeEquals(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/**
 * Login admin: credenziali SOLO da variabili d'ambiente, mai da Notion.
 * L'admin è un ruolo master separato: non conosce le password degli insegnanti.
 */
export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();
    const envUser = process.env.ADMIN_USERNAME;
    const envPass = process.env.ADMIN_PASSWORD;
    if (!envUser || !envPass) {
      return NextResponse.json({ error: "ADMIN_USERNAME/ADMIN_PASSWORD non configurate." }, { status: 500 });
    }
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !safeEquals(username, envUser) ||
      !safeEquals(password, envPass)
    ) {
      return NextResponse.json({ error: "Credenziali non valide." }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set(sessionCookie({ role: "admin", name: "Amministratore" }));
    return response;
  } catch (e) {
    console.error("Login admin:", e);
    return NextResponse.json({ error: "Errore del server. Riprova." }, { status: 500 });
  }
}

import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

const COOKIE_NAME = "omaritalica_session";
const MAX_AGE_SECONDS = 60 * 60 * 12; // 12 ore

export type Session =
  | { role: "admin"; name: string; exp: number }
  | { role: "teacher"; teacherId: string; name: string; exp: number };

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) {
    throw new Error("SESSION_SECRET mancante o troppo corta (minimo 16 caratteri).");
  }
  return s;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function encodeSession(session: Session): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(token: string | undefined): Session | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (!session.exp || session.exp < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

export function getSession(): Session | null {
  return decodeSession(cookies().get(COOKIE_NAME)?.value);
}

export type SessionInput =
  | { role: "admin"; name: string }
  | { role: "teacher"; teacherId: string; name: string };

export function sessionCookie(session: SessionInput) {
  const full: Session = { ...session, exp: Date.now() + MAX_AGE_SECONDS * 1000 };
  return {
    name: COOKIE_NAME,
    value: encodeSession(full),
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  };
}

export function clearedCookie() {
  return {
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;

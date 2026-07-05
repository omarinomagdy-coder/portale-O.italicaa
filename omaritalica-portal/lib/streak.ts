import {
  DB,
  PROP,
  getRoutineByStudentAndDate,
  notion,
  readCheckbox,
  readNumber,
  w,
} from "@/lib/notion";

const TZ = "Europe/Rome";

/** Data odierna (YYYY-MM-DD) nel fuso orario italiano. */
export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

/** Giorno precedente a una data ISO (YYYY-MM-DD). */
export function previousISO(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Segna la routine di oggi come completata/non completata e applica la logica
 * di gating + streak:
 * - Completata=true  → Contenuto Sbloccato=true, streak = streak di ieri + 1
 *   (o 1 se ieri non è stato completato / non esiste → streak azzerato).
 * - Completata=false → Contenuto Sbloccato=false, streak = 0.
 * Se il record di oggi non esiste, viene creato.
 */
export async function setRoutineCompletion(opts: {
  studentId: string;
  completed: boolean;
  isoDate?: string;
  argomento?: string;
  tempoMin?: number | null;
  note?: string;
  studentName?: string;
}) {
  const isoDate = opts.isoDate ?? todayISO();

  let streak = 0;
  if (opts.completed) {
    const yesterday = await getRoutineByStudentAndDate(opts.studentId, previousISO(isoDate));
    const yesterdayDone = yesterday ? readCheckbox(yesterday.properties, PROP.routine.completata) : false;
    const yesterdayStreak = yesterday ? readNumber(yesterday.properties, PROP.routine.streak) ?? 0 : 0;
    streak = yesterdayDone ? yesterdayStreak + 1 : 1; // giorno saltato → si riparte da 1
  }

  const existing = await getRoutineByStudentAndDate(opts.studentId, isoDate);

  const properties: Record<string, unknown> = {
    [PROP.routine.completata]: w.checkbox(opts.completed),
    [PROP.routine.sbloccato]: w.checkbox(opts.completed), // gating: sbloccato solo se completata
    [PROP.routine.streak]: w.number(streak),
  };
  if (opts.argomento !== undefined) properties[PROP.routine.argomento] = w.richText(opts.argomento);
  if (opts.tempoMin !== undefined) properties[PROP.routine.tempo] = w.number(opts.tempoMin);
  if (opts.note !== undefined) properties[PROP.routine.note] = w.richText(opts.note);

  if (existing) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await notion.pages.update({ page_id: existing.id, properties: properties as any });
    return { pageId: existing.id, streak, created: false };
  }

  properties[PROP.routine.log] = w.title(
    `${opts.studentName ?? "Studente"} — ${isoDate}`
  );
  properties[PROP.routine.studente] = w.relation([opts.studentId]);
  properties[PROP.routine.data] = w.date(isoDate);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const page: any = await notion.pages.create({
    parent: { database_id: DB.routine },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    properties: properties as any,
  });
  return { pageId: page.id as string, streak, created: true };
}

/**
 * Streak "vivo" da mostrare allo studente: se oggi non è ancora completata,
 * vale lo streak di ieri (la catena non è ancora rotta finché il giorno non finisce).
 */
export function computeLiveStreak(records: { date: string; completed: boolean; streak: number }[]): number {
  const today = todayISO();
  const byDate = new Map(records.map((r) => [r.date, r]));
  const todayRec = byDate.get(today);
  if (todayRec?.completed) return todayRec.streak;
  const yRec = byDate.get(previousISO(today));
  if (yRec?.completed) return yRec.streak;
  return 0;
}

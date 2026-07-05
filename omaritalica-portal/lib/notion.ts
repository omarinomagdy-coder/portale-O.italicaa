import { Client } from "@notionhq/client";
import { DB, PROP } from "@/lib/config";

export const notion = new Client({ auth: process.env.NOTION_TOKEN });

// Ri-esportati per comodità: la configurazione vive in lib/config.ts
export { DB, PROP };

/* ---------- helper di lettura proprietà (tolleranti sul tipo) ---------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Props = Record<string, any>;

export function readText(props: Props, name: string): string {
  const p = props?.[name];
  if (!p) return "";
  if (p.type === "title") return (p.title ?? []).map((t: Props) => t.plain_text).join("");
  if (p.type === "rich_text") return (p.rich_text ?? []).map((t: Props) => t.plain_text).join("");
  if (p.type === "select") return p.select?.name ?? "";
  if (p.type === "status") return p.status?.name ?? "";
  if (p.type === "phone_number") return p.phone_number ?? "";
  if (p.type === "email") return p.email ?? "";
  if (p.type === "url") return p.url ?? "";
  if (p.type === "formula") {
    const f = p.formula;
    if (f?.type === "string") return f.string ?? "";
    if (f?.type === "number") return String(f.number ?? "");
  }
  if (p.type === "number") return p.number != null ? String(p.number) : "";
  return "";
}

export function readNumber(props: Props, name: string): number | null {
  const p = props?.[name];
  if (!p) return null;
  if (p.type === "number") return p.number ?? null;
  if (p.type === "formula" && p.formula?.type === "number") return p.formula.number ?? null;
  const asText = readText(props, name);
  const n = parseFloat(asText);
  return Number.isFinite(n) ? n : null;
}

export function readCheckbox(props: Props, name: string): boolean {
  const p = props?.[name];
  if (!p) return false;
  if (p.type === "checkbox") return !!p.checkbox;
  if (p.type === "formula" && p.formula?.type === "boolean") return !!p.formula.boolean;
  return false;
}

export function readDate(props: Props, name: string): string | null {
  const p = props?.[name];
  if (p?.type === "date") return p.date?.start ?? null;
  return null;
}

export function readRelationIds(props: Props, name: string): string[] {
  const p = props?.[name];
  if (p?.type === "relation") return (p.relation ?? []).map((r: Props) => r.id);
  return [];
}

/* ---------- helper di scrittura ---------- */

export const w = {
  title: (text: string) => ({ title: [{ text: { content: text } }] }),
  richText: (text: string) => ({ rich_text: text ? [{ text: { content: text } }] : [] }),
  number: (n: number | null) => ({ number: n }),
  checkbox: (b: boolean) => ({ checkbox: b }),
  date: (iso: string) => ({ date: { start: iso } }),
  select: (name: string) => ({ select: name ? { name } : null }),
  relation: (ids: string[]) => ({ relation: ids.map((id) => ({ id })) }),
};

/* ---------- query di alto livello ---------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type NotionPage = { id: string; properties: Props; [k: string]: any };

async function queryAll(database_id: string, filter?: object, sorts?: object[]): Promise<NotionPage[]> {
  const pages: NotionPage[] = [];
  let cursor: string | undefined = undefined;
  do {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const res: any = await notion.databases.query({
      database_id,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      filter: filter as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      sorts: sorts as any,
      start_cursor: cursor,
      page_size: 100,
    });
    pages.push(...(res.results as NotionPage[]));
    cursor = res.has_more ? res.next_cursor : undefined;
  } while (cursor);
  return pages;
}

export async function findTeacherByUsername(username: string): Promise<NotionPage | null> {
  const res = await queryAll(DB.teachers, {
    property: PROP.teachers.username,
    rich_text: { equals: username },
  });
  return res[0] ?? null;
}

export async function getTeacher(id: string): Promise<NotionPage> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (await notion.pages.retrieve({ page_id: id })) as any;
}

export async function listTeachers(): Promise<NotionPage[]> {
  return queryAll(DB.teachers);
}

export async function listStudents(teacherId?: string): Promise<NotionPage[]> {
  const filter = teacherId
    ? { property: PROP.crm.insegnante, relation: { contains: teacherId } }
    : undefined;
  return queryAll(DB.crm, filter);
}

export async function getStudent(id: string): Promise<NotionPage> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (await notion.pages.retrieve({ page_id: id })) as any;
}

export async function findStudentByCodice(codice: string): Promise<NotionPage | null> {
  const res = await queryAll(DB.crm, {
    property: PROP.crm.codiceAccesso,
    rich_text: { equals: codice },
  });
  return res[0] ?? null;
}

export async function getRoutineByStudentAndDate(studentId: string, isoDate: string): Promise<NotionPage | null> {
  const res = await queryAll(DB.routine, {
    and: [
      { property: PROP.routine.studente, relation: { contains: studentId } },
      { property: PROP.routine.data, date: { equals: isoDate } },
    ],
  });
  return res[0] ?? null;
}

export async function getRecentRoutine(studentId: string, limit = 30): Promise<NotionPage[]> {
  const pages = await queryAll(
    DB.routine,
    { property: PROP.routine.studente, relation: { contains: studentId } },
    [{ property: PROP.routine.data, direction: "descending" }]
  );
  return pages.slice(0, limit);
}

export async function getPlansForStudent(studentId: string): Promise<NotionPage[]> {
  return queryAll(DB.piani, {
    property: PROP.piani.studenti,
    relation: { contains: studentId },
  });
}

export async function getPlansForTeacher(teacherId: string): Promise<NotionPage[]> {
  return queryAll(DB.piani, {
    property: PROP.piani.insegnante,
    relation: { contains: teacherId },
  });
}

export async function listAllPlans(): Promise<NotionPage[]> {
  return queryAll(DB.piani);
}

export async function getEvaluationsForStudent(studentId: string): Promise<NotionPage[]> {
  return queryAll(
    DB.valutazioni,
    { property: PROP.valutazioni.studente, relation: { contains: studentId } },
    [{ property: PROP.valutazioni.data, direction: "descending" }]
  );
}

export async function listAllEvaluations(): Promise<NotionPage[]> {
  return queryAll(DB.valutazioni, undefined, [
    { property: PROP.valutazioni.data, direction: "descending" },
  ]);
}

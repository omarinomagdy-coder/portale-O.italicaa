/**
 * ============================================================
 *  CONFIGURAZIONE CENTRALE — unico punto da modificare
 * ============================================================
 * Il Sales CRM (🎓 Omaritalica — طلاب الأكاديمية) è l'UNICA fonte
 * di verità per gli studenti. Non esiste più un database separato
 * "Studenti del portale".
 *
 * Se rinomini una colonna in Notion, aggiornala SOLO qui.
 * La validazione dello schema (lib/schema.ts) confronta questa
 * configurazione con Notion e mostra errori chiari invece di crashare.
 */

export const DB = {
  /** Sales CRM: fonte unica degli studenti (gestito da Sales/Admin) */
  crm: process.env.NOTION_DB_CRM ?? process.env.NOTION_DB_STUDENTI ?? "13d28c4cc7c54053b87e8d2645bd7f5e",
  teachers: process.env.NOTION_DB_TEACHERS ?? "b125db64ca4945dca5397b383f78e6b5",
  piani: process.env.NOTION_DB_PIANI ?? "6760bb5ac735476f94f4cd764e577006",
  routine: process.env.NOTION_DB_ROUTINE ?? "73c8b94db3854418bb1cbe86067b4f37",
  valutazioni: process.env.NOTION_DB_VALUTAZIONI ?? "dd8a61c5fe59422b8dbc5cd11aa50c3a",
} as const;

export const DB_LABEL: Record<keyof typeof DB, string> = {
  crm: "Sales CRM (Studenti)",
  teachers: "Teachers",
  piani: "Piani Mensili",
  routine: "Routine Giornaliera",
  valutazioni: "Valutazioni Progresso",
};

export const PROP = {
  crm: {
    nome: "Title",
    whatsapp: "رقم الواتساب",
    statoAbbonamento: "حالة الاشتراك",
    tipoCorso: "نوع الكورس",
    codiceAccesso: "Codice Accesso",
    insegnante: "Insegnante", // relation → Teachers
  },
  teachers: {
    nome: "الاسم الكامل",
    username: "Username",
    password: "Password",
  },
  piani: {
    nome: "Nome Piano",
    mese: "Mese",
    anno: "Anno",
    livello: "Livello",
    tipoDestinatario: "Tipo Destinatario",
    insegnante: "Insegnante",
    studenti: "Studenti Coinvolti",
    argomenti: "Argomenti del Mese",
    obiettivo: "Obiettivo Finale",
    materiali: "Materiali Collegati",
    stato: "Stato",
    percentuale: "Percentuale Completata",
  },
  routine: {
    log: "Log",
    studente: "Studente",
    data: "Data",
    completata: "Completata",
    argomento: "Argomento del Giorno",
    tempo: "Tempo Impiegato (min)",
    streak: "Streak Attuale",
    sbloccato: "Contenuto Sbloccato",
    note: "Note Insegnante",
  },
  valutazioni: {
    titolo: "Valutazione",
    studente: "Studente",
    insegnante: "Insegnante",
    data: "Data",
    tipo: "Tipo",
    argomentoCoperto: "Argomento Coperto",
    prossimoArgomento: "Prossimo Argomento",
    livello: "Livello Attuale",
    punteggio: "Punteggio",
    note: "Note",
  },
} as const;

/**
 * Uno studente è "attivo" se lo stato abbonamento CONTIENE uno di questi
 * token (le emoji nei valori Notion, es. "نشط ✅", vengono così ignorate).
 * Solo gli studenti attivi ricevono il Codice Accesso automatico.
 */
export const ACTIVE_STATUS_TOKENS = ["نشط", "مجدد", "attivo", "active"];

export function isActiveStatus(status: string): boolean {
  const s = status.toLowerCase();
  return ACTIVE_STATUS_TOKENS.some((t) => s.includes(t.toLowerCase()));
}

/**
 * Proprietà richieste per ciascun database, con i tipi Notion attesi.
 * Usato da lib/schema.ts per la validazione con messaggi chiari.
 */
export type RequiredProp = { name: string; types: string[] };

export const REQUIRED_SCHEMA: Record<keyof typeof DB, RequiredProp[]> = {
  crm: [
    { name: PROP.crm.nome, types: ["title"] },
    { name: PROP.crm.whatsapp, types: ["phone_number", "rich_text"] },
    { name: PROP.crm.statoAbbonamento, types: ["select", "status"] },
    { name: PROP.crm.tipoCorso, types: ["select"] },
    { name: PROP.crm.codiceAccesso, types: ["rich_text"] },
    { name: PROP.crm.insegnante, types: ["relation"] },
  ],
  teachers: [
    { name: PROP.teachers.nome, types: ["title"] },
    { name: PROP.teachers.username, types: ["rich_text"] },
    { name: PROP.teachers.password, types: ["rich_text"] },
  ],
  piani: [
    { name: PROP.piani.nome, types: ["title"] },
    { name: PROP.piani.mese, types: ["select"] },
    { name: PROP.piani.anno, types: ["number"] },
    { name: PROP.piani.tipoDestinatario, types: ["select"] },
    { name: PROP.piani.insegnante, types: ["relation"] },
    { name: PROP.piani.studenti, types: ["relation"] },
    { name: PROP.piani.stato, types: ["select", "status"] },
    { name: PROP.piani.percentuale, types: ["number"] },
  ],
  routine: [
    { name: PROP.routine.log, types: ["title"] },
    { name: PROP.routine.studente, types: ["relation"] },
    { name: PROP.routine.data, types: ["date"] },
    { name: PROP.routine.completata, types: ["checkbox"] },
    { name: PROP.routine.streak, types: ["number"] },
    { name: PROP.routine.sbloccato, types: ["checkbox"] },
  ],
  valutazioni: [
    { name: PROP.valutazioni.titolo, types: ["title"] },
    { name: PROP.valutazioni.studente, types: ["relation"] },
    { name: PROP.valutazioni.insegnante, types: ["relation"] },
    { name: PROP.valutazioni.data, types: ["date"] },
    { name: PROP.valutazioni.tipo, types: ["select"] },
  ],
} as const;

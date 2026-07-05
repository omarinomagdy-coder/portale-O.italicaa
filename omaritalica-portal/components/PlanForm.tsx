"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const MESI = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre",
];

export type StudentOption = { id: string; name: string };
export type PlanInitial = {
  planId: string;
  nome: string;
  mese: string;
  anno: string;
  livello: string;
  tipoDestinatario: string;
  studentIds: string[];
  argomenti: string;
  obiettivo: string;
  stato: string;
  percentuale: number | null;
};

export default function PlanForm({
  students,
  initial,
}: {
  students: StudentOption[];
  initial?: PlanInitial;
}) {
  const router = useRouter();
  const now = new Date();
  const [nome, setNome] = useState(initial?.nome ?? "");
  const [mese, setMese] = useState(initial?.mese ?? MESI[now.getMonth()]);
  const [anno, setAnno] = useState(initial?.anno ?? String(now.getFullYear()));
  const [livello, setLivello] = useState(initial?.livello ?? "");
  const [tipoDestinatario, setTipoDestinatario] = useState(initial?.tipoDestinatario || "Studente singolo");
  const [studentIds, setStudentIds] = useState<string[]>(initial?.studentIds ?? []);
  const [argomenti, setArgomenti] = useState(initial?.argomenti ?? "");
  const [obiettivo, setObiettivo] = useState(initial?.obiettivo ?? "");
  const [stato, setStato] = useState(initial?.stato || "In corso");
  const [percentuale, setPercentuale] = useState(
    initial?.percentuale != null ? String(initial.percentuale) : ""
  );
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function toggleStudent(id: string) {
    setStudentIds((prev) =>
      tipoDestinatario === "Studente singolo"
        ? [id]
        : prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }

  async function submit() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/piani", {
        method: initial ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: initial?.planId,
          nome, mese, anno, livello, tipoDestinatario,
          studentIds, argomenti, obiettivo, stato,
          percentuale: percentuale === "" ? null : Number(percentuale),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Errore imprevisto");
      setMsg({ ok: true, text: initial ? "Piano aggiornato" : "Piano creato" });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Errore imprevisto" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Nome piano</label>
          <input className="field" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Es. Piano B1 — Luglio" />
        </div>
        <div>
          <label className="label">Mese</label>
          <select className="field" value={mese} onChange={(e) => setMese(e.target.value)}>
            {MESI.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Anno</label>
          <input className="field" type="number" value={anno} onChange={(e) => setAnno(e.target.value)} />
        </div>
        <div>
          <label className="label">Livello</label>
          <input className="field" value={livello} onChange={(e) => setLivello(e.target.value)} placeholder="Es. B1" />
        </div>
        <div>
          <label className="label">Destinatario</label>
          <select
            className="field"
            value={tipoDestinatario}
            onChange={(e) => {
              setTipoDestinatario(e.target.value);
              if (e.target.value === "Studente singolo") setStudentIds((p) => p.slice(0, 1));
            }}
          >
            <option>Studente singolo</option>
            <option>Gruppo</option>
          </select>
        </div>
      </div>

      <div>
        <label className="label">
          {tipoDestinatario === "Gruppo" ? "Studenti del gruppo" : "Studente"}
        </label>
        <div className="flex flex-wrap gap-2">
          {students.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => toggleStudent(s.id)}
              aria-pressed={studentIds.includes(s.id)}
              className={`pill border transition ${
                studentIds.includes(s.id)
                  ? "border-verde bg-verde-tenue text-verde-scuro"
                  : "border-sabbia bg-white text-inchiostro/60 hover:border-verde/50"
              }`}
            >
              {s.name}
            </button>
          ))}
          {students.length === 0 && (
            <p className="text-sm text-inchiostro/50">Nessuno studente collegato al tuo profilo.</p>
          )}
        </div>
      </div>

      <div>
        <label className="label">Argomenti del mese</label>
        <textarea className="field" rows={3} value={argomenti} onChange={(e) => setArgomenti(e.target.value)} placeholder="Un argomento per riga" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="label">Obiettivo finale</label>
          <input className="field" value={obiettivo} onChange={(e) => setObiettivo(e.target.value)} />
        </div>
        <div>
          <label className="label">Percentuale completata</label>
          <input className="field" type="number" min={0} max={100} value={percentuale} onChange={(e) => setPercentuale(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label">Stato</label>
        <select className="field sm:max-w-xs" value={stato} onChange={(e) => setStato(e.target.value)}>
          <option>In corso</option>
          <option>Completato</option>
          <option>In pausa</option>
          <option>Bozza</option>
        </select>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-verde" disabled={busy || studentIds.length === 0} onClick={submit}>
          {busy ? "Salvo…" : initial ? "Aggiorna piano" : "Crea piano"}
        </button>
        {msg && (
          <p className={`text-sm font-medium ${msg.ok ? "text-verde-scuro" : "text-rosso-scuro"}`}>{msg.text}</p>
        )}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const TIPI = ["Giorno", "Settimana", "Mese"] as const;

export default function EvaluationForm({ studentId }: { studentId: string }) {
  const router = useRouter();
  const [tipo, setTipo] = useState<(typeof TIPI)[number]>("Giorno");
  const [argomentoCoperto, setArgomentoCoperto] = useState("");
  const [prossimoArgomento, setProssimoArgomento] = useState("");
  const [livello, setLivello] = useState("");
  const [punteggio, setPunteggio] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/valutazioni", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          tipo,
          argomentoCoperto,
          prossimoArgomento,
          livello,
          punteggio: punteggio ? Number(punteggio) : null,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Errore imprevisto");
      setMsg({ ok: true, text: "Valutazione salvata" });
      setArgomentoCoperto("");
      setProssimoArgomento("");
      setPunteggio("");
      setNote("");
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Errore imprevisto" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2" role="radiogroup" aria-label="Tipo di valutazione">
        {TIPI.map((t) => (
          <button
            key={t}
            role="radio"
            aria-checked={tipo === t}
            onClick={() => setTipo(t)}
            className={`pill border transition ${
              tipo === t
                ? "border-verde bg-verde-tenue text-verde-scuro"
                : "border-sabbia bg-white text-inchiostro/60 hover:border-verde/50"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Argomento coperto</label>
          <input className="field" value={argomentoCoperto} onChange={(e) => setArgomentoCoperto(e.target.value)} />
        </div>
        <div>
          <label className="label">Prossimo argomento</label>
          <input className="field" value={prossimoArgomento} onChange={(e) => setProssimoArgomento(e.target.value)} />
        </div>
        <div>
          <label className="label">Livello attuale</label>
          <input className="field" value={livello} onChange={(e) => setLivello(e.target.value)} placeholder="Es. A2" />
        </div>
        <div>
          <label className="label">Punteggio (0–10)</label>
          <input className="field" type="number" min={0} max={10} value={punteggio} onChange={(e) => setPunteggio(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label">Note</label>
        <textarea className="field" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-verde" disabled={busy} onClick={submit}>
          {busy ? "Salvo…" : "Salva valutazione"}
        </button>
        {msg && (
          <p className={`text-sm font-medium ${msg.ok ? "text-verde-scuro" : "text-rosso-scuro"}`}>{msg.text}</p>
        )}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RoutineToggle({
  studentId,
  studentName,
  initialCompleted,
  initialArgomento,
}: {
  studentId: string;
  studentName: string;
  initialCompleted: boolean;
  initialArgomento?: string;
}) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [argomento, setArgomento] = useState(initialArgomento ?? "");
  const [tempo, setTempo] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [streak, setStreak] = useState<number | null>(null);

  async function submit(nextCompleted: boolean) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/routine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          studentName,
          completed: nextCompleted,
          argomento: argomento || undefined,
          tempoMin: tempo ? Number(tempo) : undefined,
          note: note || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Errore imprevisto");
      setCompleted(nextCompleted);
      setStreak(nextCompleted ? data.streak : 0);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Errore imprevisto");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`arg-${studentId}`}>Argomento del giorno</label>
          <input
            id={`arg-${studentId}`}
            className="field"
            value={argomento}
            onChange={(e) => setArgomento(e.target.value)}
            placeholder="Es. Passato prossimo — verbi in -are"
          />
        </div>
        <div>
          <label className="label" htmlFor={`tempo-${studentId}`}>Tempo impiegato (min)</label>
          <input
            id={`tempo-${studentId}`}
            className="field"
            type="number"
            min={0}
            value={tempo}
            onChange={(e) => setTempo(e.target.value)}
            placeholder="30"
          />
        </div>
      </div>
      <div>
        <label className="label" htmlFor={`note-${studentId}`}>Note insegnante</label>
        <input
          id={`note-${studentId}`}
          className="field"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Facoltative"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {completed ? (
          <>
            <span className="pill bg-verde-tenue text-verde-scuro">✓ Routine di oggi completata</span>
            <button className="btn-fantasma" disabled={busy} onClick={() => submit(false)}>
              Segna come non completata
            </button>
          </>
        ) : (
          <button className="btn-verde" disabled={busy} onClick={() => submit(true)}>
            {busy ? "Salvo…" : "Segna routine completata"}
          </button>
        )}
        {streak !== null && streak > 0 && (
          <span className="pill bg-rosso-tenue text-rosso-scuro">🔥 Streak: {streak}</span>
        )}
      </div>
      {error && <p className="text-sm font-medium text-rosso-scuro">{error}</p>}
    </div>
  );
}

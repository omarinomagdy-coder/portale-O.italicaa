export default function StreakBadge({ streak }: { streak: number }) {
  const active = streak > 0;
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border p-4 ${
        active ? "border-verde/30 bg-verde-tenue" : "border-sabbia bg-white"
      }`}
    >
      <span aria-hidden className="text-3xl">{active ? "🔥" : "🌱"}</span>
      <div>
        <p className="font-display text-2xl font-bold leading-none">
          {streak} {streak === 1 ? "giorno" : "giorni"}
        </p>
        <p className="mt-1 text-xs text-inchiostro/60">
          {active ? "di routine consecutive — continua così!" : "Completa la routine di oggi per iniziare lo streak."}
        </p>
      </div>
    </div>
  );
}

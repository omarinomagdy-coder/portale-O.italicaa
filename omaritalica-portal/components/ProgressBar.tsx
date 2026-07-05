export default function ProgressBar({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs font-semibold text-inchiostro/60">
        <span>Completamento del piano</span>
        <span className="text-verde">{pct}%</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-sabbia" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="h-full rounded-full bg-gradient-to-r from-verde to-verde-chiaro transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

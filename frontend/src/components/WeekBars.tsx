import type { Bar } from "../utils/week";

export default function WeekBars({ bars, unit = "" }: { bars: Bar[]; unit?: string }) {
  const max = Math.max(0, ...bars.map((bar) => bar.value));

  return (
    <div
      role="img"
      aria-label={bars.map((bar) => `${bar.label}: ${bar.value}${unit}`).join(", ")}
      className="flex h-36 items-end justify-between gap-2"
    >
      {bars.map((bar) => {
        const pct = max ? Math.max((bar.value / max) * 100, bar.value > 0 ? 8 : 0) : 0;
        return (
          <div key={bar.label} className="flex h-full flex-1 flex-col items-center gap-2">
            <div className="flex w-3 flex-1 items-end overflow-hidden rounded-full bg-surface-2">
              <div
                className={`w-full rounded-full ${bar.highlight ? "bg-aqua" : "bg-brand"}`}
                style={{ height: `${pct}%` }}
              />
            </div>
            <span className={`text-xs ${bar.highlight ? "font-semibold text-ink" : "text-ink-muted"}`}>
              {bar.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

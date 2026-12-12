export type SeatState = "free" | "booked" | "inactive";

interface Props {
  name: string;
  capacity: number;
  state: SeatState;
  selected?: boolean;
  badge?: { text: string; className: string };
  note?: string;
  calling?: boolean;
  onSelect: () => void;
}

function Chairs({ count, vertical, tone }: { count: number; vertical?: boolean; tone: string }) {
  return (
    <div className={`flex gap-2 ${vertical ? "flex-col" : ""}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`block rounded-md ${vertical ? "h-8 w-3.5" : "h-3.5 w-8"} ${tone}`} />
      ))}
    </div>
  );
}

export default function SeatTable({ name, capacity, state, selected, badge, note, calling, onSelect }: Props) {
  const cap = Math.min(Math.max(capacity, 1), 12);
  const sides = cap >= 3 ? 1 : 0;
  const rest = cap - sides * 2;
  const top = Math.ceil(rest / 2);
  const bottom = Math.floor(rest / 2);
  const tone =
    calling ? "bg-danger animate-pulse" : state === "booked" ? "bg-brand" : state === "inactive" ? "bg-surface-2" : "bg-surface-3";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={!!selected}
      aria-label={`${calling ? "Calling. " : ""}${badge ? badge.text + ". " : ""}${note ? note + ". " : ""}Table ${name}, seats ${capacity}, ${state === "booked" ? "booked" : state === "inactive" ? "inactive" : "free"}`}
      className={`group mx-auto flex flex-col items-center gap-2 rounded-2xl p-2 transition-colors ${
        selected ? "bg-aqua/10 ring-2 ring-aqua" : "hover:bg-surface/60"
      } ${state === "inactive" ? "opacity-50" : ""}`}
    >
      {top > 0 && <Chairs count={top} tone={tone} />}
      <div className="flex items-center gap-2">
        {sides > 0 && <Chairs count={1} vertical tone={tone} />}
        <div className={`table-top relative flex h-28 w-36 flex-col items-center justify-center rounded-xl border bg-surface-2 shadow-sm ${calling ? "border-danger ring-2 ring-danger" : "border-line"}`}>
          {badge && <span className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-xs font-semibold ${badge.className}`}>{badge.text}</span>}
          {!badge && state === "booked" && (
            <span className="absolute right-2 top-2 rounded-full bg-warn/15 px-2 py-0.5 text-xs font-semibold text-warn">
              Booked
            </span>
          )}
          {state === "inactive" && (
            <span className="absolute right-2 top-2 rounded-full bg-surface-3 px-2 py-0.5 text-xs text-ink-muted">
              Inactive
            </span>
          )}
          <span className="mt-3 font-display text-base font-semibold">Table {name}</span>
          <span className="text-xs text-ink-muted">seats {capacity}</span>
          {note && <span className="text-xs text-warn">{note}</span>}
        </div>
        {sides > 0 && <Chairs count={1} vertical tone={tone} />}
      </div>
      {bottom > 0 && <Chairs count={bottom} tone={tone} />}
    </button>
  );
}
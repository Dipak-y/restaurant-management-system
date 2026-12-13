export type SeatState = "free" | "booked" | "inactive";

interface Props {
  name: string;
  capacity: number;
  state: SeatState;
  calling?: boolean;
  badge?: { text: string; className: string };
  note?: string;
  selected?: boolean;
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

export default function SeatTable({ name, capacity, state, calling, badge, note, selected, onSelect }: Props) {
  const cap = Math.min(Math.max(capacity, 1), 12);
  const sides = cap >= 3 ? 1 : 0;
  const rest = cap - sides * 2;
  const top = Math.ceil(rest / 2);
  const bottom = Math.floor(rest / 2);
  const tone =
    state === "booked" ? "bg-brand" : state === "inactive" ? "bg-surface-2" : "bg-surface-3";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={!!selected}
      aria-label={`Table ${name}, seats ${capacity}, ${state === "booked" ? "booked" : state === "inactive" ? "inactive" : "free"}`}
      className={`group mx-auto flex flex-col items-center gap-2 rounded-2xl p-2 transition-colors ${
        selected ? "bg-aqua/10 ring-2 ring-aqua" : "hover:bg-surface/60"
      } ${state === "inactive" ? "opacity-50" : ""}`}
    >
      {top > 0 && <Chairs count={top} tone={tone} />}
      <div className="flex items-center gap-2">
        {sides > 0 && <Chairs count={1} vertical tone={tone} />}
        <div className="relative flex h-24 w-32 flex-col items-center justify-center rounded-xl border border-line bg-surface-2 shadow-sm">
          {badge ? (
            <span className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-xs font-semibold ${badge.className}`}>
              {badge.text}
            </span>
          ) : state === "booked" && (
            <span className="absolute right-2 top-2 rounded-full bg-warn/15 px-2 py-0.5 text-xs font-semibold text-warn">
              Booked
            </span>
          )}
          {state === "inactive" && (
            <span className="absolute right-2 top-2 rounded-full bg-surface-3 px-2 py-0.5 text-xs text-ink-muted">
              Inactive
            </span>
          )}
          <span className="font-display text-base font-semibold">Table {name}</span>
          <span className="text-xs text-ink-muted">seats {capacity}</span>
          {note && <span className="text-xs text-ink-muted">{note}</span>}
          {calling && <span className="sr-only">Calling staff</span>}
        </div>
        {sides > 0 && <Chairs count={1} vertical tone={tone} />}
      </div>
      {bottom > 0 && <Chairs count={bottom} tone={tone} />}
    </button>
  );
}

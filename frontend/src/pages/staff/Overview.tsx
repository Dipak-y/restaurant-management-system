import { useState } from "react";
import { PhoneCall } from "lucide-react";
import SeatTable from "../../components/SeatTable";
import OrderCard, { Order, isOpen } from "./OrderCard";

export interface Floor {
  tables: { id: number; table_number: string; capacity: number; section: string; status: string; is_active: boolean }[];
  reservations: { id: number; table_id: number; customer_name: string; reservation_time: string; number_of_guests: number; status: string }[];
  calls: { id: number; table_number: string; section?: string; created_at: string }[];
}

interface Props {
  floor: Floor; orders: Order[]; busy: number | null; date: string; time: string;
  onWhen: (date: string, time: string) => void;
  onAction: (id: number, action: "verify" | "serve") => void;
  onAttend: (id: number) => void;
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (t: string) => new Date(`2000-01-01T${t}`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export default function Overview({ floor, orders, busy, date, time, onWhen, onAction, onAttend }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const open = orders.filter(isOpen);
  const table = floor.tables.find(t => t.id === selected);
  const shown = table ? open.filter(o => o.table === table.id) : open;
  const now = minutes(time);
  const bookings = floor.reservations.filter(r => r.table_id === selected);
  const input = "rounded-lg border border-line px-3 py-2 text-sm";

  return (
    <div className="space-y-5">
      {!!floor.calls.length && (
        <section aria-label="Incoming waiter calls" className="rounded-2xl border border-danger/50 bg-danger/10 p-4 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-danger">
            <PhoneCall size={19} className="animate-pulse" aria-hidden="true" />
            <h2 className="font-semibold">Waiter calls ringing</h2>
            <span className="rounded-full bg-danger-solid px-2 py-0.5 text-xs font-bold text-white">{floor.calls.length}</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {floor.calls.map(c => (
              <div key={c.id} role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-danger/40 bg-surface p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-danger-solid/15 text-danger"><PhoneCall size={19} className="animate-pulse" aria-hidden="true" /></span>
                  <span className="min-w-0">
                    <strong className="block truncate text-sm">Table {c.table_number}</strong>
                    <small className="block truncate text-ink-muted">{c.section || "Restaurant floor"} - needs assistance</small>
                  </span>
                </div>
                <button onClick={() => onAttend(c.id)} className="shrink-0 rounded-lg bg-danger-solid px-3 py-2 text-sm font-semibold text-white hover:brightness-110">Attend</button>
              </div>
            ))}
          </div>
        </section>
      )}

    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input type="date" aria-label="Reservation date" className={input} value={date} onChange={e => onWhen(e.target.value, time)} />
          <input type="time" aria-label="Reservation time" className={input} value={time} onChange={e => onWhen(date, e.target.value)} />
          <button className={input} onClick={() => onWhen("", "")}>Now</button>
          <span className="text-xs text-ink-muted">Booked: 1 hour before to 2 hours after a reservation</span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-4">
          {floor.tables.map(t => {
            const list = floor.reservations.filter(r => r.table_id === t.id);
            const current = list.find(r => now >= minutes(r.reservation_time) - 60 && now <= minutes(r.reservation_time) + 120);
            const next = list.find(r => minutes(r.reservation_time) > now);
            const mine = open.filter(o => o.table === t.id);
            const calling = floor.calls.some(c => c.table_number === t.table_number);
            const inactive = !t.is_active || t.status === "INACTIVE";
            const booked = !!current || t.status === "RESERVED";
            const badge = calling ? { text: "Calling", className: "bg-danger-solid text-white" }
              : booked ? { text: "Booked", className: "bg-warn/15 text-warn" }
              : mine.some(o => o.status === "READY") ? { text: "Ready", className: "bg-ok/15 text-ok" }
              : mine.length ? { text: `${mine.length} order${mine.length > 1 ? "s" : ""}`, className: "bg-brand/20 text-aqua" }
              : undefined;
            return (
              <SeatTable key={t.id} name={t.table_number} capacity={t.capacity} calling={calling} badge={badge}
                note={current ? `at ${clock(current.reservation_time)}` : next ? `Next ${clock(next.reservation_time)}` : undefined}
                state={inactive ? "inactive" : booked || mine.length ? "booked" : "free"}
                selected={selected === t.id} onSelect={() => setSelected(selected === t.id ? null : t.id)} />
            );
          })}
        </div>
      </section>

      <aside className="space-y-3 rounded-2xl border border-line bg-surface p-4 xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:self-start xl:overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{table ? `Table ${table.table_number} orders` : "Open orders"}</h2>
          {table && <button className="text-sm text-aqua underline" onClick={() => setSelected(null)}>Show all</button>}
        </div>
        {bookings.map(r => (
          <p key={r.id} className="rounded-lg bg-warn/15 p-3 text-sm text-warn">
            {clock(r.reservation_time)}: {r.customer_name}, {r.number_of_guests} guests ({r.status.toLowerCase()})
          </p>
        ))}
        {shown.map(o => <OrderCard key={o.id} order={o} busy={busy} onAction={onAction} />)}
        {!shown.length && <p className="rounded-xl bg-surface p-5 text-center text-sm text-ink-muted">No open orders.</p>}
      </aside>
    </div>
    </div>
  );
}

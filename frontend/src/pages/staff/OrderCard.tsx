import { CheckCircle } from "lucide-react";

export interface Order {
  id: number; order_number: string; table: number; table_number: string;
  customer_name: string; customer_phone: string; status: string; notes: string; created_at: string;
  items: { id: number; menu_item_name: string; quantity: number; subtotal: string; special_instructions: string }[];
}

export const isOpen = (o: Order) => !["SERVED", "COMPLETED", "CANCELLED"].includes(o.status);

const TONE: Record<string, string> = {
  PENDING: "bg-brand/20 text-aqua", VERIFIED: "bg-info/15 text-info", PREPARING: "bg-warn/15 text-warn",
  READY: "bg-ok/15 text-ok", COMPLETED: "bg-surface-3 text-ink-muted", CANCELLED: "bg-danger/15 text-danger",
};

export default function OrderCard({ order, busy, onAction }: { order: Order; busy: number | null; onAction: (id: number, action: "verify" | "serve") => void }) {
  const total = order.items.reduce((sum, item) => sum + Number(item.subtotal), 0);
  const action = order.status === "PENDING" ? "verify" : order.status === "READY" ? "serve" : null;
  return (
    <article className="rounded-xl border border-line bg-surface p-4 transition-transform hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">Table {order.table_number}</h3>
          <p className="text-xs text-ink-muted">#{order.order_number.slice(0, 8)}, {new Date(order.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p>
          <p className="text-xs text-ink-muted">{order.customer_name || "Guest"} {order.customer_phone}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${TONE[order.status] ?? "bg-surface-2"}`}>{order.status}</span>
      </div>
      <ul className="my-3 space-y-1 border-y border-line py-3 text-sm">
        {order.items.map(item => (
          <li key={item.id} className="flex justify-between gap-3">
            <span>{item.quantity} × {item.menu_item_name}{item.special_instructions && <em className="block text-xs text-ink-muted">{item.special_instructions}</em>}</span>
            <span className="whitespace-nowrap">Rs. {item.subtotal}</span>
          </li>
        ))}
      </ul>
      {order.notes && <p className="mb-2 text-xs text-warn">Note: {order.notes}</p>}
      <div className="flex items-center justify-between gap-2">
        <strong className="text-sm">Rs. {total.toFixed(2)}</strong>
        {action && (
          <button onClick={() => onAction(order.id, action)} disabled={busy !== null}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${action === "verify" ? "bg-ok-solid" : "bg-brand hover:bg-brand-hover"}`}>
            <CheckCircle size={16} />{action === "verify" ? "Verify order" : "Mark as served"}
          </button>
        )}
      </div>
    </article>
  );
}
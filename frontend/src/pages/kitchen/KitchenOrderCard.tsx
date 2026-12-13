import { Check, Play } from "lucide-react";

export interface KitchenOrderItem {
  id: number;
  order_item: number;
  menu_item_name: string;
  quantity: number;
  status: "PENDING" | "PREPARING" | "READY" | "SERVED";
  notes: string;
}

export interface KitchenOrder {
  id: number;
  order: number;
  order_number: string;
  table_number: string;
  status: string;
  notes: string;
  received_at: string;
  updated_at: string;
  order_status: "VERIFIED" | "PREPARING" | "READY" | "SERVED" | "COMPLETED" | "CANCELLED";
  order_notes: string;
  items: KitchenOrderItem[];
}

export const isLive = (order: KitchenOrder) => ["VERIFIED", "PREPARING"].includes(order.order_status);
export const isReady = (order: KitchenOrder) => order.order_status === "READY";
export const isDone = (order: KitchenOrder) => ["SERVED", "COMPLETED"].includes(order.order_status);

const ITEM_TONE: Record<KitchenOrderItem["status"], string> = {
  PENDING: "bg-brand/20 text-aqua",
  PREPARING: "bg-warn/15 text-warn",
  READY: "bg-ok/15 text-ok",
  SERVED: "bg-surface-3 text-ink-muted",
};

interface Props {
  order: KitchenOrder;
  busy: boolean;
  onItem: (id: number, status: "PREPARING" | "READY") => void;
  onStartAll: (order: KitchenOrder) => void;
}

export default function KitchenOrderCard({ order, busy, onItem, onStartAll }: Props) {
  const pending = order.items.filter(item => item.status === "PENDING").length;
  const preparing = order.items.filter(item => item.status === "PREPARING").length;
  const completed = order.items.length - pending - preparing;

  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">Table {order.table_number}</h3>
          <p className="text-xs text-ink-muted">
            #{order.order_number.slice(0, 8)} · {new Date(order.received_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
          </p>
        </div>
        <span className="rounded-full bg-info/15 px-3 py-1 text-xs font-semibold text-info">
          {order.order_status === "VERIFIED" ? "New order" : order.order_status}
        </span>
      </header>

      {(order.order_notes || order.notes) && (
        <p className="mt-3 rounded-lg bg-warn/10 p-2 text-sm text-warn">Note: {order.order_notes || order.notes}</p>
      )}

      <ul className="my-3 space-y-2 border-y border-line py-3">
        {order.items.map(item => (
          <li key={item.id} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium">{item.quantity} × {item.menu_item_name}</p>
              {item.notes && <p className="text-xs text-ink-muted">{item.notes}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ITEM_TONE[item.status]}`}>
                {item.status[0] + item.status.slice(1).toLowerCase()}
              </span>
              {item.status === "PENDING" && (
                <button type="button" onClick={() => onItem(item.id, "PREPARING")} disabled={busy}
                  aria-label={`Start ${item.menu_item_name}`} title="Start preparing"
                  className="rounded-lg bg-brand p-2 text-white disabled:opacity-50">
                  <Play size={16} />
                </button>
              )}
              {item.status === "PREPARING" && (
                <button type="button" onClick={() => onItem(item.id, "READY")} disabled={busy}
                  aria-label={`Mark ${item.menu_item_name} ready`} title="Mark ready"
                  className="rounded-lg bg-ok-solid p-2 text-white disabled:opacity-50">
                  <Check size={16} />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {pending > 0 && (
        <button type="button" onClick={() => onStartAll(order)} disabled={busy}
          className="w-full rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50">
          Start all pending items ({pending})
        </button>
      )}
      <p className="mt-2 text-xs text-ink-muted">{preparing} preparing · {completed} ready or served</p>
    </article>
  );
}

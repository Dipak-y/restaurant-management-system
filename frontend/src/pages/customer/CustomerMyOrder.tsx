import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChefHat, ClipboardList, LoaderCircle, Utensils } from "lucide-react";
import api from "../../services/api";

interface TrackedOrder {
  order_number: string;
  table_number: string;
  customer_name: string;
  status: string;
  created_at: string;
  tracking_token: string;
  items: { id: number; menu_item_name: string; quantity: number }[];
}

const stages = ["PENDING", "VERIFIED", "PREPARING", "READY", "SERVED", "COMPLETED"];
const stageLabels = ["Received", "Confirmed", "Preparing", "Ready", "Served"];

export default function CustomerMyOrder() {
  const { qrToken = "" } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/orders/my-order/", { params: { table_token: qrToken } })
      .then((response) => { if (active) setOrder(response.data); })
      .catch((err) => {
        if (active) setError(err.response?.data?.detail || "Unable to load your order.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [qrToken]);

  useEffect(() => {
    if (!order?.tracking_token) return;
    const socket = new WebSocket(
      `ws://127.0.0.1:8000/ws/orders/?customer_token=${encodeURIComponent(order.tracking_token)}`
    );
    socket.onmessage = async (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "order_updated") {
          const response = await api.get("/orders/my-order/", { params: { table_token: qrToken } });
          setOrder(response.data);
        }
      } catch (err) {
        console.error("Customer order update failed:", err);
      }
    };
    return () => socket.close();
  }, [order?.tracking_token, qrToken]);

  const currentStage = order ? stages.indexOf(order.status) : -1;
  const cancelled = order?.status === "CANCELLED";

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6">
      <main className="mx-auto max-w-2xl">
        <button onClick={() => navigate(`/table/${qrToken}/menu`)} className="mb-6 flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-ink">
          <ArrowLeft size={17} /> Back to menu
        </button>
        <section className="rounded-2xl bg-surface p-6 shadow-sm sm:p-9">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/20 text-aqua"><ClipboardList size={23} /></div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-aqua">Your meal, in progress</p>
          <h1 className="mb-2 text-3xl font-bold text-ink">Track your order</h1>
          {loading ? (
            <div className="flex items-center gap-2 py-5 text-sm text-ink-muted"><LoaderCircle className="animate-spin" size={18} /> Loading your order…</div>
          ) : order ? (
            <p className="text-sm text-ink-muted">Here is the latest order for your table.</p>
          ) : (
            <div className="mt-5 rounded-xl bg-surface-2 p-4">
              <p role="status" className="text-sm text-ink-muted">{error || "No order has been placed at this table yet."}</p>
              <button onClick={() => navigate(`/table/${qrToken}/menu`)} className="mt-4 rounded-xl bg-brand px-5 py-3 font-semibold text-white">Browse menu</button>
            </div>
          )}
        </section>

        {order && <section className="mt-5 rounded-2xl bg-surface p-6 shadow-sm sm:p-8" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
            <div><p className="text-sm text-ink-muted">Order</p><h2 className="mt-1 text-xl font-bold">#{order.order_number.slice(0, 8)}</h2><p className="mt-1 text-sm text-ink-muted">Table {order.table_number}</p></div>
            <span className="rounded-full bg-brand/20 px-3 py-1.5 text-sm font-bold text-aqua">{order.status.replaceAll("_", " ")}</span>
          </div>
          {cancelled ? <p className="mt-5 rounded-xl bg-danger/15 p-4 text-sm text-danger">This order was cancelled. Please ask a member of staff for help.</p> : <div className="mt-7 grid grid-cols-5 gap-2">
            {stageLabels.map((label, index) => {
              const done = index <= currentStage;
              const Icon = index < 2 ? ClipboardList : index < 4 ? ChefHat : Utensils;
              return <div key={label} className="text-center">
                <div className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full ${done ? "bg-brand text-white" : "bg-surface-2 text-ink-faint"}`}><Icon size={17} /></div>
                <span className={`text-[11px] font-semibold sm:text-xs ${done ? "text-ink" : "text-ink-faint"}`}>{label}</span>
              </div>;
            })}
          </div>}
          <div className="mt-7 border-t border-line pt-5">
            <h3 className="mb-3 font-semibold">Items in this order</h3>
            <div className="space-y-2">{order.items.map((item) => <div key={item.id} className="flex justify-between text-sm"><span>{item.menu_item_name}</span><span className="text-ink-muted">× {item.quantity}</span></div>)}</div>
          </div>
        </section>}
      </main>
    </div>
  );
}

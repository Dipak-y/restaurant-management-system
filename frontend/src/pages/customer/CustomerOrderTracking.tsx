import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChefHat, ClipboardList, Search, Utensils } from "lucide-react";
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

const stages = ["PENDING", "VERIFIED", "PREPARING", "READY", "COMPLETED"];
const stageLabels = ["Received", "Confirmed", "Preparing", "Ready", "Served"];

export default function CustomerOrderTracking() {
  const { qrToken } = useParams();
  const navigate = useNavigate();
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
  if (!order?.tracking_token) return;

  const socket = new WebSocket(
    `ws://127.0.0.1:8000/ws/orders/?customer_token=${encodeURIComponent(
      order.tracking_token
    )}`
  );

  socket.onopen = () => {
    console.log("Customer WebSocket connected");
  };

  socket.onmessage = async (event) => {
    try {
      const data = JSON.parse(event.data);

      if (data.type === "order_updated") {
        const response = await api.post("/orders/my-order/", {
          order_number: order.order_number,
          customer_phone: phone.trim(),
        });

        setOrder(response.data);
      }
    } catch (error) {
      console.error("Customer order update failed:", error);
    }
  };

  socket.onerror = (error) => {
    console.error("Customer WebSocket error:", error);
  };

  socket.onclose = () => {
    console.log("Customer WebSocket disconnected");
  };

  return () => socket.close();
}, [order?.tracking_token]);

  const lookupOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const response = await api.post("/orders/my-order/", {
        order_number: orderNumber.trim(),
        customer_phone: phone.trim(),
      });
      setOrder(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "We couldn't find that order. Check the details and try again.");
    } finally {
      setLoading(false);
    }
  };

  const currentStage = order ? stages.indexOf(order.status) : -1;
  const cancelled = order?.status === "CANCELLED";

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6">
      <main className="mx-auto max-w-2xl">
        <button onClick={() => navigate(`/table/${qrToken}`)} className="mb-6 flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900">
          <ArrowLeft size={17} /> Back to menu
        </button>
        <section className="rounded-2xl bg-white p-6 shadow-sm sm:p-9">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600"><ClipboardList size={23} /></div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-orange-600">Your meal, in progress</p>
          <h1 className="mb-2 text-3xl font-bold text-gray-900">Track your order</h1>
          <p className="mb-7 text-sm text-gray-500">Enter the order number and phone number used at checkout.</p>
          <form onSubmit={lookupOrder} className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-gray-700">Order number
              <input required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="Paste your order number" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal" />
            </label>
            <label className="text-sm font-semibold text-gray-700">Phone number
              <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Your checkout phone" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal" />
            </label>
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{error}</p>}
            <button disabled={loading} className="flex items-center justify-center gap-2 rounded-xl bg-black px-5 py-3 font-semibold text-white disabled:opacity-60 sm:col-span-2">
              <Search size={17} /> {loading ? "Looking up order…" : "Find my order"}
            </button>
          </form>
        </section>

        {order && <section className="mt-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div><p className="text-sm text-gray-500">Order</p><h2 className="mt-1 text-xl font-bold">#{order.order_number.slice(0, 8)}</h2><p className="mt-1 text-sm text-gray-500">Table {order.table_number}</p></div>
            <span className="rounded-full bg-orange-100 px-3 py-1.5 text-sm font-bold text-orange-700">{order.status.replaceAll("_", " ")}</span>
          </div>
          {cancelled ? <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">This order was cancelled. Please ask a member of staff for help.</p> : <div className="mt-7 grid grid-cols-5 gap-2">
            {stageLabels.map((label, index) => {
              const done = index <= currentStage;
              const Icon = index < 2 ? ClipboardList : index < 4 ? ChefHat : Utensils;
              return <div key={label} className="text-center">
                <div className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full ${done ? "bg-orange-600 text-white" : "bg-gray-100 text-gray-400"}`}><Icon size={17} /></div>
                <span className={`text-[11px] font-semibold sm:text-xs ${done ? "text-gray-900" : "text-gray-400"}`}>{label}</span>
              </div>;
            })}
          </div>}
          <div className="mt-7 border-t border-slate-200 pt-5">
            <h3 className="mb-3 font-semibold">Items in this order</h3>
            <div className="space-y-2">{order.items.map((item) => <div key={item.id} className="flex justify-between text-sm"><span>{item.menu_item_name}</span><span className="text-gray-500">× {item.quantity}</span></div>)}</div>
          </div>
        </section>}
      </main>
    </div>
  );
}

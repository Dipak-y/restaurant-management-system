import { useEffect, useMemo, useState } from "react";
import { BarChart3, RefreshCw, ShoppingBag, TrendingUp } from "lucide-react";
import api from "../../services/api";

interface SalesRecord {
  date: string;
  revenue: number | string;
  total_orders: number;
}

interface SalesOrder {
  id: number;
  status: string;
  items: { menu_item_name: string; quantity: number; subtotal: string }[];
}

const currency = (value: number) =>
  new Intl.NumberFormat("en-NP", { style: "currency", currency: "NPR", maximumFractionDigits: 0 }).format(value);

export default function AnalyticsManager() {
  const [sales, setSales] = useState<SalesRecord[]>([]);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"Tracking" | "Channels" | "Best sellers">("Tracking");

  const fetchSales = async () => {
    try {
      setLoading(true);
      setError("");
      const [salesResponse, ordersResponse] = await Promise.all([
        api.get("dashboard/sales/"),
        api.get("/orders/list/"),
      ]);
      const salesData = salesResponse.data;
      const ordersData = ordersResponse.data;
      setSales(Array.isArray(salesData) ? salesData : salesData.results || []);
      setOrders(Array.isArray(ordersData) ? ordersData : ordersData.results || []);
    } catch (err) {
      console.error("Sales page error:", err);
      setError("Unable to load sales data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSales(); }, []);

  const totals = useMemo(() => {
    const revenue = sales.reduce((sum, item) => sum + Number(item.revenue || 0), 0);
    const count = sales.reduce((sum, item) => sum + Number(item.total_orders || 0), 0);
    return { revenue, count, average: count ? revenue / count : 0 };
  }, [sales]);

  const chartData = sales.slice(-7);
  const maxRevenue = Math.max(...chartData.map((item) => Number(item.revenue || 0)), 1);
  const bestSellers = useMemo(() => {
    const totalsByItem = new Map<string, { quantity: number; revenue: number }>();
    orders.filter((order) => order.status !== "CANCELLED").forEach((order) => order.items.forEach((item) => {
      const current = totalsByItem.get(item.menu_item_name) || { quantity: 0, revenue: 0 };
      current.quantity += Number(item.quantity || 0);
      current.revenue += Number(item.subtotal || 0);
      totalsByItem.set(item.menu_item_name, current);
    }));
    return [...totalsByItem.entries()].sort((a, b) => b[1].quantity - a[1].quantity).slice(0, 8);
  }, [orders]);
  const topQuantity = Math.max(1, ...bestSellers.map(([, item]) => item.quantity));

  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-brand">Performance</p><h1 className="text-3xl font-semibold">Sales</h1><p className="mt-1 text-sm text-ink-muted">Track what’s working and where your sales come from.</p></div>
      <button onClick={fetchSales} disabled={loading} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium hover:bg-surface-2 disabled:opacity-60"><RefreshCw size={15} className={loading ? "animate-spin" : ""}/>Refresh</button>
    </div>

    <div className="flex gap-5 border-b border-line" role="tablist" aria-label="Sales views">
      {(["Tracking", "Channels", "Best sellers"] as const).map((name) => <button key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)} className={`border-b-2 px-1 pb-3 text-sm font-medium transition ${tab === name ? "border-brand text-ink" : "border-transparent text-ink-muted hover:text-ink"}`}>{name}</button>)}
    </div>
    {error && <div className="rounded-xl bg-danger/15 p-4 text-sm text-danger">{error}</div>}

    {tab === "Tracking" && <>
      <div className="grid gap-4 sm:grid-cols-3">
        {[{ label: "Total revenue", value: currency(totals.revenue), Icon: TrendingUp }, { label: "Orders", value: totals.count.toLocaleString(), Icon: ShoppingBag }, { label: "Average order value", value: currency(totals.average), Icon: BarChart3 }].map(({ label, value, Icon }) => <div key={label} className="rounded-2xl border border-line bg-surface p-5"><div className="flex items-center justify-between"><p className="text-sm text-ink-muted">{label}</p><Icon size={18} className="text-brand"/></div><p className="mt-4 text-2xl font-semibold">{value}</p></div>)}
      </div>
      <section className="rounded-2xl border border-line bg-surface p-5 md:p-6">
        <div className="mb-6 flex items-center justify-between"><div><h2 className="font-semibold">Taking orders</h2><p className="mt-1 text-xs text-ink-muted">Revenue from the latest 7 recorded sales dates</p></div><span className="rounded-full bg-surface-2 px-3 py-1.5 text-xs text-ink-muted">7 days</span></div>
        {loading ? <div className="grid h-56 place-items-center text-sm text-ink-muted">Loading sales…</div> : chartData.length === 0 ? <div className="grid h-56 place-items-center text-sm text-ink-muted">No completed sales data available yet.</div> : <div className="flex h-56 items-end gap-3 border-b border-line px-1 sm:gap-5">{chartData.map((item, index) => { const revenue = Number(item.revenue || 0); const height = Math.max((revenue / maxRevenue) * 100, 3); return <div key={item.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="max-w-full truncate text-[10px] text-ink-faint sm:text-xs">{currency(revenue)}</span><div className={`w-2.5 rounded-t-full sm:w-3 ${index === chartData.length - 1 ? "bg-ink-muted" : "bg-brand"}`} style={{ height: `${height}%` }} title={`${item.date}: ${currency(revenue)}`}/><span className="pb-2 text-[10px] text-ink-muted sm:text-xs">{new Date(`${item.date}T00:00:00`).toLocaleDateString("en", { weekday: "short" })}</span></div>; })}</div>}
      </section>
      <section className="rounded-2xl border border-line bg-surface p-5"><h2 className="font-semibold">Daily sales details</h2><div className="mt-3 divide-y divide-line">{sales.slice(-5).reverse().map((item) => <div key={item.date} className="flex justify-between py-3 text-sm"><span className="text-ink-muted">{new Date(`${item.date}T00:00:00`).toLocaleDateString()}</span><span>{item.total_orders} orders</span><strong>{currency(Number(item.revenue || 0))}</strong></div>)}</div></section>
    </>}

    {tab === "Channels" && <section className="rounded-2xl border border-line bg-surface p-6"><h2 className="font-semibold">Sales channels</h2><p className="mt-1 text-sm text-ink-muted">Compare revenue by ordering channel.</p><div className="mt-6 rounded-xl border border-dashed border-line p-8 text-center"><p className="font-medium">Channel breakdown isn’t available yet</p><p className="mt-2 text-sm text-ink-muted">Orders currently don’t record a sales channel, so this view needs channel data before it can show a reliable comparison.</p></div></section>}

    {tab === "Best sellers" && <section className="rounded-2xl border border-line bg-surface p-5 md:p-6"><div className="mb-5"><h2 className="font-semibold">Best sellers</h2><p className="mt-1 text-sm text-ink-muted">Most ordered menu items across non-cancelled orders.</p></div>{loading ? <p className="py-10 text-center text-sm text-ink-muted">Loading menu sales…</p> : bestSellers.length === 0 ? <p className="py-10 text-center text-sm text-ink-muted">No item sales data available yet.</p> : <div className="space-y-4">{bestSellers.map(([name, item], index) => <div key={name} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-3"><span className="text-xs text-ink-faint">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0"><div className="mb-1.5 flex justify-between gap-2 text-sm"><span className="truncate font-medium">{name}</span><span className="shrink-0 text-ink-muted">{item.quantity} sold</span></div><div className="h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-brand" style={{ width: `${(item.quantity / topQuantity) * 100}%` }}/></div></div><strong className="text-sm">{currency(item.revenue)}</strong></div>)}</div>}</section>}
  </div>;
}

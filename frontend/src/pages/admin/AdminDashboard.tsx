import "./AdminGlass.css";
import { useEffect, useId, useState } from "react";
import MenuManager from "./MenuManager";
import OrdersManager from "./OrdersManager";
import StaffManager from "./StaffManager";
import TablesManager from "./TablesManager";
import ReservationsManager from "./ReservationsManager";
import AnalyticsManager from "./AnalyticsManager";
import ReportsManager from "./ReportsManager";
import SettingsManager from "./SettingsManager";
import AttendanceManager from "./AttendanceManager";
import {
  Award,
  Armchair,
  BadgeCheck,
  Bell,
  BellRing,
  CalendarCheck,
  ChartNoAxesCombined,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  CircleX,
  ConciergeBell,
  CookingPot,
  Clock3,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  ReceiptText,
  RefreshCw,
  Settings,
  ShoppingBag,
  Soup,
  TrendingUp,
  Users,
  Utensils,
  UtensilsCrossed,
  X,
} from "lucide-react";
import api from "../../services/api";
import { lastSevenDays } from "../../utils/week";


/* ---------- Small dependency-free SVG charts ---------- */
function curve(points: [number, number][]) {
  return points.reduce((path, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = points[i - 1];
    const mid = (px + x) / 2;
    return `${path} C${mid},${py} ${mid},${y} ${x},${y}`;
  }, "");
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const id = useId();
  const max = Math.max(1, ...values);
  const points = values.map((v, i): [number, number] => [(i / Math.max(1, values.length - 1)) * 100, 28 - (v / max) * 24]);
  const line = curve(points);
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-10 w-full" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L100,32 L0,32 Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}

interface Slice { label: string; value: number; color: string }

function Donut({ slices, centerLabel }: { slices: Slice[]; centerLabel: string }) {
  const total = slices.reduce((n, s) => n + s.value, 0);
  let offset = 25; // start at 12 o'clock
  return (
    <div className="relative h-44 w-44 shrink-0">
      <svg viewBox="0 0 42 42" className="h-full w-full" role="img" aria-label={slices.map(s => `${s.label}: ${s.value}`).join(", ")}>
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="rgb(255 255 255 / 0.06)" strokeWidth="5" />
        {total > 0 && slices.filter(s => s.value > 0).map(s => {
          const length = (s.value / total) * 100;
          const circle = (
            <circle key={s.label} cx="21" cy="21" r="15.9155" fill="none" stroke={s.color} strokeWidth="5"
              strokeDasharray={`${Math.max(length - 1, 0.5)} ${100 - Math.max(length - 1, 0.5)}`} strokeDashoffset={offset} />
          );
          offset -= length;
          return circle;
        })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="text-xs text-ink-muted">{centerLabel}</span>
        <span className="font-display text-3xl font-semibold">{total}</span>
      </div>
    </div>
  );
}

function LineArea({ labels, values, format }: { labels: string[]; values: number[]; format: (n: number) => string }) {
  const id = useId();
  const W = 520, H = 190, L = 52, B = 26, T = 10;
  const top = Math.max(1, ...values);
  const x = (i: number) => L + (i / Math.max(1, values.length - 1)) * (W - L - 8);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const points = values.map((v, i): [number, number] => [x(i), y(v)]);
  const line = curve(points);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-52 w-full" role="img" aria-label={labels.map((l, i) => `${l}: ${format(values[i])}`).join(", ")}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-brand)" stopOpacity="0.4" />
          <stop offset="100%" stopColor="var(--color-brand)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map(t => (
        <g key={t}>
          <line x1={L} x2={W - 8} y1={y(top * t)} y2={y(top * t)} stroke="rgb(255 255 255 / 0.08)" />
          <text x={L - 8} y={y(top * t) + 4} textAnchor="end" fontSize="10" fill="var(--color-ink-faint)">{format(Math.round(top * t))}</text>
        </g>
      ))}
      <path d={`${line} L${x(values.length - 1)},${H - B} L${x(0)},${H - B} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="var(--color-brand)" strokeWidth="2.5" strokeLinecap="round" />
      {points.map(([px, py], i) => (
        <g key={labels[i]}>
          <circle cx={px} cy={py} r={i === values.length - 1 ? 4.5 : 3} fill="var(--color-canvas)" stroke="var(--color-aqua)" strokeWidth="2" />
          <text x={px} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--color-ink-muted)">{labels[i]}</text>
        </g>
      ))}
    </svg>
  );
}

function Columns({ items }: { items: { label: string; value: number; color: string }[] }) {
  const max = Math.max(1, ...items.map(i => i.value));
  return (
    <div className="flex h-48 items-end justify-around gap-3" role="img" aria-label={items.map(i => `${i.label}: ${i.value}`).join(", ")}>
      {items.map(item => (
        <div key={item.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
          <span className="text-xs font-semibold">{item.value}</span>
          <div className="w-full max-w-12 rounded-t-lg" style={{ height: `${Math.max(6, (item.value / max) * 78)}%`, background: `linear-gradient(180deg, ${item.color}, color-mix(in srgb, ${item.color} 35%, transparent))` }} />
          <span className="w-full truncate text-center text-xs text-ink-muted" title={item.label}>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Overview page ---------- */
interface DashboardStats {
  total_orders: number; today_orders: number; pending_orders: number; preparing_orders?: number;
  ready_orders?: number; completed_orders: number; cancelled_orders?: number; today_revenue: number;
  total_tables: number; active_tables: number; total_menu_items: number;
}
interface DashboardOrder {
  id?: number; table_number?: string; status: string; created_at: string;
  items: { menu_item_name: string; quantity: number }[];
}
interface Reservation { id: number; customer_name: string; reservation_date: string; reservation_time: string; number_of_guests: number; table_number?: string; status: string }

interface Props {
  stats: DashboardStats | null; sales: { date: string; revenue: number | string }[]; orders: DashboardOrder[];
  loading: boolean; error: string; onNavigate: (page: string) => void;
}

const dayKey = (d: Date) => d.toLocaleDateString("en-CA");
const money = (n: number) => `Rs. ${Math.round(n).toLocaleString()}`;
const STATUS: Record<string, string> = {
  PENDING: "bg-warn/15 text-warn", VERIFIED: "bg-info/15 text-info", PREPARING: "bg-violet/15 text-violet",
  READY: "bg-ok/15 text-ok", SERVED: "bg-info/15 text-info", COMPLETED: "bg-ok/15 text-ok",
  CANCELLED: "bg-danger/15 text-danger", CONFIRMED: "bg-ok/15 text-ok",
};

// Real icons for each order status (no hand-drawn shapes)
const STATUS_ICON: Record<string, typeof Utensils> = {
  PENDING: Clock3, VERIFIED: BadgeCheck, PREPARING: CookingPot, READY: BellRing,
  SERVED: UtensilsCrossed, COMPLETED: CheckCircle2, CANCELLED: CircleX,
};

function change(today: number, yesterday: number) {
  if (!yesterday) return null;
  return Math.round(((today - yesterday) / yesterday) * 100);
}

function StatCard({ title, value, note, tint, color, icon: Icon, series, delta, share }: {
  title: string; value: string | number; note: string; tint: string; color: string; icon: typeof ShoppingBag; series?: number[]; delta?: number | null; share?: number;
}) {
  return (
    <div className={`chulo-glass rounded-2xl p-5 ${tint}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-white/10" style={{ color }}><Icon size={21} /></span>
        <p className="text-sm font-medium text-ink-muted">{title}</p>
      </div>
      <p className="mt-3 whitespace-nowrap font-display text-3xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-ink-muted">
        {delta != null && <span className={delta >= 0 ? "text-ok" : "text-danger"}>{delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}% </span>}
        {note}
      </p>
      <div className="mt-3 h-10">
        {series
          ? <Sparkline values={series} color={color} />
          : <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${Math.min(100, ((typeof value === "number" ? value : 0) / Math.max(1, share ?? 1)) * 100)}%`, background: color }} /></div>}
      </div>
    </div>
  );
}

function OverviewPanel({ stats, sales, orders, loading, error, onNavigate }: Props) {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [topDate, setTopDate] = useState(() => dayKey(new Date()));
  const [ticker, setTicker] = useState(0);

  useEffect(() => {
    api.get("/reservation/list/")
      .then(r => setReservations(Array.isArray(r.data) ? r.data : r.data.results || []))
      .catch(() => setReservations([]));
  }, []);

  const live = orders.filter(o => o.status !== "CANCELLED");
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return dayKey(d); });
  const perDay = (match: (o: DashboardOrder) => boolean) => week.map(k => live.filter(o => dayKey(new Date(o.created_at)) === k && match(o)).length);
  const ordersSeries = perDay(() => true);
  const completedSeries = perDay(o => o.status === "COMPLETED");
  const revenueBars = lastSevenDays(sales);
  const revenueSeries = revenueBars.map(b => b.value);

  const recent = [...orders].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  const latest = recent.slice(0, 6);
  useEffect(() => {
    if (latest.length < 2) return;
    const timer = window.setInterval(() => setTicker(t => (t + 1) % Math.min(latest.length, 6)), 5000);
    return () => window.clearInterval(timer);
  }, [latest.length]);
  const headline = latest[ticker % Math.max(1, latest.length)];

  const topItems = (() => {
    const totals = new Map<string, number>();
    live.filter(o => dayKey(new Date(o.created_at)) === topDate).forEach(o => o.items.forEach(i => totals.set(i.menu_item_name, (totals.get(i.menu_item_name) || 0) + Number(i.quantity || 0))));
    return [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  })();
  const barColors = ["var(--color-info)", "var(--color-violet)", "var(--color-ok)", "var(--color-warn)", "var(--color-brand)"];

  const total = stats?.total_orders ?? 0;
  const slices = [
    { label: "Pending", value: stats?.pending_orders ?? 0, color: "var(--color-warn)" },
    { label: "Preparing", value: stats?.preparing_orders ?? 0, color: "var(--color-violet)" },
    { label: "Ready", value: stats?.ready_orders ?? 0, color: "var(--color-info)" },
    { label: "Completed", value: stats?.completed_orders ?? 0, color: "var(--color-ok)" },
    { label: "Cancelled", value: stats?.cancelled_orders ?? 0, color: "var(--color-danger)" },
  ];
  slices.push({ label: "Other", value: Math.max(0, total - slices.reduce((n, s) => n + s.value, 0)), color: "var(--color-ink-faint)" });

  const today = dayKey(new Date());
  const upcoming = reservations
    .filter(r => r.reservation_date >= today && ["PENDING", "CONFIRMED"].includes(r.status))
    .sort((a, b) => `${a.reservation_date} ${a.reservation_time}`.localeCompare(`${b.reservation_date} ${b.reservation_time}`))
    .slice(0, 3);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const role = (sessionStorage.getItem("role") || "Admin").toLowerCase().replace(/^./, c => c.toUpperCase());
  const clock = (t: string) => new Date(`2000-01-01T${t}`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const actions = [
    { label: "Add menu item", icon: UtensilsCrossed, page: "Menu Manager" }, { label: "View orders", icon: ReceiptText, page: "Orders" },
    { label: "Tables & QR", icon: QrCode, page: "Tables & QR Generator" }, { label: "Staff", icon: Users, page: "Staff Management" },
    { label: "Reservations", icon: CalendarCheck, page: "Reservations" }, { label: "Reports", icon: FileText, page: "Reports" },
  ];
  const card = "chulo-glass min-w-0 rounded-2xl p-5";

  return (
    <div className="space-y-5">
      {error && <div className="rounded-xl bg-danger/15 p-4 text-sm text-danger">{error}</div>}

      {/* Live ticker */}
      <div className="chulo-glass flex items-center gap-3 rounded-2xl p-2 pr-4">
        <span className="flex shrink-0 items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white"><ConciergeBell size={16} />Latest order</span>
        <p className="min-w-0 flex-1 truncate text-sm">
          {headline
            ? <>Table {headline.table_number ?? "-"}, {headline.items.reduce((n, i) => n + Number(i.quantity || 0), 0)} items, {new Date(headline.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS[headline.status] ?? "bg-surface-2"}`}>{headline.status}</span></>
            : <span className="text-ink-muted">No orders yet. New ones will show up here.</span>}
        </p>
        <button aria-label="Previous order" onClick={() => setTicker(t => (t + latest.length - 1) % Math.max(1, latest.length))} className="rounded-lg p-1.5 text-ink-muted hover:bg-white/10"><ChevronLeft size={18} /></button>
        <button aria-label="Next order" onClick={() => setTicker(t => (t + 1) % Math.max(1, latest.length))} className="rounded-lg p-1.5 text-ink-muted hover:bg-white/10"><ChevronRight size={18} /></button>
      </div>

      {/* Hero + greeting */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <section className="chulo-glass relative overflow-hidden rounded-2xl p-6 md:p-8" style={{ background: "linear-gradient(115deg, #22100a 0%, #4a210f 55%, #6e3014 100%)" }}>
          <UtensilsCrossed aria-hidden="true" size={150} strokeWidth={1.2} className="pointer-events-none absolute -bottom-6 left-[44%] text-white/[0.07]" />
          <Soup aria-hidden="true" size={110} strokeWidth={1.2} className="pointer-events-none absolute -top-4 left-[30%] text-white/[0.06]" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-md">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-aqua">Restaurant management</p>
              <h2 className="font-display text-4xl font-semibold leading-tight">Chulo &amp; Co.</h2>
              <p className="mt-2 text-ink-muted">Orders, tables and kitchen in one place.</p>
              <div className="mt-5 flex flex-wrap gap-2 text-sm">
                {[
                  { text: `${stats?.active_tables ?? 0} active tables`, icon: Armchair },
                  { text: `${stats?.total_menu_items ?? 0} menu items`, icon: UtensilsCrossed },
                  { text: `${stats?.pending_orders ?? 0} waiting`, icon: Clock3 },
                ].map(({ text, icon: Icon }) => (
                  <span key={text} className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur"><Icon size={14} />{text}</span>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="absolute -inset-6 rounded-full" style={{ background: "radial-gradient(closest-side, rgb(255 226 190 / 0.55), rgb(255 226 190 / 0.12) 70%, transparent)" }} />
              <img src="/chulo-logo.png" alt="Chulo & Co. Restaurant" className="relative w-56 max-w-full md:w-64" style={{ filter: "brightness(1.12) saturate(1.1) drop-shadow(0 6px 14px rgba(40,15,5,0.55))" }} />
            </div>
          </div>
        </section>

        <section className={`${card} flex flex-col justify-between`}>
          <div>
            <p className="flex items-center gap-2 text-sm text-ink-muted"><CalendarCheck size={16} />{new Intl.DateTimeFormat("en", { weekday: "short", day: "2-digit", month: "short", year: "numeric" }).format(new Date())}</p>
            <p className="mt-4 text-ink-muted">{greeting},</p>
            <h3 className="font-display text-3xl font-semibold">{role}</h3>
          </div>
          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="text-sm text-ink-muted">
              <p><strong className="text-ink">{stats?.today_orders ?? 0}</strong> orders today</p>
              <button onClick={() => onNavigate("Orders")} className="mt-1 text-aqua underline">Open orders</button>
            </div>
            <img src="/chulo-mark.png" alt="" className="h-20 w-auto" />
          </div>
        </section>
      </div>

      {/* Stat cards */}
      {loading && !stats ? (
        <div className={`${card} text-center text-ink-muted`}>Loading dashboard statistics...</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Today's revenue" value={money(Number(stats?.today_revenue ?? 0))} note="vs yesterday" tint="tint-brand" color="var(--color-brand)" icon={CircleDollarSign} series={revenueSeries} delta={change(revenueSeries[6], revenueSeries[5])} />
          <StatCard title="Orders today" value={stats?.today_orders ?? 0} note="vs yesterday" tint="tint-info" color="var(--color-info)" icon={ShoppingBag} series={ordersSeries} delta={change(ordersSeries[6], ordersSeries[5])} />
          <StatCard title="In progress" value={stats?.pending_orders ?? 0} note="waiting for verification" tint="tint-violet" color="var(--color-violet)" icon={Clock3} share={stats?.today_orders} />
          <StatCard title="Completed orders" value={stats?.completed_orders ?? 0} note="completed today vs yesterday" tint="tint-ok" color="var(--color-ok)" icon={CheckCircle2} series={completedSeries} delta={change(completedSeries[6], completedSeries[5])} />
        </div>
      )}

      {/* Charts + activity */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_21rem]">
        <section className={card}>
          <h3 className="flex items-center gap-2 font-semibold"><ShoppingBag size={17} className="text-info" />Order status</h3>
          <div className="mt-4 flex flex-wrap items-center gap-5">
            <Donut slices={slices} centerLabel="Total orders" />
            <ul className="min-w-32 flex-1 space-y-2 text-sm">
              {slices.map(s => (
                <li key={s.label} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span>
                  <span className="text-ink-muted">{s.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-semibold"><Award size={17} className="text-brand" />Top ordered items</h3>
            <input type="date" value={topDate} max={today} onChange={e => setTopDate(e.target.value)} aria-label="Choose a date for top ordered items" className="rounded-lg border border-line bg-surface-2 px-2 py-1 text-sm" />
          </div>
          <div className="mt-4">
            {topItems.length
              ? <Columns items={topItems.map(([label, value], i) => ({ label, value, color: barColors[i % barColors.length] }))} />
              : <p className="grid h-48 place-items-center text-sm text-ink-muted">No orders recorded for this date.</p>}
          </div>
        </section>

        <section className={`${card} xl:row-span-2`}>
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-semibold"><Clock3 size={17} className="text-aqua" />Recent activity</h3>
            <button onClick={() => onNavigate("Orders")} className="text-sm text-aqua">View all →</button>
          </div>
          <ul className="mt-4 space-y-4">
            {recent.slice(0, 6).map((o, i) => (
              <li key={o.id ?? i} className="flex items-start gap-3">
                <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${STATUS[o.status] ?? "bg-surface-2"}`}>{(() => { const Icon = STATUS_ICON[o.status] ?? Utensils; return <Icon size={16} />; })()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">Table {o.table_number ?? "-"}, {o.items.length} {o.items.length === 1 ? "item" : "items"}</p>
                  <p className="text-xs text-ink-muted">{o.status.toLowerCase()}</p>
                </div>
                <span className="shrink-0 text-xs text-ink-muted">{new Date(o.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
              </li>
            ))}
            {!recent.length && <li className="text-sm text-ink-muted">No activity yet.</li>}
          </ul>
        </section>

        <section className={card}>
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-semibold"><CalendarCheck size={17} className="text-violet" />Upcoming reservations</h3>
            <button onClick={() => onNavigate("Reservations")} className="text-sm text-aqua">View all →</button>
          </div>
          <ul className="mt-4 space-y-3">
            {upcoming.map(r => {
              const d = new Date(`${r.reservation_date}T00:00:00`);
              return (
                <li key={r.id} className="flex items-center gap-3">
                  <span className="w-12 shrink-0 rounded-xl bg-white/10 py-1.5 text-center leading-tight"><span className="block text-lg font-semibold">{d.getDate()}</span><span className="block text-xs uppercase text-ink-muted">{d.toLocaleDateString("en", { month: "short" })}</span></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{r.customer_name}</p>
                    <p className="text-xs text-ink-muted">{clock(r.reservation_time)}, {r.number_of_guests} guests{r.table_number ? `, table ${r.table_number}` : ""}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[r.status] ?? "bg-surface-2"}`}>{r.status.toLowerCase()}</span>
                </li>
              );
            })}
            {!upcoming.length && <li className="text-sm text-ink-muted">No upcoming reservations.</li>}
          </ul>
        </section>

        <section className={card}>
          <h3 className="font-semibold">Quick actions</h3>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {actions.map(({ label, icon: Icon, page }) => (
              <button key={label} onClick={() => onNavigate(page)} className="flex flex-col items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-2 py-4 text-center text-xs font-medium shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] backdrop-blur transition hover:border-brand/60 hover:bg-brand/15">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-brand/15 text-aqua"><Icon size={18} /></span>{label}
              </button>
            ))}
          </div>
        </section>

        <section className={`${card} xl:col-span-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-semibold"><TrendingUp size={17} className="text-brand" />Revenue trend</h3>
            <span className="text-sm text-ink-muted">Completed orders, last 7 days</span>
          </div>
          <div className="mt-3"><LineArea labels={revenueBars.map(b => b.label)} values={revenueSeries} format={n => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(n))} /></div>
        </section>
      </div>
    </div>
  );
}

/* ---------- Admin dashboard ---------- */
const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Orders", icon: ShoppingBag },
  { name: "Tables & QR Generator", icon: Armchair },
  { name: "Menu Manager", icon: Utensils },
  { name: "Staff Management", icon: Users },
  { name: "Reservations", icon: CalendarCheck },
  { name: "Sales", icon: ChartNoAxesCombined },
  { name: "Notifications and popup", icon: Bell },
  { name: "Reports", icon: FileText },
  { name: "Settings", icon: Settings },
];

export default function AdminDashboard() {
  const [activePage, setActivePage] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sales, setSales] = useState<{ date: string; revenue: number | string }[]>([]);
  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  useEffect(() => {
    api
      .get("dashboard/sales/")
      .then((response) => setSales(Array.isArray(response.data) ? response.data : []))
      .catch(() => setSales([]));
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await api.get("/orders/list/");
      const data = response.data;
      setOrders(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error("Unable to load dashboard order items:", err);
      setOrders([]);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  
const fetchStats = async () => {
  try {
    console.log("Fetching admin dashboard statistics...");

    const response = await api.get("dashboard/overview/");

    console.log("Dashboard API response:", response.data);

    setStats(response.data);
    setError("");
    void fetchOrders();
  } catch (err: any) {
    console.error("Dashboard API failed:", err.response?.status, err.response?.data);

    setError(
      err.response?.data?.detail ||
      "Unable to load dashboard statistics."
    );
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  fetchStats();
}, []);


useEffect(() => {
  let socket: WebSocket | null = null;
  let retryTimer: number | undefined;
  let closed = false;

  const connect = () => {
    if (closed) return;
    const token = sessionStorage.getItem("access_token");
    if (!token) return;

    const base = (api.defaults.baseURL || window.location.origin)
      .replace(/^http/, "ws");
    socket = new WebSocket(
      `${base}/ws/orders/?token=${encodeURIComponent(token)}`
    );

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "new_order" || data.type === "order_updated") {
          void fetchStats();
        }
      } catch (error) {
        console.error("Invalid WebSocket message:", error);
      }
    };

    socket.onerror = () => socket?.close();
    socket.onclose = () => {
      if (!closed) retryTimer = window.setTimeout(connect, 3000);
    };
  };

  connect();
  return () => {
    closed = true;
    if (retryTimer !== undefined) window.clearTimeout(retryTimer);
    socket?.close();
  };
}, []);



  return (
    <div className="chulo-bg min-h-screen text-ink">
      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`chulo-glass fixed inset-y-0 left-0 z-50 flex w-64 flex-col rounded-none border-y-0 border-l-0 transition-transform lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <img src="/chulo-mark.png" alt="" className="h-11 w-auto" />
            <div>
              <h1 className="font-display text-lg font-bold leading-tight">Chulo &amp; Co.</h1>
              <p className="text-xs text-ink-muted">Admin Panel</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden" aria-label="Close menu">
            <X />
          </button>
        </div>

        <div className="px-5 pt-6">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-faint">
            Main Menu
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.name;

              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setActivePage(item.name);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                    active
                      ? "bg-gradient-to-r from-brand to-brand-hover text-white shadow-lg shadow-brand/30"
                      : "text-ink-muted hover:bg-brand/10 hover:text-aqua"
                  }`}
                >
                  <Icon size={19} />
                  {item.name}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Logout */}
        <div className="mt-auto border-t border-white/10 p-5">
          <button
            onClick={() => {
              sessionStorage.removeItem("access_token");
              sessionStorage.removeItem("refresh_token");
              sessionStorage.removeItem("role");
              window.location.href = "/login";
            }}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-danger hover:bg-danger/15"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-h-screen lg:ml-64">
        {/* Header */}
        <header className="chulo-glass sticky top-0 z-30 flex items-center justify-between rounded-none border-x-0 border-t-0 px-5 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 hover:bg-surface-2 lg:hidden"
              aria-label="Open menu"
            >
              <Menu />
            </button>

            <div>
              <h2 className="text-xl font-bold">{activePage}</h2>
              <p className="hidden text-sm text-ink-muted sm:block">Restaurant workspace</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {activePage === "Overview" && (
              <button onClick={fetchStats} disabled={loading} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium hover:bg-white/10">
                <RefreshCw size={16} />
                Refresh
              </button>
            )}
            <button onClick={() => setActivePage("Notifications and popup")} aria-label="Notifications" className="rounded-lg border border-white/10 bg-white/5 p-2 hover:bg-white/10">
              <Bell size={18} />
            </button>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand to-bean text-sm font-semibold text-white" title={sessionStorage.getItem("role") || "Admin"}>
              {(sessionStorage.getItem("role") || "A")[0].toUpperCase()}
            </span>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-5 md:p-8">
          {activePage === "Overview" ? (
            <OverviewPanel stats={stats} sales={sales} orders={orders} loading={loading} error={error} onNavigate={setActivePage} />
          ) : activePage === "Menu Manager" ? (
            <MenuManager />
          ) : activePage === "Orders" ? (
            <OrdersManager />
          ) : activePage === "Staff Management" ? (
            <StaffManager />
          ) : activePage === "Tables & QR Generator" ? (
            <TablesManager />
          ) : activePage === "Reservations" ? (
            <ReservationsManager />
          ) : activePage === "Sales" ? (
            <AnalyticsManager />
          ) : activePage === "Reports" ? (
            <ReportsManager />
          ) : activePage === "Settings" ? (
            <SettingsManager />
          ) : activePage === "Attendance" ? (
            <AttendanceManager />
          ) : (
            <div className="rounded-2xl border border-line bg-surface p-10 text-center shadow-sm">
              <h3 className="text-xl font-bold">{activePage}</h3>

              <p className="mt-2 text-ink-muted">
                This section will be developed next.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChefHat, ClipboardList, LayoutGrid, LogOut, RefreshCw, User, KeyRound } from "lucide-react";
import "../admin/AdminGlass.css";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import Profile from "../staff/Profile";
import KitchenOrderCard, { isDone, isLive, isReady, type KitchenOrder } from "./KitchenOrderCard";
import {ChangePassword} from "./ChangePassword";


const PAGES = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "profile", label: "Profile", icon: User },
  { id: "password", label: "Change Password", icon: KeyRound }
] as const;
const FILTERS = ["ALL", "COOKING", "READY", "COMPLETED"] as const;
const BASE = "/kdashboard/me";

export default function KitchenDashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [page, setPage] = useState<(typeof PAGES)[number]["id"]>("overview");
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("ALL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const [me, setMe] = useState<{ username: string; first_name: string; last_name: string; profile_image: string | null } | null>(null);

  const seen = useRef<Set<number> | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<KitchenOrder[]>("/kdashboard/overview/");
      // Ring when a newly verified order arrives (not on the first load)
      const liveIds = new Set(data.filter(isLive).map(o => o.id));
      seen.current = liveIds;
      setOrders(data);
      setError("");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Unable to load orders. Check the connection and refresh.");
    }
  }, []);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void loadRef.current(), 20000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => { api.get(`${BASE}/`).then(r => setMe(r.data)).catch(() => {}); }, []);

  useEffect(() => {
    let socket: WebSocket;
    let retry = 0;
    let closed = false;
    const connect = () => {
      const token = sessionStorage.getItem("access_token");
      if (!token) return;
      const base = (api.defaults.baseURL || "").replace(/^http/, "ws");
      socket = new WebSocket(`${base}/ws/orders/?token=${encodeURIComponent(token)}`);
      socket.onopen = () => { setLive(true); void loadRef.current(); };
      socket.onmessage = () => void loadRef.current();
      socket.onclose = () => { setLive(false); if (!closed) retry = window.setTimeout(connect, 3000); };
    };
    connect();
    return () => { closed = true; window.clearTimeout(retry); socket?.close(); };
  }, []);


  const setItem = (itemId: number, status: string) => api.patch(`/kitchen/items/${itemId}/status/`, { status });
  const run = async (job: () => Promise<unknown>) => {
    try {
      setBusy(true);
      await job();
      await load();
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.detail || "That didn't go through. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const onItem = (id: number, status: "PREPARING" | "READY") => void run(() => setItem(id, status));
  const onStartAll = (o: KitchenOrder) => void run(async () => { for (const i of o.items.filter(x => x.status === "PENDING")) await setItem(i.id, "PREPARING"); });

  const cooking = orders.filter(isLive);
  const ready = orders.filter(isReady);
  const done = orders.filter(isDone);
  const listed = filter === "ALL" ? orders : filter === "COOKING" ? cooking : filter === "READY" ? ready : done;
  const fullName = me ? `${me.first_name} ${me.last_name}`.trim() || me.username : "";
  const nav = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium";
  const card = (o: KitchenOrder) => <KitchenOrderCard key={o.id} order={o} busy={busy} onItem={onItem} onStartAll={onStartAll} />;

  return (
    <div className="chulo-bg min-h-screen md:flex">
      <nav aria-label="Kitchen" className="chulo-glass flex gap-1 overflow-x-auto rounded-none border-x-0 border-t-0 p-3 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-y-0 md:border-r">
        <div className="hidden items-center gap-3 border-b border-white/10 px-3 pb-4 pt-2 md:flex">
          <img src="/chulo-mark.png" alt="" className="h-10 w-auto" />
          <div>
            <p className="font-display font-semibold leading-tight">Chulo &amp; Co.</p>
            <p className="flex items-center gap-1 text-xs text-ink-muted"><ChefHat size={12} />Kitchen</p>
          </div>
        </div>
        {PAGES.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setPage(id)} aria-current={page === id ? "page" : undefined}
            className={`${nav} ${page === id ? "bg-gradient-to-r from-brand to-brand-hover text-white shadow-lg shadow-brand/30" : "text-ink-muted hover:bg-brand/10 hover:text-aqua"}`}>
            <Icon size={18} />{label}
          </button>
        ))}
        {me && (
          <button onClick={() => setPage("profile")} className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-white/10 md:mt-auto md:border-t md:border-white/10 md:pt-3">
            {me.profile_image
              ? <img src={me.profile_image} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
              : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 font-semibold">{fullName[0].toUpperCase()}</span>}
            <span className="min-w-0">
              <span className="block max-w-32 truncate text-sm font-semibold">{fullName}</span>
              <span className="block text-xs text-ink-muted">Kitchen</span>
            </span>
          </button>
        )}
        <button onClick={() => void logout().finally(() => navigate("/login", { replace: true }))} className={`${nav} text-danger hover:bg-danger/15 ${me ? "" : "md:mt-auto"}`}>
          <LogOut size={18} />Log out
        </button>
      </nav>

      <main className="staff-shell min-w-0 flex-1 p-4 md:p-6">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">{PAGES.find(p => p.id === page)!.label}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className={live ? "text-ok" : "text-warn"}>{live ? "Live" : "Reconnecting…"}</span>
            <button onClick={() => void load()} aria-label="Refresh" className="chulo-glass rounded-lg p-2"><RefreshCw size={16} /></button>
          </div>
        </header>
        {error && <p role="alert" className="mb-4 rounded-lg bg-danger/15 p-3 text-sm text-danger">{error}</p>}

        {page === "overview" && (
          <>
            <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[["To cook", cooking.length, "tint-brand"], ["Ready to serve", ready.length, "tint-ok"], ["Completed", done.length, "tint-info"], ["Items waiting", cooking.reduce((n, o) => n + o.items.filter(i => i.status === "PENDING").length, 0), "tint-violet"]].map(([label, n, tint]) => (
                <div key={label} className={`chulo-glass rounded-xl p-4 ${tint}`}><p className="text-2xl font-semibold">{n}</p><p className="text-sm text-ink-muted">{label}</p></div>
              ))}
            </div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Verified orders</h2>
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-sm font-medium text-aqua">
                  Today
                </span>
              </div>
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">{cooking.map(card)}</div>
            {!cooking.length && <p className="chulo-glass rounded-xl p-8 text-center text-ink-muted">No verified orders waiting. New ones appear here as soon as staff verify them.</p>}
          </>
        )}
        {page === "orders" && (
          <>
            <div className="mb-4 flex flex-wrap gap-2">
              {FILTERS.map(f => (
                <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-4 py-1.5 text-sm ${filter === f ? "bg-brand text-white" : "chulo-glass text-ink-muted"}`}>
                  {f[0] + f.slice(1).toLowerCase()} ({f === "ALL" ? orders.length : f === "COOKING" ? cooking.length : f === "READY" ? ready.length : done.length})
                </button>
              ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">{listed.map(card)}</div>
            {!listed.length && <p className="text-ink-muted">No orders here.</p>}
          </>
        )}
        {page === "profile" && <Profile base={BASE} onSaved={setMe} />}
        {page === "password" && <ChangePassword />}
      </main>
    </div>
  );
}
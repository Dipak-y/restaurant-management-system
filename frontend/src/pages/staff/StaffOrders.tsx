import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, ClipboardList, LayoutGrid, LogOut, RefreshCw, Settings as Gear, User } from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import "../admin/AdminGlass.css";
import { loadSettings, saveSettings, playAlert, unlockSound, type AlertSettings } from "./alerts";
import Overview, { type Floor } from "./Overview";
import OrderCard, { type Order } from "./OrderCard";
import Profile from "./Profile";
import Settings from "./Settings";

const PAGES = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "profile", label: "Profile", icon: User },
  { id: "settings", label: "Settings", icon: Gear },
] as const;
const FILTERS = ["ALL", "PENDING", "VERIFIED", "PREPARING", "READY", "COMPLETED"];

const pad = (n: number) => String(n).padStart(2, "0");
const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeNow = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export default function StaffOrders() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [page, setPage] = useState<(typeof PAGES)[number]["id"]>("overview");
  const [orders, setOrders] = useState<Order[]>([]);
  const [floor, setFloor] = useState<Floor>({ tables: [], reservations: [], calls: [] });
  const [when, setWhen] = useState({ date: "", time: "" }); // empty means "now"
  const [clock, setClock] = useState(new Date());
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const [soundReady, setSoundReady] = useState(false);
  const [settings, setSettings] = useState(loadSettings);
  const [me, setMe] = useState<{ username: string; first_name: string; last_name: string; role: string; profile_image: string | null } | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const knownCallIdsRef = useRef<Set<number> | null>(null);

  const date = when.date || today(clock);
  const time = when.time || timeNow(clock);

  const load = useCallback(async () => {
    try {
      const [orderResponse, floorResponse] = await Promise.all([api.get("/orders/list/"), api.get("/sdashboard/floor/", { params: { date } })]);
      setOrders(orderResponse.data);
      const nextFloor = floorResponse.data as Floor;
      const nextCallIds = new Set<number>(nextFloor.calls.map(call => call.id));
      const previousCallIds = knownCallIdsRef.current;
      if (previousCallIds && [...nextCallIds].some(id => !previousCallIds.has(id))) {
        playAlert(settingsRef.current);
      }
      knownCallIdsRef.current = nextCallIds;
      setFloor(nextFloor);
      setError("");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Unable to load the dashboard. Check the connection and refresh.");
    }
  }, [date]);
  const loadRef = useRef(load);
  loadRef.current = load;

  // Load now, then poll as a fallback in case a live message is missed
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void loadRef.current(), 5000);
    const clockTimer = window.setInterval(() => setClock(new Date()), 20000);
    return () => { window.clearInterval(timer); window.clearInterval(clockTimer); };
  }, [load]);

  // Name and photo for the sidebar
  useEffect(() => {
    api.get("/sdashboard/me/").then(r => setMe(r.data)).catch(() => {});
  }, []);
  const fullName = me ? `${me.first_name} ${me.last_name}`.trim() || me.username : "";

  // Live updates, with automatic reconnect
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

      socket.onopen = () => {
        retryTimer = undefined;
        setLive(true);
        void loadRef.current();
      };

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);

        if (data.type === "new_order" && settingsRef.current.newOrders) {
          playAlert(settingsRef.current);
        }

        if (data.type === "waiter_call") {
          const callId = Number(data.call_id);
          const knownCallIds = knownCallIdsRef.current;
          if (!knownCallIds?.has(callId)) {
            playAlert(settingsRef.current);
            knownCallIdsRef.current = new Set([...(knownCallIds || []), callId]);
          }
        }

        void loadRef.current();
      };

      socket.onerror = () => {
        socket?.close();
      };

      socket.onclose = () => {
        setLive(false);

        if (!closed) {
          retryTimer = window.setTimeout(connect, 3000);
        }
      };
    };

    connect();

    return () => {
      closed = true;

      if (retryTimer !== undefined) {
        window.clearTimeout(retryTimer);
      }

      socket?.close();
    };
  }, []);


  // Browsers block sound until the first tap
  useEffect(() => {
    const unlock = () => void unlockSound().then(setSoundReady);
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  // Keep ringing until every call is attended
  const calls = floor.calls.length;
  useEffect(() => {
    if (!calls || !settings.repeat) return;
    const timer = window.setInterval(() => playAlert(settingsRef.current), settings.repeat * 1000);
    return () => { window.clearInterval(timer); navigator.vibrate?.(0); };
  }, [calls, settings.repeat]);

  const post = async (id: number, url: string) => {
    try {
      setBusy(id);
      await api.post(url);
      await load();
    } catch (err: any) {
      setError(err.response?.data?.detail || "That action didn't go through. Try again.");
    } finally {
      setBusy(null);
    }
  };
  const act = (id: number, action: "verify" | "serve") => void post(id, `/orders/${id}/${action}/`);
  const attend = (id: number) => void post(id, `/sdashboard/calls/${id}/resolve/`);
  const changeSettings = (value: AlertSettings) => { setSettings(value); saveSettings(value); };

  const listed = orders.filter(o => (filter === "ALL" || o.status === filter) &&
    `${o.table_number} ${o.customer_name} ${o.order_number}`.toLowerCase().includes(search.toLowerCase()));
  const nav = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium";

  return (
    <div className="staff-shell chulo-bg min-h-screen text-ink md:flex">
      <nav aria-label="Staff" className="chulo-glass flex gap-1 overflow-x-auto rounded-none border-x-0 border-t-0 p-3 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:flex-col md:border-y-0 md:border-r">
        <p className="hidden px-3 pb-4 pt-2 font-display text-lg font-semibold md:block">Staff panel</p>
        {PAGES.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setPage(id)} aria-current={page === id ? "page" : undefined}
            className={`${nav} ${page === id ? "bg-brand text-white" : "text-ink-muted hover:bg-surface-2"}`}>
            <Icon size={18} />{label}
          </button>
        ))}
        {me && (
          <div className="flex shrink-0 gap-1 md:mt-auto md:flex-col md:border-t md:border-line md:pt-3">
            <button onClick={() => setPage("profile")} className="flex items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-surface-2">
              {me.profile_image
                ? <img src={me.profile_image} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-3 font-semibold">{fullName[0].toUpperCase()}</span>}
              <span className="min-w-0">
                <span className="block max-w-32 truncate text-sm font-semibold">{fullName}</span>
                <span className="block text-xs capitalize text-ink-muted">{me.role.toLowerCase()}</span>
              </span>
            </button>
          </div>
        )}
        <button onClick={() => void logout().finally(() => navigate("/login", { replace: true }))} className={`${nav} text-danger hover:bg-danger/15 ${me ? "" : "md:mt-auto"}`}>
          <LogOut size={18} />Log out
        </button>
      </nav>

      <main className="min-w-0 flex-1 p-4 md:p-6">
        <header className="chulo-glass mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <h1 className="text-2xl font-semibold">{PAGES.find(p => p.id === page)!.label}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className={live ? "text-ok" : "text-warn"}>{live ? "Live" : "Reconnecting…"}</span>
            {settings.sound && !soundReady && <span className="rounded-lg bg-warn/15 px-3 py-1.5 text-warn">Tap anywhere to turn on sound</span>}
            {calls > 0 && (
              <button onClick={() => setPage("overview")} className="flex animate-pulse items-center gap-2 rounded-lg bg-danger-solid px-3 py-1.5 font-semibold text-white">
                <Bell size={16} className="animate-pulse" />Ringing · Table {floor.calls.map(c => c.table_number).join(", ")}
              </button>
            )}
            <button onClick={() => void load()} aria-label="Refresh" className="rounded-lg bg-surface-3 p-2"><RefreshCw size={16} /></button>
          </div>
        </header>
        {error && <p role="alert" className="mb-4 rounded-lg bg-danger/15 p-3 text-sm text-danger">{error}</p>}

        {page === "overview" && <Overview floor={floor} orders={orders} busy={busy} date={date} time={time}
          onWhen={(d, t) => setWhen({ date: d, time: t })} onAction={act} onAttend={attend} />}
        {page === "orders" && (
          <>
            <div className="mb-4 flex flex-wrap gap-2">
              {FILTERS.map(f => (
                <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-4 py-1.5 text-sm ${filter === f ? "bg-brand text-white" : "bg-surface-2 text-ink-muted"}`}>
                  {f[0] + f.slice(1).toLowerCase()} ({f === "ALL" ? orders.length : orders.filter(o => o.status === f).length})
                </button>
              ))}
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search table, name or order" aria-label="Search orders" className="min-w-56 rounded-lg border border-line px-3 py-1.5 text-sm" />
            </div>
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {listed.map(o => <OrderCard key={o.id} order={o} busy={busy} onAction={act} />)}
            </div>
            {!listed.length && <p className="text-ink-muted">No orders match.</p>}
          </>
        )}
        {page === "profile" && <Profile base="/sdashboard/me" onSaved={setMe} />}
        {page === "settings" && <Settings value={settings} onChange={changeSettings} />}
      </main>
    </div>
  );
}

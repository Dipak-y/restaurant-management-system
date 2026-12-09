
import { useEffect, useState } from "react";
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
  LayoutDashboard,
  ShoppingBag,
  Armchair,
  Utensils,
  Users,
  CalendarCheck,
  ChartNoAxesCombined,
  TrendingUp,
  Clock3,
  CircleDollarSign,
  Bell,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  RefreshCw,
  Award,
} from "lucide-react";
import api from "../../services/api";
import WeekBars from "../../components/WeekBars";
import { lastSevenDays } from "../../utils/week";

interface DashboardStats {
  total_orders: number;
  today_orders: number;
  pending_orders: number;
  completed_orders: number;
  today_revenue: number;
  total_tables: number;
  active_tables: number;
  total_menu_items: number;
}

interface DashboardOrder {
  status: string;
  created_at: string;
  items: { menu_item_name: string; quantity: number }[];
}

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
  const [topItemsDate, setTopItemsDate] = useState(() => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  });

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

const dayKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const todayKey = dayKey(new Date());
const topItemsFor = (dateKey: string) => {
  const quantities = new Map<string, number>();
  orders.filter((order) => order.status !== "CANCELLED" && dayKey(new Date(order.created_at)) === dateKey)
    .forEach((order) => order.items.forEach((item) => {
      quantities.set(item.menu_item_name, (quantities.get(item.menu_item_name) || 0) + Number(item.quantity || 0));
    }));
  return [...quantities.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
};
const topItems = topItemsFor(topItemsDate);
const topItemQuantity = Math.max(1, ...topItems.map(([, quantity]) => quantity));
const topItemsDateLabel = new Date(`${topItemsDate}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });


useEffect(() => {
  fetchStats();
}, []);


useEffect(() => {
  const token = sessionStorage.getItem("access_token");

  if (!token) {
    console.error("No access token found.");
    return;
  }

  const socket = new WebSocket(
    `ws://127.0.0.1:8000/ws/orders/?token=${encodeURIComponent(token)}`
  );

  socket.onopen = () => {
    console.log("Admin WebSocket connected");
  };

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      console.log("Admin received:", data);

      if (
        data.type === "new_order" ||
        data.type === "order_updated"
      ) {
        fetchStats();
      }
    } catch (error) {
      console.error("Invalid WebSocket message:", error);
    }
  };

  socket.onerror = (error) => {
    console.error("Admin WebSocket error:", error);
  };

  socket.onclose = () => {
    console.log("Admin WebSocket disconnected");
  };

  return () => socket.close();
}, []);



  const cards = [
    {
      title: "Today's Revenue",
      value: `Rs. ${Number(
        stats?.today_revenue ?? 0
      ).toLocaleString()}`,
      icon: ChartNoAxesCombined,
      color: "bg-brand/15 text-brand",
    },
    {
      title: "Orders today",
      value: stats?.today_orders ?? 0,
      icon: ShoppingBag,
      color: "bg-surface-2 text-ink",
    },
    {
      title: "In progress",
      value: stats?.pending_orders ?? 0,
      icon: Clock3,
      color: "bg-warn/15 text-warn",
    },
    {
      title: "Completed orders",
      value: stats?.completed_orders ?? 0,
      icon: FileText,
      color: "bg-ok/15 text-ok",
    },
  ];

  return (
    <div className="min-h-screen text-ink">
      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-surface transition-transform lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand p-2 text-white">
              <Utensils size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold">Restaurant</h1>
              <p className="text-xs text-ink-muted">Admin Panel</p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden"
            aria-label="Close menu"
          >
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
                      ? "bg-brand text-white shadow-md shadow-brand/30"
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
        <div className="mt-auto border-t p-5">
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
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-surface px-5 py-4 md:px-8">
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

          {activePage === "Overview" && <button
            onClick={fetchStats}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-surface-2"
          >
            <RefreshCw size={16} />
            Refresh
          </button>}
        </header>

        {/* Page Content */}
        <div className="p-5 md:p-8">
          {activePage === "Overview" ? (
            <>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-brand">Overview</p>
                  <h1 className="text-3xl font-semibold">Good day. Here’s your snapshot.</h1>
                  <p className="mt-1 text-sm text-ink-muted">A quick look at what’s happening in your restaurant.</p>
                </div>
                <span className="rounded-full border border-line bg-surface px-3 py-2 text-xs text-ink-muted">{new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date())}</span>
              </div>

              {error && (
                <div className="mb-5 rounded-xl bg-danger/15 p-4 text-sm text-danger">
                  {error}
                </div>
              )}

              {loading && !stats ? (
                <div className="rounded-xl bg-surface p-10 text-center text-ink-muted">
                  Loading dashboard statistics...
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {cards.map((card) => {
                    const Icon = card.icon;

                    return (
                      <div
                        key={card.title}
                        className="rounded-2xl border border-line bg-surface p-5 shadow-sm transition hover:border-brand/50"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-ink-muted">
                            {card.title}
                          </p>

                          <div className={`rounded-xl p-2.5 ${card.color}`}>
                            <Icon size={21} />
                          </div>
                        </div>

                        <h3 className="mt-4 text-3xl font-semibold tracking-tight">
                          {card.value}
                        </h3>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(260px,0.8fr)]">
                <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm md:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2"><TrendingUp size={17} className="text-brand"/><h3 className="font-semibold">Revenue trend</h3></div>
                      <p className="mt-1 text-sm text-ink-muted">Completed orders · last 7 days</p>
                    </div>
                    <div className="rounded-xl bg-surface-2 px-4 py-2 text-right"><p className="text-xs text-ink-muted">Today</p><p className="font-display text-xl font-semibold">Rs. {Number(stats?.today_revenue ?? 0).toLocaleString()}</p></div>
                  </div>
                  <div className="mt-7"><WeekBars bars={lastSevenDays(sales)} unit=" Rs." /></div>
                </section>
                <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm md:p-6">
                  <div className="flex items-center gap-2"><CircleDollarSign size={17} className="text-brand"/><h3 className="font-semibold">Today at a glance</h3></div>
                  <p className="mt-1 text-sm text-ink-muted">Live restaurant activity</p>
                  <div className="mt-5 rounded-xl bg-surface-2 p-4"><div className="flex items-center justify-between text-sm"><span className="text-ink-muted">Orders received</span><strong>{stats?.today_orders ?? 0}</strong></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (Number(stats?.completed_orders ?? 0) / Math.max(1, Number(stats?.today_orders ?? 0))) * 100)}%` }} /></div><p className="mt-2 text-xs text-ink-faint">{stats?.completed_orders ?? 0} completed · {stats?.pending_orders ?? 0} in progress</p></div>
                  <div className="mt-3 grid grid-cols-2 gap-3"><div className="rounded-xl border border-line p-3"><p className="text-xs text-ink-muted">Active tables</p><p className="mt-1 text-xl font-semibold">{stats?.active_tables ?? 0}<span className="text-sm font-normal text-ink-faint"> / {stats?.total_tables ?? 0}</span></p></div><div className="rounded-xl border border-line p-3"><p className="text-xs text-ink-muted">Menu items</p><p className="mt-1 text-xl font-semibold">{stats?.total_menu_items ?? 0}</p></div></div>
                  <button onClick={() => setActivePage("Orders")} className="mt-4 w-full rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-hover">View orders <span aria-hidden="true">→</span></button>
                </section>
              </div>

              <section className="mt-5 rounded-2xl border border-line bg-surface p-5 shadow-sm md:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
                  <Award size={18} className="text-brand" />
                  <div className="mr-auto">
                    <h3 className="font-semibold">Top ordered items</h3>
                    <p className="mt-1 text-sm text-ink-muted">Most popular dishes for the selected date.</p>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-ink-muted">
                    Date
                    <input
                      type="date"
                      value={topItemsDate}
                      max={todayKey}
                      onChange={(event) => setTopItemsDate(event.target.value)}
                      className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-ink"
                      aria-label="Choose a date for top ordered items"
                    />
                  </label>
                </div>
                <div className="rounded-xl bg-surface-2 p-4">
                  <h4 className="mb-4 text-sm font-semibold">Top items for {topItemsDateLabel}</h4>
                  {topItems.length === 0 ? (
                    <p className="py-3 text-sm text-ink-muted">No orders recorded for {topItemsDateLabel}.</p>
                  ) : (
                    <div className="space-y-4">
                      {topItems.map(([name, quantity], index) => (
                        <div key={name} className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-3">
                          <span className="text-xs text-ink-faint">{index + 1}</span>
                          <div className="min-w-0">
                            <div className="mb-1 flex justify-between gap-2 text-sm">
                              <span className="truncate font-medium">{name}</span>
                              <span className="shrink-0 text-ink-muted">{quantity} sold</span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                              <div className="h-full rounded-full bg-brand" style={{ width: `${(quantity / topItemQuantity) * 100}%` }} />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </>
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


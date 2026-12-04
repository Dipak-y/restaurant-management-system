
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
  Bell,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  RefreshCw,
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

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Orders", icon: ShoppingBag },
  { name: "Tables & QR Generator", icon: Armchair },
  { name: "Menu Manager", icon: Utensils },
  { name: "Staff Management", icon: Users },
  { name: "Attendance", icon: Users },
  { name: "Reservations", icon: CalendarCheck },
  { name: "Analytics", icon: ChartNoAxesCombined },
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

  useEffect(() => {
    api
      .get("dashboard/sales/")
      .then((response) => setSales(Array.isArray(response.data) ? response.data : []))
      .catch(() => setSales([]));
  }, []);

  
const fetchStats = async () => {
  try {
    console.log("Fetching admin dashboard statistics...");

    const response = await api.get("dashboard/overview/");

    console.log("Dashboard API response:", response.data);

    setStats(response.data);
    setError("");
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
      title: "Total Orders",
      value: stats?.total_orders ?? 0,
      icon: ShoppingBag,
      color: "bg-info/15 text-info",
    },
    {
      title: "Today's Orders",
      value: stats?.today_orders ?? 0,
      icon: ChartNoAxesCombined,
      color: "bg-violet/15 text-violet",
    },
    {
      title: "Pending Orders",
      value: stats?.pending_orders ?? 0,
      icon: Bell,
      color: "bg-brand/20 text-aqua",
    },
    {
      title: "Completed Orders",
      value: stats?.completed_orders ?? 0,
      icon: FileText,
      color: "bg-ok/15 text-ok",
    },
    {
      title: "Today's Revenue",
      value: `Rs. ${Number(
        stats?.today_revenue ?? 0
      ).toLocaleString()}`,
      icon: ChartNoAxesCombined,
      color: "bg-ok/15 text-ok",
    },
    {
      title: "Total Tables",
      value: stats?.total_tables ?? 0,
      icon: Armchair,
      color: "bg-violet/15 text-violet",
    },
    {
      title: "Active Tables",
      value: stats?.active_tables ?? 0,
      icon: Armchair,
      color: "bg-info/15 text-info",
    },
    {
      title: "Menu Items",
      value: stats?.total_menu_items ?? 0,
      icon: Utensils,
      color: "bg-warn/15 text-warn",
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
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r bg-surface transition-transform lg:translate-x-0 ${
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
      <main className="min-h-screen lg:ml-72">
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
              <p className="hidden text-sm text-ink-muted sm:block">
                Restaurant Management System
              </p>
            </div>
          </div>

          <button
            onClick={fetchStats}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-surface-2"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </header>

        {/* Page Content */}
        <div className="p-5 md:p-8">
          {activePage === "Overview" ? (
            <>
              <div className="mb-7">
                <h1 className="text-2xl font-bold">
                  Dashboard Overview
                </h1>

                <p className="mt-1 text-sm text-ink-muted">
                  Here's what's happening in your restaurant today.
                </p>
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
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {cards.map((card) => {
                    const Icon = card.icon;

                    return (
                      <div
                        key={card.title}
                        className="rounded-2xl border border-line bg-surface p-5 shadow-sm"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-ink-muted">
                            {card.title}
                          </p>

                          <div className={`rounded-xl p-3 ${card.color}`}>
                            <Icon size={21} />
                          </div>
                        </div>

                        <h3 className="mt-5 text-2xl font-bold">
                          {card.value}
                        </h3>
                      </div>
                    );
                  })}
                </div>
              )}

              <section className="mt-7 rounded-2xl border border-line bg-surface p-6 shadow-sm">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h3 className="font-bold">Revenue, last 7 days</h3>
                    <p className="mt-1 text-sm text-ink-muted">Completed orders only.</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-ink-muted">Today</p>
                    <p className="font-display text-3xl font-semibold">
                      Rs. {Number(stats?.today_revenue ?? 0).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="mt-6">
                  <WeekBars bars={lastSevenDays(sales)} unit=" Rs." />
                </div>
              </section>

              {/* Overview Details */}
              <div className="mt-7 grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
                  <h3 className="font-bold">Order Summary</h3>

                  <p className="mt-2 text-sm text-ink-muted">
                    Current order statistics
                  </p>

                  <div className="mt-6 space-y-4">
                    <div className="flex justify-between">
                      <span className="text-ink-muted">
                        Pending orders
                      </span>
                      <strong>{stats?.pending_orders ?? 0}</strong>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-ink-muted">
                        Completed orders
                      </span>
                      <strong>{stats?.completed_orders ?? 0}</strong>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-ink-muted">
                        Today's orders
                      </span>
                      <strong>{stats?.today_orders ?? 0}</strong>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
                  <h3 className="font-bold">Table Overview</h3>

                  <p className="mt-2 text-sm text-ink-muted">
                    Table availability information
                  </p>

                  <div className="mt-6 space-y-4">
                    <div className="flex justify-between">
                      <span className="text-ink-muted">
                        Total tables
                      </span>
                      <strong>{stats?.total_tables ?? 0}</strong>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-ink-muted">
                        Active tables
                      </span>
                      <strong>{stats?.active_tables ?? 0}</strong>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-ink-muted">
                        Menu items
                      </span>
                      <strong>{stats?.total_menu_items ?? 0}</strong>
                    </div>
                  </div>
                </div>
              </div>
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
          ) : activePage === "Analytics" ? (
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


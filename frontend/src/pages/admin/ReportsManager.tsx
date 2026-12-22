import { useEffect, useMemo, useState } from "react";
import {
  Download,
  RefreshCw,
  FileText,
  CreditCard,
  Receipt,
  Users,
  CalendarDays,
  Armchair,
  UserRound,
  Wallet,
} from "lucide-react";
import api from "../../services/api";

interface OrderItem {
  id: number;
  menu_item_name: string;
  quantity: number;
  unit_price: number | string;
  subtotal: number | string;
}

interface Order {
  id: number;
  order_number: string;
  table_number: number | string;
  customer_name: string;
  customer_phone: string;
  status: string;
  items: OrderItem[];
  created_at: string;
}

const reportTabs = [
  { id: "orders", label: "Orders", icon: FileText },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "tax", label: "Tax Reports", icon: Receipt },
  { id: "staff", label: "Staff", icon: Users },
  { id: "reservations", label: "Reservations", icon: CalendarDays },
  { id: "tables", label: "Tables", icon: Armchair },
  { id: "customers", label: "Customers", icon: UserRound },
  { id: "expenses", label: "Expenses", icon: Wallet },
];

const reportDescriptions: Record<string, string> = {
  payments: "Track verified, pending and rejected customer payments.",
  tax: "Review taxable sales and tax collected during a selected period.",
  staff: "Review staff attendance, working hours and late arrivals.",
  reservations: "Review reservation activity and booking statuses.",
  tables: "Understand table utilization and occupancy.",
  customers: "Review customer visits, order frequency and spending.",
  expenses: "Track restaurant expenses and operating costs.",
};

export default function ReportsManager() {
  const [activeTab, setActiveTab] = useState("orders");

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("ALL");
  const [reportData, setReportData] = useState<Record<string, any> | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("dashboard/orders/");
      const data = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setOrders(data);
    } catch (err) {
      console.error("Reports error:", err);
      setError("Unable to load order reports.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    if (["orders", "payments", "expenses"].includes(activeTab)) return;
    let mounted = true;
    setReportLoading(true);
    const params = new URLSearchParams({ type: activeTab });
    if (startDate) params.set("start_date", startDate);
    if (endDate) params.set("end_date", endDate);
    api.get(`dashboard/reports/operations/?${params.toString()}`)
      .then(({ data }) => { if (mounted) setReportData(data); })
      .catch((err) => { console.error("Report error:", err); if (mounted) setReportData({ error: "Unable to load this report." }); })
      .finally(() => { if (mounted) setReportLoading(false); });
    return () => { mounted = false; };
  }, [activeTab, startDate, endDate]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const orderDate = order.created_at?.slice(0, 10) || "";

      const matchesStart = !startDate || orderDate >= startDate;
      const matchesEnd = !endDate || orderDate <= endDate;
      const matchesStatus =
        status === "ALL" || order.status === status;

      return matchesStart && matchesEnd && matchesStatus;
    });
  }, [orders, startDate, endDate, status]);

  const getOrderTotal = (order: Order) =>
    (order.items || []).reduce(
      (sum, item) => sum + Number(item.subtotal || 0),
      0
    );

  const completedOrders = filteredOrders.filter(
    (order) => order.status === "COMPLETED"
  );

  // This is completed order value, not verified payment revenue.
  const completedOrderValue = completedOrders.reduce(
    (sum, order) => sum + getOrderTotal(order),
    0
  );

  const exportCSV = () => {
    const headers = [
      "Order Number",
      "Customer",
      "Phone",
      "Table",
      "Date",
      "Status",
      "Items",
      "Order Value",
    ];

    const rows = filteredOrders.map((order) => [
      order.order_number,
      order.customer_name,
      order.customer_phone,
      order.table_number,
      new Date(order.created_at).toLocaleString(),
      order.status,
      (order.items || [])
        .map((item) => `${item.menu_item_name} x ${item.quantity}`)
        .join("; "),
      getOrderTotal(order).toFixed(2),
    ]);

    const escapeCSV = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `restaurant-orders-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    link.click();
    URL.revokeObjectURL(url);
  };

  const activeReport = reportTabs.find(
    (tab) => tab.id === activeTab
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-ink">
            Reports
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            View, filter and export restaurant reports.
          </p>
        </div>

        {activeTab === "orders" && (
          <div className="flex gap-2">
            <button
              onClick={fetchOrders}
              disabled={loading}
              className="chulo-glass flex items-center gap-2 rounded-lg px-4 py-2 text-sm disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              onClick={exportCSV}
              disabled={filteredOrders.length === 0}
              className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm text-white hover:bg-brand-hover disabled:opacity-50"
            >
              <Download size={16} />
              Export CSV
            </button>
          </div>
        )}
      </div>

      {/* Report tabs */}
      <div className="chulo-glass overflow-x-auto rounded-xl">
        <div className="flex min-w-max gap-1 p-2">
          {reportTabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium transition ${
                  selected
                    ? "bg-brand text-white"
                    : "text-ink-muted hover:bg-white/10 hover:text-ink"
                }`}
              >
                <Icon size={17} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Order Reports */}
      {activeTab === "orders" && (
        <div className="space-y-6">
          {error && (
            <div className="rounded-lg bg-danger/15 p-4 text-sm text-danger">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex min-h-64 items-center justify-center text-ink-muted">
              <RefreshCw className="mr-2 animate-spin" size={20} />
              Loading order reports...
            </div>
          ) : (
            <>
              {/* Summary cards */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="chulo-glass rounded-xl p-5">
                  <p className="text-sm text-ink-muted">
                    Filtered Orders
                  </p>
                  <h3 className="mt-2 text-2xl font-bold">
                    {filteredOrders.length}
                  </h3>
                </div>

                <div className="chulo-glass rounded-xl p-5">
                  <p className="text-sm text-ink-muted">
                    Completed Orders
                  </p>
                  <h3 className="mt-2 text-2xl font-bold">
                    {completedOrders.length}
                  </h3>
                </div>

                <div className="chulo-glass rounded-xl p-5">
                  <p className="text-sm text-ink-muted">
                    Completed Order Value
                  </p>
                  <h3 className="mt-2 text-2xl font-bold">
                    NPR {completedOrderValue.toLocaleString("en-NP")}
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    Not verified payment revenue.
                  </p>
                </div>
              </div>

              {/* Filters */}
              <div className="chulo-glass rounded-xl p-5">
                <h3 className="mb-4 font-semibold">
                  Filter Order Reports
                </h3>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="mb-2 block text-sm text-ink-muted">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-ink-muted">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      min={startDate || undefined}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-ink-muted">
                      Order Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="PENDING">Pending</option>
                      <option value="VERIFIED">Verified</option>
                      <option value="PREPARING">Preparing</option>
                      <option value="READY">Ready</option>
                      <option value="SERVED">Served</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Orders table */}
              <div className="chulo-glass overflow-hidden rounded-xl">
                <div className="flex items-center gap-2 border-b border-white/10 p-5">
                  <FileText size={20} />
                  <h3 className="font-semibold">Order Details</h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-white/5 text-ink-muted">
                      <tr>
                        <th className="p-4">Order</th>
                        <th className="p-4">Customer</th>
                        <th className="p-4">Table</th>
                        <th className="p-4">Items</th>
                        <th className="p-4">Total</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Date</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="border-t border-white/10">
                          <td className="p-4 font-medium">
                            #{order.order_number.slice(0, 8)}
                          </td>

                          <td className="p-4">
                            <div>{order.customer_name || "Guest"}</div>
                            <div className="text-xs text-ink-muted">
                              {order.customer_phone}
                            </div>
                          </td>

                          <td className="p-4">{order.table_number}</td>

                          <td className="p-4">
                            {(order.items || []).reduce(
                              (sum, item) => sum + item.quantity,
                              0
                            )}
                          </td>

                          <td className="p-4 font-medium">
                            NPR {getOrderTotal(order).toLocaleString("en-NP")}
                          </td>

                          <td className="p-4">
                            <span className="rounded-full bg-white/10 px-2 py-1 text-xs font-medium">
                              {order.status}
                            </span>
                          </td>

                          <td className="whitespace-nowrap p-4">
                            {new Date(order.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}

                      {filteredOrders.length === 0 && (
                        <tr>
                          <td
                            colSpan={7}
                            className="p-8 text-center text-ink-muted"
                          >
                            No orders match your filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Other report sections */}
      {activeTab !== "orders" && activeTab !== "payments" && activeTab !== "expenses" && (
        <div className="chulo-glass rounded-xl p-6">
          <div className="mb-5 grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-ink-muted">Start date<input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1 block w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2" /></label>
            <label className="text-sm text-ink-muted">End date<input type="date" min={startDate || undefined} value={endDate} onChange={e => setEndDate(e.target.value)} className="mt-1 block w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2" /></label>
          </div>
          <div className="mb-5 flex items-center gap-3">
            {activeReport && (
              <div className="rounded-lg bg-white/10 p-3">
                <activeReport.icon size={24} />
              </div>
            )}

            <div>
              <h3 className="text-lg font-semibold">
                {activeReport?.label}
              </h3>
              <p className="mt-1 text-sm text-ink-muted">
                {reportDescriptions[activeTab]}
              </p>
            </div>
          </div>

          {reportLoading ? <p className="p-8 text-center text-ink-muted">Loading report…</p> : reportData?.error ?
            <p className="rounded-lg bg-danger/15 p-4 text-danger">{reportData.error}</p> : activeTab === "tax" ?
              <div className="grid gap-4 md:grid-cols-4">{[["Completed orders", reportData?.orders ?? 0], ["Tax rate", `${reportData?.tax_rate ?? 0}%`], ["Taxable sales", `${reportData?.currency ?? "NPR"} ${Number(reportData?.taxable_sales ?? 0).toLocaleString()}`], ["Estimated tax", `${reportData?.currency ?? "NPR"} ${Number(reportData?.estimated_tax ?? 0).toLocaleString()}`]].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-white/5 p-5"><p className="text-sm text-ink-muted">{label}</p><p className="mt-2 text-xl font-bold">{value}</p></div>)}</div> :
              <div className="overflow-x-auto rounded-lg"><table className="w-full text-left text-sm"><thead className="bg-white/5"><tr>{Object.keys(reportData?.rows?.[0] || {}).map(key => <th key={key} className="p-3 capitalize">{key.replaceAll("_", " ")}</th>)}</tr></thead><tbody>{(reportData?.rows || []).map((row: Record<string, unknown>, index: number) => <tr key={String(row.id ?? index)} className="border-t border-white/10">{Object.entries(row).map(([key, value]) => <td key={key} className="p-3">{value == null ? "—" : typeof value === "object" ? new Date(String(value)).toLocaleString() : String(value)}</td>)}</tr>)}{!reportData?.rows?.length && <tr><td className="p-6 text-center text-ink-muted">No records for this period.</td></tr>}</tbody></table></div>}
        </div>
      )}
    </div>
  );
}

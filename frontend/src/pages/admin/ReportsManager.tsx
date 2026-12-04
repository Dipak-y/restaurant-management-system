
import { useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, FileText } from "lucide-react";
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

export default function ReportsManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("ALL");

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

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const orderDate = order.created_at.slice(0, 10);

      const matchesStart = !startDate || orderDate >= startDate;
      const matchesEnd = !endDate || orderDate <= endDate;
      const matchesStatus =
        status === "ALL" || order.status === status;

      return matchesStart && matchesEnd && matchesStatus;
    });
  }, [orders, startDate, endDate, status]);

  const getOrderTotal = (order: Order) =>
    order.items.reduce(
      (sum, item) => sum + Number(item.subtotal || 0),
      0
    );

  const totalRevenue = filteredOrders
    .filter((order) => order.status === "COMPLETED")
    .reduce((sum, order) => sum + getOrderTotal(order), 0);

  const exportCSV = () => {
    const headers = [
      "Order Number",
      "Customer",
      "Phone",
      "Table",
      "Date",
      "Status",
      "Items",
      "Total",
    ];

    const rows = filteredOrders.map((order) => [
      order.order_number,
      order.customer_name,
      order.customer_phone,
      order.table_number,
      new Date(order.created_at).toLocaleString(),
      order.status,
      order.items
        .map((item) => `${item.menu_item_name} x ${item.quantity}`)
        .join("; "),
      getOrderTotal(order).toFixed(2),
    ]);

    const escapeCSV = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const csv = [
      headers,
      ...rows,
    ]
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

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-64 text-ink-muted">
        <RefreshCw className="animate-spin mr-2" size={20} />
        Loading reports...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-ink">
            Order Reports
          </h2>
          <p className="text-sm text-ink-muted mt-1">
            Review orders, revenue, and restaurant performance.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchOrders}
            className="flex items-center gap-2 border rounded-lg px-4 py-2 text-sm hover:bg-surface-2"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={exportCSV}
            disabled={filteredOrders.length === 0}
            className="flex items-center gap-2 bg-brand text-white rounded-lg px-4 py-2 text-sm hover:bg-brand-hover disabled:opacity-50"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-danger/15 text-danger rounded-lg p-4 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface border rounded-xl p-5">
          <p className="text-sm text-ink-muted">Filtered Orders</p>
          <h3 className="text-2xl font-bold mt-2">
            {filteredOrders.length}
          </h3>
        </div>

        <div className="bg-surface border rounded-xl p-5">
          <p className="text-sm text-ink-muted">Completed Orders</p>
          <h3 className="text-2xl font-bold mt-2">
            {filteredOrders.filter(
              (order) => order.status === "COMPLETED"
            ).length}
          </h3>
        </div>

        <div className="bg-surface border rounded-xl p-5">
          <p className="text-sm text-ink-muted">Completed Revenue</p>
          <h3 className="text-2xl font-bold mt-2">
            NPR {totalRevenue.toLocaleString("en-NP")}
          </h3>
        </div>
      </div>

      <div className="bg-surface border rounded-xl p-5">
        <h3 className="font-semibold mb-4">Filter Reports</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-ink-muted mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm text-ink-muted mb-2">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm text-ink-muted mb-2">
              Order Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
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

      <div className="bg-surface border rounded-xl overflow-hidden">
        <div className="p-5 border-b flex items-center gap-2">
          <FileText size={20} />
          <h3 className="font-semibold">Order Details</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-2 text-ink-muted">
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
                <tr key={order.id} className="border-t">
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
                    {order.items.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    )}
                  </td>

                  <td className="p-4 font-medium">
                    NPR {getOrderTotal(order).toLocaleString("en-NP")}
                  </td>

                  <td className="p-4">
                    <span className="text-xs font-medium rounded-full bg-surface-2 px-2 py-1">
                      {order.status}
                    </span>
                  </td>

                  <td className="p-4 whitespace-nowrap">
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
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, Eye, X, ShoppingBag, Clock3, Check, ChefHat, CircleCheck } from "lucide-react";
import api from "../../services/api";

interface OrderItem {
  id: number;
  menu_item: number;
  menu_item_name: string;
  quantity: number;
  unit_price: string;
  subtotal: string;
  special_instructions: string;
}

interface Order {
  id: number;
  order_number: string;
  table: number;
  table_number: string;
  customer_name: string;
  customer_phone: string;
  status: string;
  notes: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}

const formatPrice = (amount: number) =>
  `Rs. ${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const statusStyles: Record<string, string> = {
  PENDING: "bg-brand/20 text-aqua",
  VERIFIED: "bg-info/15 text-info",
  PREPARING: "bg-violet/15 text-violet",
  READY: "bg-ok/15 text-ok",
  SERVED: "bg-info/15 text-info",
  COMPLETED: "bg-ok/15 text-ok",
  CANCELLED: "bg-danger/15 text-danger",
};

export default function OrdersManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [view, setView] = useState<"board" | "all">("board");

  const fetchOrders = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/orders/list/");

      const data = response.data;
      setOrders(Array.isArray(data) ? data : data.results ?? []);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Unable to load orders. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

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
            void fetchOrders();
          }
        } catch {
          // Ignore malformed messages and keep the admin view connected.
        }
      };

      socket.onerror = () => socket?.close();
      socket.onclose = () => {
        if (!closed) retryTimer = window.setTimeout(connect, 3000);
      };
    };

    connect();
    const fallbackTimer = window.setInterval(() => void fetchOrders(), 10000);

    return () => {
      closed = true;
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      window.clearInterval(fallbackTimer);
      socket?.close();
    };
  }, [fetchOrders]);

  const getOrderTotal = (order: Order) =>
    order.items.reduce(
      (total, item) =>
        total +
        Number(item.subtotal || Number(item.unit_price) * item.quantity),
      0
    );

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "ALL" || order.status === statusFilter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        order.order_number.toLowerCase().includes(searchText) ||
        order.customer_name.toLowerCase().includes(searchText) ||
        order.customer_phone.includes(searchText) ||
        String(order.table_number).toLowerCase().includes(searchText);

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  const totalOrders = orders.length;
  const pendingOrders = orders.filter(
    (order) => order.status === "PENDING"
  ).length;
  const preparingOrders = orders.filter(
    (order) =>
      order.status === "PREPARING" || order.status === "VERIFIED"
  ).length;
  const completedOrders = orders.filter(
    (order) => order.status === "COMPLETED"
  ).length;

  return (
    <div className="space-y-6">
      {/* Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Orders</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Keep every order moving through the kitchen.
          </p>
        </div>

        <button
          onClick={fetchOrders}
          disabled={loading}
          className="chulo-glass flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Orders
        </button>
      </div>

      <div className="flex gap-5 border-b border-line" role="tablist" aria-label="Order views">
        <button role="tab" aria-selected={view === "board"} onClick={() => setView("board")} className={`border-b-2 px-1 pb-3 text-sm font-medium ${view === "board" ? "border-brand text-ink" : "border-transparent text-ink-muted hover:text-ink"}`}>Dispatch board <span className="ml-1.5 rounded-full bg-white/10 px-2 py-0.5 text-xs">{orders.filter((order) => !["COMPLETED", "CANCELLED"].includes(order.status)).length}</span></button>
        <button role="tab" aria-selected={view === "all"} onClick={() => setView("all")} className={`border-b-2 px-1 pb-3 text-sm font-medium ${view === "all" ? "border-brand text-ink" : "border-transparent text-ink-muted hover:text-ink"}`}>All orders <span className="ml-1.5 rounded-full bg-white/10 px-2 py-0.5 text-xs">{totalOrders}</span></button>
      </div>

      {view === "all" && <>
      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Orders", value: totalOrders, color: "text-info" },
          { label: "Pending", value: pendingOrders, color: "text-aqua" },
          {
            label: "Preparing",
            value: preparingOrders,
            color: "text-violet",
          },
          {
            label: "Completed",
            value: completedOrders,
            color: "text-ok",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="chulo-glass rounded-2xl p-5"
          >
            <p className="text-sm text-ink-muted">{stat.label}</p>
            <h2 className={`mt-3 text-3xl font-bold ${stat.color}`}>
              {stat.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Search and Filter */}
      <div className="chulo-glass flex flex-col gap-3 rounded-2xl p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order, customer, phone or table..."
            className="w-full rounded-xl border border-white/15 bg-white/10 py-3 pl-10 pr-4 text-sm outline-none backdrop-blur focus:border-aqua"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm outline-none backdrop-blur focus:border-aqua"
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
      </>}

      {/* Error */}
      {error && (
        <div className="rounded-xl bg-danger/15 p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {view === "board" ? (
        <div className="grid gap-4 xl:grid-cols-4">
          {([
            { key: "PENDING", label: "New orders", Icon: Clock3, color: "text-brand" },
            { key: "VERIFIED", label: "Verified", Icon: Check, color: "text-info" },
            { key: "PREPARING", label: "Preparing", Icon: ChefHat, color: "text-warn" },
            { key: "COMPLETED", label: "Completed", Icon: CircleCheck, color: "text-ok" },
          ] as const).map((column) => {
            const columnOrders = orders.filter((order) => column.key === "COMPLETED" ? ["COMPLETED", "SERVED", "READY"].includes(order.status) : order.status === column.key)
              .filter((order) => !search || `${order.order_number} ${order.customer_name} ${order.customer_phone} ${order.table_number}`.toLowerCase().includes(search.toLowerCase()));
            return <section key={column.key} className="chulo-glass min-w-0 rounded-2xl p-3">
              <div className="mb-3 flex items-center justify-between px-1"><div className="flex items-center gap-2"><column.Icon size={16} className={column.color}/><h2 className="text-sm font-semibold">{column.label}</h2></div><span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-ink-muted">{columnOrders.length}</span></div>
              <div className="space-y-3">
                {loading ? <div className="rounded-xl border border-white/15 p-4 text-sm text-ink-faint">Loading orders…</div> : columnOrders.length === 0 ? <div className="rounded-xl border border-dashed border-white/20 px-3 py-8 text-center text-xs text-ink-faint">No orders here</div> : columnOrders.map((order) => <button key={order.id} onClick={() => setSelectedOrder(order)} className="block w-full rounded-xl border border-white/15 bg-black/25 p-4 text-left shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] transition hover:border-brand/60 hover:bg-black/35">
                  <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-ink-muted">#{order.order_number.slice(0, 8)}</span><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusStyles[order.status] || "bg-surface-2 text-ink-muted"}`}>{order.status}</span></div>
                  <p className="mt-3 truncate text-sm font-semibold">{order.customer_name || "Guest"}</p><p className="mt-0.5 text-xs text-ink-muted">Table {order.table_number} · {order.items.reduce((sum, item) => sum + item.quantity, 0)} items</p>
                  <div className="mt-3 border-t border-white/10 pt-3"><p className="line-clamp-2 text-xs leading-5 text-ink-muted">{order.items.map((item) => `${item.quantity}× ${item.menu_item_name}`).join(" · ")}</p><div className="mt-3 flex items-center justify-between"><span className="text-xs text-ink-faint">{new Date(order.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span><strong className="text-sm">{formatPrice(getOrderTotal(order))}</strong></div></div>
                </button>)}
              </div>
            </section>;
          })}
        </div>
      ) : <>
      {/* Orders Table */}
      <div className="chulo-glass overflow-hidden rounded-2xl">
        <div className="border-b border-white/10 p-5">
          <h3 className="font-bold">All Orders</h3>
          <p className="mt-1 text-sm text-ink-muted">
            {filteredOrders.length} order(s) found
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-ink-muted">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <ShoppingBag className="mx-auto mb-3 text-ink-faint" size={38} />
            <p className="font-semibold text-ink-muted">No orders found</p>
            <p className="mt-1 text-sm text-ink-faint">
              Try changing your search or filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-white/5 text-ink-muted">
                <tr>
                  <th className="px-5 py-4 font-medium">Order</th>
                  <th className="px-5 py-4 font-medium">Customer</th>
                  <th className="px-5 py-4 font-medium">Table</th>
                  <th className="px-5 py-4 font-medium">Items</th>
                  <th className="px-5 py-4 font-medium">Total</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium">Date</th>
                  <th className="px-5 py-4 font-medium">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/10">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-white/5">
                    <td className="px-5 py-4 font-semibold">
                      #{order.order_number.slice(0, 8)}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium">
                        {order.customer_name || "Guest"}
                      </p>
                      <p className="text-xs text-ink-faint">
                        {order.customer_phone}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      Table {order.table_number}
                    </td>

                    <td className="px-5 py-4">
                      {order.items.reduce(
                        (sum, item) => sum + item.quantity,
                        0
                      )}{" "}
                      item(s)
                    </td>

                    <td className="px-5 py-4 font-semibold">
                      {formatPrice(getOrderTotal(order))}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          statusStyles[order.status] ||
                          "bg-surface-2 text-ink-muted"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-ink-muted">
                      {new Date(order.created_at).toLocaleString()}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="flex items-center gap-1 rounded-lg bg-brand/10 px-3 py-2 text-aqua hover:bg-brand/20"
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </>}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="chulo-glass max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl">
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <div>
                <h2 className="text-lg font-bold">Order Details</h2>
                <p className="text-sm text-ink-muted">
                  #{selectedOrder.order_number}
                </p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-2 hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-ink-faint">Customer</p>
                  <p className="font-semibold">
                    {selectedOrder.customer_name || "Guest"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-ink-faint">Phone</p>
                  <p className="font-semibold">
                    {selectedOrder.customer_phone || "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-ink-faint">Table</p>
                  <p className="font-semibold">
                    {selectedOrder.table_number}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-ink-faint">Status</p>
                  <p className="font-semibold">{selectedOrder.status}</p>
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <h3 className="mb-3 font-bold">Ordered Items</h3>

                {selectedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between gap-3 border-b border-white/10 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{item.menu_item_name}</p>
                      <p className="text-xs text-ink-muted">
                        {item.quantity} × {formatPrice(Number(item.unit_price))}
                      </p>

                      {item.special_instructions && (
                        <p className="mt-1 text-xs text-ink-muted">
                          Note: {item.special_instructions}
                        </p>
                      )}
                    </div>

                    <p className="font-semibold">
                      {formatPrice(Number(item.subtotal))}
                    </p>
                  </div>
                ))}
              </div>

              {selectedOrder.notes && (
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-xs text-ink-faint">Order Notes</p>
                  <p className="mt-1 text-sm">{selectedOrder.notes}</p>
                </div>
              )}

              <div className="flex justify-between border-t border-white/10 pt-4 text-lg font-bold">
                <span>Total Amount</span>
                <span className="text-aqua">
                  {formatPrice(getOrderTotal(selectedOrder))}
                </span>
              </div>

              <p className="text-xs text-ink-faint">
                Ordered: {new Date(selectedOrder.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

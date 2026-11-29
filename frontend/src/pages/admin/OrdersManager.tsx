
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, Eye, X, ShoppingBag } from "lucide-react";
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
  PENDING: "bg-orange-100 text-orange-700",
  VERIFIED: "bg-blue-100 text-blue-700",
  PREPARING: "bg-purple-100 text-purple-700",
  READY: "bg-green-100 text-green-700",
  SERVED: "bg-teal-100 text-teal-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default function OrdersManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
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
          <h1 className="text-2xl font-bold">Orders Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and monitor all restaurant orders.
          </p>
        </div>

        <button
          onClick={fetchOrders}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Orders
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Orders", value: totalOrders, color: "text-blue-600" },
          { label: "Pending", value: pendingOrders, color: "text-orange-600" },
          {
            label: "Preparing",
            value: preparingOrders,
            color: "text-purple-600",
          },
          {
            label: "Completed",
            value: completedOrders,
            color: "text-green-600",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{stat.label}</p>
            <h2 className={`mt-3 text-3xl font-bold ${stat.color}`}>
              {stat.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order, customer, phone or table..."
            className="w-full rounded-xl border py-3 pl-10 pr-4 text-sm outline-none focus:border-orange-400"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:border-orange-400"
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

      {/* Error */}
      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b p-5">
          <h3 className="font-bold">All Orders</h3>
          <p className="mt-1 text-sm text-gray-500">
            {filteredOrders.length} order(s) found
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <ShoppingBag className="mx-auto mb-3 text-gray-300" size={38} />
            <p className="font-semibold text-gray-600">No orders found</p>
            <p className="mt-1 text-sm text-gray-400">
              Try changing your search or filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-500">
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

              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-semibold">
                      #{order.order_number.slice(0, 8)}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium">
                        {order.customer_name || "Guest"}
                      </p>
                      <p className="text-xs text-gray-400">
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
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {new Date(order.created_at).toLocaleString()}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="flex items-center gap-1 rounded-lg bg-orange-50 px-3 py-2 text-orange-600 hover:bg-orange-100"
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

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-lg font-bold">Order Details</h2>
                <p className="text-sm text-gray-500">
                  #{selectedOrder.order_number}
                </p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-400">Customer</p>
                  <p className="font-semibold">
                    {selectedOrder.customer_name || "Guest"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Phone</p>
                  <p className="font-semibold">
                    {selectedOrder.customer_phone || "Not provided"}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Table</p>
                  <p className="font-semibold">
                    {selectedOrder.table_number}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Status</p>
                  <p className="font-semibold">{selectedOrder.status}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="mb-3 font-bold">Ordered Items</h3>

                {selectedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between gap-3 border-b py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{item.menu_item_name}</p>
                      <p className="text-xs text-gray-500">
                        {item.quantity} × {formatPrice(Number(item.unit_price))}
                      </p>

                      {item.special_instructions && (
                        <p className="mt-1 text-xs text-gray-500">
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
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-400">Order Notes</p>
                  <p className="mt-1 text-sm">{selectedOrder.notes}</p>
                </div>
              )}

              <div className="flex justify-between border-t pt-4 text-lg font-bold">
                <span>Total Amount</span>
                <span className="text-orange-600">
                  {formatPrice(getOrderTotal(selectedOrder))}
                </span>
              </div>

              <p className="text-xs text-gray-400">
                Ordered: {new Date(selectedOrder.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

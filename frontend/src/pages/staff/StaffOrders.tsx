
import { useEffect, useState } from "react";
import { RefreshCw, ShoppingBag, CheckCircle } from "lucide-react";
import api from "../../services/api";

interface OrderItem {
  id: number;
  menu_item_name: string;
  quantity: number;
  unit_price: string;
  subtotal: string;
  special_instructions: string;
}

interface Order {
  id: number;
  order_number: string;
  table_number: string;
  customer_name: string;
  customer_phone: string;
  status: string;
  notes: string;
  items: OrderItem[];
  created_at: string;
}

export default function StaffOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [verifyingId, setVerifyingId] = useState<number | null>(null);
  const [servingId, setServingId] = useState<number | null>(null);

  const fetchOrders = async () => {
    try {
      setError("");

      const response = await api.get("/orders/list/");

      setOrders(response.data);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        "Unable to load orders. Please check your login."
      );
    } finally {
      setLoading(false);
    }
  };

  const verifyOrder = async (orderId: number) => {
    try {
      setVerifyingId(orderId);
      setError("");
      setSuccess("");

      await api.post(`/orders/${orderId}/verify/`);

      setSuccess("Order verified successfully.");

      await fetchOrders();
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        "Unable to verify this order."
      );
    } finally {
      setVerifyingId(null);
    }
  };

  const serveOrder = async (orderId: number) => {
    try {
      setServingId(orderId);
      setError("");
      setSuccess("");
      await api.post(`/orders/${orderId}/serve/`);
      setSuccess("Order marked as served.");
      await fetchOrders();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Unable to mark this order as served.");
    } finally {
      setServingId(null);
    }
  };

  useEffect(() => {
  fetchOrders();

  const token = sessionStorage.getItem("access_token");

  if (!token) {
    console.error("No access token found for Staff WebSocket");
    return;
  }

  const socket = new WebSocket(
    `ws://127.0.0.1:8000/ws/orders/?token=${encodeURIComponent(token)}`
  );

  socket.onopen = () => {
    console.log("Staff WebSocket connected");
  };

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);

      console.log("Staff received:", data);

      if (
        data.type === "new_order" ||
        data.type === "order_updated"
      ) {
        fetchOrders();
      }
      if (data.type === "waiter_call") {
        setSuccess(data.message || `Customer at table ${data.table_number} needs assistance.`);
      }
    } catch (error) {
      console.error("Invalid WebSocket message:", error);
    }
  };

  socket.onerror = (error) => {
    console.error("Staff WebSocket error:", error);
  };

  socket.onclose = () => {
    console.log("Staff WebSocket disconnected");
  };

  return () => {
    socket.close();
  };
}, []);

  const formatDate = (date: string) =>
    new Date(date).toLocaleString();

  const pendingOrders = orders.filter(
    order => order.status === "PENDING"
  ).length;

  const verifiedOrders = orders.filter(
    order => order.status === "VERIFIED"
  ).length;

  return (
    <div className="min-h-screen p-6">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-ink">
              Orders Dashboard
            </h1>

            <p className="text-sm text-ink-muted">
              Manage and verify customer orders
            </p>
          </div>

          <button
            onClick={fetchOrders}
            className="flex items-center gap-2 rounded-lg bg-surface-3 px-4 py-2 text-white hover:bg-brand-hover"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* Dashboard Statistics */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-xl bg-surface p-5 shadow-sm">
            <p className="text-sm text-ink-muted">
              Total Orders
            </p>

            <h2 className="mt-2 text-3xl font-bold text-ink">
              {orders.length}
            </h2>
          </div>

          <div className="rounded-xl bg-surface p-5 shadow-sm">
            <p className="text-sm text-ink-muted">
              Pending Verification
            </p>

            <h2 className="mt-2 text-3xl font-bold text-aqua">
              {pendingOrders}
            </h2>
          </div>

          <div className="rounded-xl bg-surface p-5 shadow-sm">
            <p className="text-sm text-ink-muted">
              Verified Orders
            </p>

            <h2 className="mt-2 text-3xl font-bold text-ok">
              {verifiedOrders}
            </h2>
          </div>

        </div>

        {/* Success Message */}
        {success && (
          <div className="mb-4 rounded-lg bg-ok/15 p-4 text-ok">
            {success}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-4 rounded-lg bg-danger/15 p-4 text-danger">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <p className="py-10 text-center text-ink-muted">
            Loading orders...
          </p>

        ) : orders.length === 0 ? (

          <div className="rounded-xl bg-surface p-10 text-center shadow-sm">
            <ShoppingBag
              className="mx-auto mb-3 text-ink-faint"
              size={36}
            />

            <p className="text-ink-muted">
              No orders found.
            </p>
          </div>

        ) : (

          <div className="space-y-4">

            {orders.map(order => (

              <div key={order.id} className="rounded-xl bg-surface p-5 shadow-sm">
                {/* Order Header */}
                <div className="flex flex-wrap justify-between gap-3 border-b pb-4">

                  <div>
                    <h2 className="font-bold text-ink">
                      Order #{order.order_number.slice(0, 8)}
                    </h2>

                    <p className="text-sm text-ink-muted">
                      Table {order.table_number}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">

                    <span
                      className={`h-fit rounded-full px-3 py-1 text-sm font-medium ${
                        order.status === "PENDING"
                          ? "bg-brand/20 text-aqua"
                          : order.status === "VERIFIED"
                          ? "bg-info/15 text-info"
                          : order.status === "PREPARING"
                          ? "bg-warn/15 text-warn"
                          : order.status === "READY"
                          ? "bg-ok/15 text-ok"
                          : order.status === "COMPLETED" || order.status === "SERVED"
                          ? "bg-ok/15 text-ok"
                          : "bg-surface-2 text-ink"
                      }`}
                    >
                      {order.status}
                    </span>

                    {/* Verify Button */}
                    {String(order.status).trim().toUpperCase() === "PENDING" && (
                        <button
                            type="button"
                            onClick={() => verifyOrder(order.id)}
                            disabled={verifyingId !== null}
                            className="flex items-center gap-2 rounded-lg bg-ok-solid px-4 py-2 text-sm font-semibold text-white hover:bg-ok-solid/85 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <CheckCircle size={16} />

                            {verifyingId === order.id
                            ? "Verifying..."
                            : "Verify Order"}
                        </button>
                        )}

                    {order.status === "READY" && (
                      <button
                        type="button"
                        onClick={() => serveOrder(order.id)}
                        disabled={servingId !== null || verifyingId !== null}
                        className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <CheckCircle size={16} />
                        {servingId === order.id ? "Updating…" : "Mark as Served"}
                      </button>
                    )}

                  </div>
                </div>

                {/* Customer Details */}
                <div className="grid grid-cols-1 gap-2 py-4 text-sm sm:grid-cols-2">

                  <p>
                    <strong>Customer:</strong>{" "}
                    {order.customer_name || "Guest"}
                  </p>

                  <p>
                    <strong>Phone:</strong>{" "}
                    {order.customer_phone || "Not provided"}
                  </p>

                  <p>
                    <strong>Placed:</strong>{" "}
                    {formatDate(order.created_at)}
                  </p>

                </div>

                {/* Ordered Items */}
                <div className="border-t pt-3">

                  <h3 className="mb-3 font-semibold text-ink">
                    Ordered Items
                  </h3>

                  <div className="space-y-3">

                    {order.items.map(item => (

                      <div
                        key={item.id}
                        className="flex justify-between gap-3 text-sm"
                      >

                        <div>
                          <p className="font-medium">
                            {item.menu_item_name} × {item.quantity}
                          </p>

                          {item.special_instructions && (
                            <p className="text-ink-muted">
                              Note: {item.special_instructions}
                            </p>
                          )}
                        </div>

                        <p className="whitespace-nowrap font-medium">
                          Rs. {item.subtotal}
                        </p>

                      </div>

                    ))}

                  </div>
                </div>

                {/* Order Notes */}
                {order.notes && (
                  <p className="mt-4 border-t pt-3 text-sm text-ink-muted">
                    <strong>Order notes:</strong> {order.notes}
                  </p>
                )}

              </div>

            ))}

          </div>
        )}

      </div>
    </div>
  );
}

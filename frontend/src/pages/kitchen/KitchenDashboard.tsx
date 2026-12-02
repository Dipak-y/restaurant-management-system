
import { useEffect, useState } from "react";
import { RefreshCw, ChefHat, Clock } from "lucide-react";
import api from "../../services/api";

interface KitchenOrderItem {
  id: number;
  menu_item_name: string;
  quantity: number;
  status: string;
  notes?: string;
}

interface KitchenOrder {
  id: number;
  order: number;
  status: string;
  received_at: string;
  items: KitchenOrderItem[];
}

export default function KitchenDashboard() {
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchOrders = async () => {
    try {
      setError("");

      const response = await api.get("/kitchen/orders/");

      setOrders(
        Array.isArray(response.data)
          ? response.data
          : response.data.results || []
      );
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        "Unable to load kitchen orders."
      );
    } finally {
      setLoading(false);
    }
  };

  const updateItemStatus = async (
    itemId: number,
    newStatus: string
  ) => {
    try {
      setUpdatingId(itemId);
      setError("");

      await api.patch(`/kitchen/items/${itemId}/status/`, {
        status: newStatus,
      });

      await fetchOrders();
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Unable to update item status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
  fetchOrders();

  const token = sessionStorage.getItem("access_token");

  if (!token) {
    console.error("No access token found for Kitchen WebSocket");
    return;
  }

  const socket = new WebSocket(
    `ws://127.0.0.1:8000/ws/orders/?token=${encodeURIComponent(token)}`
  );

  socket.onopen = () => {
    console.log("Kitchen WebSocket connected");
  };

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);

      console.log("Kitchen received:", data);

      if (
        data.type === "new_order" ||
        data.type === "order_updated"
      ) {
        fetchOrders();
      }
    } catch (error) {
      console.error("Invalid WebSocket message:", error);
    }
  };

  socket.onerror = (error) => {
    console.error("Kitchen WebSocket error:", error);
  };

  socket.onclose = () => {
    console.log("Kitchen WebSocket disconnected");
  };

  return () => {
    socket.close();
  };
}, []);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-gray-100 text-gray-700";
      case "PREPARING":
        return "bg-orange-100 text-orange-700";
      case "READY":
        return "bg-green-100 text-green-700";
      case "SERVED":
        return "bg-blue-100 text-blue-700";
      case "COMPLETED":
        return "bg-purple-100 text-purple-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        Loading kitchen orders...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-6xl">

        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-bold text-gray-800">
              <ChefHat />
              Kitchen Dashboard
            </h1>
            <p className="mt-2 text-gray-600">
              Prepare and update each order item independently.
            </p>
          </div>

          <button
            onClick={fetchOrders}
            className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 shadow hover:bg-gray-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow">
            <ChefHat
              className="mx-auto mb-3 text-gray-400"
              size={40}
            />
            <h2 className="text-xl font-semibold">
              No kitchen orders
            </h2>
            <p className="mt-2 text-gray-500">
              Verified orders will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl bg-white p-5 shadow"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold">
                    Kitchen Order #{order.id}
                  </h2>

                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${getStatusStyle(
                      order.status
                    )}`}
                  >
                    {order.status}
                  </span>
                </div>

                <p className="mb-3 flex items-center gap-2 text-sm text-gray-500">
                  <Clock size={15} />
                  {new Date(order.received_at).toLocaleString()}
                </p>

                <div className="space-y-4 border-t pt-4">
                  {order.items?.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-gray-800">
                            {item.menu_item_name}
                          </p>

                          <p className="text-sm text-gray-500">
                            Quantity: {item.quantity}
                          </p>

                          {item.notes && (
                            <p className="mt-1 text-sm text-orange-600">
                              Note: {item.notes}
                            </p>
                          )}
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <div className="mt-3">
                        {item.status === "PENDING" && (
                          <button
                            onClick={() =>
                              updateItemStatus(item.id, "PREPARING")
                            }
                            disabled={updatingId !== null}
                            className="w-full rounded-lg bg-orange-500 py-2 font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
                          >
                            {updatingId === item.id
                              ? "Updating..."
                              : "Start Preparing"}
                          </button>
                        )}

                        {item.status === "PREPARING" && (
                          <button
                            onClick={() =>
                              updateItemStatus(item.id, "READY")
                            }
                            disabled={updatingId !== null}
                            className="w-full rounded-lg bg-green-600 py-2 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                          >
                            {updatingId === item.id
                              ? "Updating..."
                              : "Mark as Ready"}
                          </button>
                        )}

                        {item.status === "READY" && (
                          <p className="text-center text-sm font-semibold text-green-700">
                            Ready for waiter
                          </p>
                        )}

                        {item.status === "SERVED" && (
                          <p className="text-center text-sm font-semibold text-blue-700">
                            Served to customer
                          </p>
                        )}

                        {item.status === "COMPLETED" && (
                          <p className="text-center text-sm font-semibold text-purple-700">
                            Completed
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t pt-3 text-sm text-gray-500">
                  {order.items?.filter(
                    (item) => item.status === "READY"
                  ).length || 0}{" "}
                  ready ·{" "}
                  {order.items?.filter(
                    (item) => item.status === "PREPARING"
                  ).length || 0}{" "}
                  preparing ·{" "}
                  {order.items?.filter(
                    (item) => item.status === "COMPLETED"
                  ).length || 0}{" "}
                  completed
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

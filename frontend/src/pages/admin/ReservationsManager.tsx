
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Clock,
  Users,
  CheckCircle,
  XCircle,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";

interface Reservation {
  id: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  reservation_date: string;
  reservation_time: string;
  number_of_guests: number;
  table: number | null;
  table_number: string | null;
  special_requests: string;
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED" | "COMPLETED";
}

const statusStyles: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  CONFIRMED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
  CANCELLED: "bg-gray-100 text-gray-600",
  COMPLETED: "bg-blue-100 text-blue-700",
};

export default function ReservationsManager() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [error, setError] = useState("");

  const fetchReservations = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("reservation/list/");

      setReservations(
        Array.isArray(response.data)
          ? response.data
          : response.data.results ?? []
      );
    } catch (err: any) {
      console.error("Reservation fetch failed:", err.response?.data);
      setError(
        err.response?.data?.detail ||
        "Unable to load reservations."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  const updateStatus = async (
    id: number,
    status: Reservation["status"]
  ) => {
    try {
      setUpdatingId(id);
      setError("");

      await api.patch(`reservation/${id}/`, { status });

      await fetchReservations();
    } catch (err: any) {
      console.error("Reservation update failed:", err.response?.data);
      setError(
        err.response?.data?.detail ||
        "Unable to update reservation."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredReservations =
    filter === "ALL"
      ? reservations
      : reservations.filter((reservation) => reservation.status === filter);

  const counts = {
    ALL: reservations.length,
    PENDING: reservations.filter((r) => r.status === "PENDING").length,
    CONFIRMED: reservations.filter((r) => r.status === "CONFIRMED").length,
    COMPLETED: reservations.filter((r) => r.status === "COMPLETED").length,
    CANCELLED: reservations.filter((r) => r.status === "CANCELLED").length,
    REJECTED: reservations.filter((r) => r.status === "REJECTED").length,
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Reservations</h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage customer table reservations.
          </p>
        </div>

        <button
          onClick={fetchReservations}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Object.entries(counts).map(([status, count]) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`rounded-xl border p-4 text-left ${
              filter === status
                ? "border-orange-400 bg-orange-50"
                : "border-gray-100 bg-white"
            }`}
          >
            <p className="text-xs font-medium text-gray-500">
              {status === "ALL" ? "All Reservations" : status}
            </p>
            <p className="mt-2 text-2xl font-bold">{count}</p>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-xl bg-white p-10 text-center text-gray-500">
          Loading reservations...
        </div>
      ) : filteredReservations.length === 0 ? (
        <div className="rounded-xl border bg-white p-10 text-center text-gray-500">
          No reservations found.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReservations.map((reservation) => (
            <div
              key={reservation.id}
              className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">
                    {reservation.customer_name}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {reservation.customer_phone}
                  </p>
                  {reservation.customer_email && (
                    <p className="text-sm text-gray-500">
                      {reservation.customer_email}
                    </p>
                  )}
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    statusStyles[reservation.status]
                  }`}
                >
                  {reservation.status}
                </span>
              </div>

              <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center gap-2">
                  <CalendarDays size={17} className="text-orange-500" />
                  {reservation.reservation_date}
                </div>

                <div className="flex items-center gap-2">
                  <Clock size={17} className="text-orange-500" />
                  {reservation.reservation_time}
                </div>

                <div className="flex items-center gap-2">
                  <Users size={17} className="text-orange-500" />
                  {reservation.number_of_guests} Guests
                </div>

                <div>
                  Table: {reservation.table_number || "Not assigned"}
                </div>
              </div>

              {reservation.special_requests && (
                <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm">
                  <strong>Special requests:</strong>{" "}
                  {reservation.special_requests}
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
                {reservation.status === "PENDING" && (
                  <>
                    <button
                      disabled={updatingId === reservation.id}
                      onClick={() =>
                        updateStatus(reservation.id, "CONFIRMED")
                      }
                      className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                    >
                      <CheckCircle size={16} />
                      Confirm
                    </button>

                    <button
                      disabled={updatingId === reservation.id}
                      onClick={() =>
                        updateStatus(reservation.id, "REJECTED")
                      }
                      className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      <XCircle size={16} />
                      Reject
                    </button>
                  </>
                )}

                {reservation.status === "CONFIRMED" && (
                  <button
                    disabled={updatingId === reservation.id}
                    onClick={() =>
                      updateStatus(reservation.id, "COMPLETED")
                    }
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Mark Completed
                  </button>
                )}

                {["PENDING", "CONFIRMED"].includes(reservation.status) && (
                  <button
                    disabled={updatingId === reservation.id}
                    onClick={() =>
                      updateStatus(reservation.id, "CANCELLED")
                    }
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

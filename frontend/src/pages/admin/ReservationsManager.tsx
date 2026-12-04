import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  Users,
  CheckCircle,
  XCircle,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";
import SeatTable from "../../components/SeatTable";
import WeekBars from "../../components/WeekBars";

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
  PENDING: "bg-warn/15 text-warn",
  CONFIRMED: "bg-ok/15 text-ok",
  REJECTED: "bg-danger/15 text-danger",
  CANCELLED: "bg-surface-2 text-ink-muted",
  COMPLETED: "bg-info/15 text-info",
};

function ReservationList() {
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
          <p className="mt-1 text-sm text-ink-muted">
            Manage customer table reservations.
          </p>
        </div>

        <button
          onClick={fetchReservations}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border bg-surface px-4 py-2 text-sm hover:bg-surface-2"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-lg bg-danger/15 p-4 text-sm text-danger">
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
                ? "border-aqua bg-brand/10"
                : "border-line bg-surface"
            }`}
          >
            <p className="text-xs font-medium text-ink-muted">
              {status === "ALL" ? "All Reservations" : status}
            </p>
            <p className="mt-2 text-2xl font-bold">{count}</p>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-xl bg-surface p-10 text-center text-ink-muted">
          Loading reservations...
        </div>
      ) : filteredReservations.length === 0 ? (
        <div className="rounded-xl border bg-surface p-10 text-center text-ink-muted">
          No reservations found.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReservations.map((reservation) => (
            <div
              key={reservation.id}
              className="rounded-2xl border border-line bg-surface p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold">
                    {reservation.customer_name}
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    {reservation.customer_phone}
                  </p>
                  {reservation.customer_email && (
                    <p className="text-sm text-ink-muted">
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
                  <CalendarDays size={17} className="text-aqua" />
                  {reservation.reservation_date}
                </div>

                <div className="flex items-center gap-2">
                  <Clock size={17} className="text-aqua" />
                  {reservation.reservation_time}
                </div>

                <div className="flex items-center gap-2">
                  <Users size={17} className="text-aqua" />
                  {reservation.number_of_guests} Guests
                </div>

                <div>
                  Table: {reservation.table_number || "Not assigned"}
                </div>
              </div>

              {reservation.special_requests && (
                <div className="mt-4 rounded-lg bg-surface-2 p-3 text-sm">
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
                      className="flex items-center gap-2 rounded-lg bg-ok-solid px-4 py-2 text-sm font-medium text-white hover:bg-ok-solid/85 disabled:opacity-50"
                    >
                      <CheckCircle size={16} />
                      Confirm
                    </button>

                    <button
                      disabled={updatingId === reservation.id}
                      onClick={() =>
                        updateStatus(reservation.id, "REJECTED")
                      }
                      className="flex items-center gap-2 rounded-lg bg-danger-solid px-4 py-2 text-sm font-medium text-white hover:bg-danger-solid/85 disabled:opacity-50"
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
                    className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-50"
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
                    className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink-muted hover:bg-surface-2 disabled:opacity-50"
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

interface DiningTable {
  id: number;
  table_number: string;
  capacity: number;
  section: string;
  status: string;
  is_active: boolean;
}

const ACTIVE = ["PENDING", "CONFIRMED"];
const today = () => new Date().toLocaleDateString("en-CA");
const label = (status: string) => status.charAt(0) + status.slice(1).toLowerCase();

function Row({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="text-ink-muted">{name}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

export default function ReservationsManager() {
  const [tab, setTab] = useState<"map" | "list">("map");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [date, setDate] = useState(today());
  const [section, setSection] = useState("ALL");
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [selectedRes, setSelectedRes] = useState<number | null>(null);
  const [assignTo, setAssignTo] = useState("");

  const load = async () => {
    try {
      const [resResponse, tableResponse] = await Promise.all([
        api.get("reservation/list/"),
        api.get("table/"),
      ]);
      const unwrap = (data: any) => (Array.isArray(data) ? data : data.results ?? []);
      setReservations(unwrap(resResponse.data));
      setTables(unwrap(tableResponse.data));
      setError("");
    } catch (err: any) {
      console.error("Reservation map load failed:", err.response?.data);
      setError(err.response?.data?.detail || "Unable to load reservations or tables.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const patch = async (id: number, body: Record<string, unknown>, failure: string) => {
    try {
      setBusy(true);
      await api.patch(`reservation/${id}/`, body);
      setAssignTo("");
      await load();
    } catch (err: any) {
      console.error(failure, err.response?.data);
      const data = err.response?.data;
      setError(data?.detail || (data && Object.values(data).flat().join(" ")) || failure);
    } finally {
      setBusy(false);
    }
  };

  const dayReservations = useMemo(
    () => reservations.filter((r) => r.reservation_date === date && ACTIVE.includes(r.status)),
    [reservations, date]
  );
  const byTable = useMemo(
    () =>
      new Map(
        dayReservations.filter((r) => r.table != null).map((r) => [r.table as number, r])
      ),
    [dayReservations]
  );
  const unassigned = dayReservations.filter((r) => r.table == null);

  const sections = ["ALL", ...Array.from(new Set(tables.map((t) => t.section).filter(Boolean)))];
  const visibleTables = tables.filter((t) => section === "ALL" || t.section === section);

  const activeRes =
    selectedRes != null
      ? reservations.find((r) => r.id === selectedRes)
      : selectedTable != null
        ? byTable.get(selectedTable)
        : undefined;
  const activeTable =
    selectedTable != null
      ? tables.find((t) => t.id === selectedTable)
      : activeRes?.table != null
        ? tables.find((t) => t.id === activeRes.table)
        : undefined;

  const freeTables = activeRes
    ? tables.filter(
        (t) =>
          t.is_active &&
          t.status !== "INACTIVE" &&
          t.capacity >= activeRes.number_of_guests &&
          !byTable.has(t.id)
      )
    : [];

  const weekBars = useMemo(() => {
    const base = new Date(`${date}T12:00:00`);
    const monday = new Date(base);
    monday.setDate(base.getDate() - ((base.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(monday);
      day.setDate(monday.getDate() + index);
      const key = day.toLocaleDateString("en-CA");
      return {
        label: day.toLocaleDateString("en-US", { weekday: "short" }),
        value: reservations.filter(
          (r) => r.reservation_date === key && !["REJECTED", "CANCELLED"].includes(r.status)
        ).length,
        highlight: key === date,
      };
    });
  }, [reservations, date]);
  const weekTotal = weekBars.reduce((sum, bar) => sum + bar.value, 0);

  const pickTable = (id: number) => {
    setSelectedRes(null);
    setSelectedTable(id);
  };
  const pickReservation = (id: number) => {
    setSelectedTable(null);
    setSelectedRes(id);
  };

  const pill = (active: boolean) =>
    `min-h-11 rounded-full px-5 text-sm font-medium transition-colors ${
      active
        ? "bg-aqua text-canvas"
        : "border border-line text-ink-muted hover:border-aqua/50 hover:text-ink"
    }`;
  const action = "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold text-white transition-colors disabled:opacity-50";

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Reservations</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Pick a date to see which tables are booked and manage each booking.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="reservation-date" className="sr-only">
            Reservation date
          </label>
          <input
            id="reservation-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value || today())}
            className="min-h-11 rounded-xl border border-line px-3 text-sm"
          />
          <button
            onClick={() => load()}
            disabled={loading}
            aria-label="Refresh reservations"
            className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm hover:bg-surface-2"
          >
            <RefreshCw size={16} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>

      <div role="tablist" className="mb-6 flex gap-6 border-b border-line">
        {([["map", "Table map"], ["list", "All reservations"]] as const).map(([id, text]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px min-h-11 border-b-2 px-1 text-sm font-medium transition-colors ${
              tab === id ? "border-aqua text-ink" : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {text}
          </button>
        ))}
      </div>

      {tab === "list" ? (
        <ReservationList />
      ) : (
        <>
          {error && (
            <div role="alert" className="mb-5 rounded-xl border border-danger/30 bg-danger/15 p-4 text-sm text-danger">
              {error}
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-line bg-surface p-10 text-center text-ink-muted">
              Loading tables and reservations...
            </div>
          ) : (
            <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
              <section aria-label="Table map">
                <div className="mb-6 flex flex-wrap gap-3">
                  {sections.map((name) => (
                    <button key={name} onClick={() => setSection(name)} aria-pressed={section === name} className={pill(section === name)}>
                      {name === "ALL" ? "All tables" : name}
                    </button>
                  ))}
                </div>

                {visibleTables.length === 0 ? (
                  <div className="rounded-2xl border border-line bg-surface p-10 text-center text-ink-muted">
                    No tables here yet. Add tables in Tables &amp; QR Generator.
                  </div>
                ) : (
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-x-4 gap-y-8">
                    {visibleTables.map((table) => (
                      <SeatTable
                        key={table.id}
                        name={table.table_number}
                        capacity={table.capacity}
                        state={
                          !table.is_active || table.status === "INACTIVE"
                            ? "inactive"
                            : byTable.has(table.id)
                              ? "booked"
                              : "free"
                        }
                        selected={activeTable?.id === table.id}
                        onSelect={() => pickTable(table.id)}
                      />
                    ))}
                  </div>
                )}
              </section>

              <aside className="space-y-6">
                <section className="rounded-2xl border border-line bg-surface p-5" aria-live="polite">
                  <h3 className="text-lg font-semibold">Reservation data</h3>

                  {activeRes ? (
                    <>
                      <div className="mt-4 flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{activeRes.customer_name}</p>
                          <p className="text-xs text-ink-faint">#{activeRes.id}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[activeRes.status]}`}>
                          {label(activeRes.status)}
                        </span>
                      </div>

                      <dl className="mt-3 divide-y divide-line">
                        <Row name="Date">{activeRes.reservation_date}</Row>
                        <Row name="Time">{activeRes.reservation_time.slice(0, 5)}</Row>
                        <Row name="Guests">{activeRes.number_of_guests}</Row>
                        <Row name="Table">{activeRes.table_number || "Not assigned"}</Row>
                        <Row name="Request">{activeRes.special_requests || "—"}</Row>
                        <Row name="Contact">
                          {activeRes.customer_phone}
                          {activeRes.customer_email && (
                            <span className="block text-xs font-normal text-ink-muted">{activeRes.customer_email}</span>
                          )}
                        </Row>
                      </dl>

                      {activeRes.table == null && ACTIVE.includes(activeRes.status) && (
                        <div className="mt-4">
                          <label htmlFor="assign-table" className="mb-2 block text-sm font-medium">
                            Assign a table
                          </label>
                          <div className="flex gap-2">
                            <select
                              id="assign-table"
                              value={assignTo}
                              onChange={(event) => setAssignTo(event.target.value)}
                              className="min-h-11 flex-1 rounded-xl border border-line px-3 text-sm"
                            >
                              <option value="">Choose a table</option>
                              {freeTables.map((t) => (
                                <option key={t.id} value={t.id}>
                                  Table {t.table_number} · seats {t.capacity}
                                </option>
                              ))}
                            </select>
                            <button
                              disabled={!assignTo || busy}
                              onClick={() => patch(activeRes.id, { table: Number(assignTo) }, "Unable to assign table.")}
                              className="min-h-11 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
                            >
                              Assign
                            </button>
                          </div>
                          {freeTables.length === 0 && (
                            <p className="mt-2 text-xs text-ink-muted">No free table fits {activeRes.number_of_guests} guests on this date.</p>
                          )}
                        </div>
                      )}

                      <div className="mt-5 flex flex-wrap gap-2">
                        {activeRes.status === "PENDING" && (
                          <>
                            <button disabled={busy} onClick={() => patch(activeRes.id, { status: "CONFIRMED" }, "Unable to update reservation.")} className={`${action} bg-ok-solid hover:bg-ok-solid/85`}>
                              <CheckCircle size={16} aria-hidden="true" /> Confirm
                            </button>
                            <button disabled={busy} onClick={() => patch(activeRes.id, { status: "REJECTED" }, "Unable to update reservation.")} className={`${action} bg-danger-solid hover:bg-danger-solid/85`}>
                              <XCircle size={16} aria-hidden="true" /> Reject
                            </button>
                          </>
                        )}
                        {activeRes.status === "CONFIRMED" && (
                          <button disabled={busy} onClick={() => patch(activeRes.id, { status: "COMPLETED" }, "Unable to update reservation.")} className={`${action} bg-brand hover:bg-brand-hover`}>
                            Mark completed
                          </button>
                        )}
                        {ACTIVE.includes(activeRes.status) && (
                          <button disabled={busy} onClick={() => patch(activeRes.id, { status: "CANCELLED" }, "Unable to update reservation.")} className={`${action} border border-line !text-ink-muted hover:bg-surface-2`}>
                            Cancel
                          </button>
                        )}
                      </div>
                    </>
                  ) : activeTable ? (
                    <p className="mt-3 text-sm text-ink-muted">
                      Table {activeTable.table_number} ({activeTable.section || "no section"}, seats {activeTable.capacity}) has
                      no active reservation on {date}.
                    </p>
                  ) : (
                    <p className="mt-3 text-sm text-ink-muted">Select a table to see its booking for {date}.</p>
                  )}
                </section>

                {unassigned.length > 0 && (
                  <section className="rounded-2xl border border-line bg-surface p-5">
                    <h3 className="text-lg font-semibold">Needs a table</h3>
                    <ul className="mt-3 space-y-2">
                      {unassigned.map((r) => (
                        <li key={r.id}>
                          <button
                            onClick={() => pickReservation(r.id)}
                            className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-3 text-left text-sm ${
                              activeRes?.id === r.id ? "border-aqua bg-aqua/10" : "border-line hover:bg-surface-2"
                            }`}
                          >
                            <span className="font-medium">{r.customer_name}</span>
                            <span className="flex items-center gap-3 text-ink-muted">
                              <span className="flex items-center gap-1"><Clock size={14} aria-hidden="true" />{r.reservation_time.slice(0, 5)}</span>
                              <span className="flex items-center gap-1"><Users size={14} aria-hidden="true" />{r.number_of_guests}</span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section className="rounded-2xl border border-line bg-surface p-5">
                  <h3 className="text-lg font-semibold">Reservations this week</h3>
                  <p className="mt-2 font-display text-4xl font-semibold">{weekTotal}</p>
                  <p className="mb-5 text-sm text-ink-muted">Monday to Sunday, excluding rejected and cancelled.</p>
                  <WeekBars bars={weekBars} />
                </section>
              </aside>
            </div>
          )}
        </>
      )}
    </div>
  );
}

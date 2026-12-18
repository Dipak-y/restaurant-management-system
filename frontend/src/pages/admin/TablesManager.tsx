
import { useEffect, useRef, useState } from "react";
import {
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  Download,
  Printer,
  ExternalLink,
  X,
  Save,
  QrCode,
  Users,
} from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import api from "../../services/api";

interface DiningTable {
  id: number;
  table_number: string;
  capacity: number;
  section: string;
  location_note: string;
  qr_token: string;
  status: string;
  is_active: boolean;
}

interface TableForm {
  table_number: string;
  capacity: number;
  section: string;
  location_note: string;
  status: string;
  is_active: boolean;
}

const emptyForm: TableForm = {
  table_number: "",
  capacity: 4,
  section: "Indoor",
  location_note: "",
  status: "AVAILABLE",
  is_active: true,
};

export default function TablesManager() {
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<DiningTable | null>(null);
  const [form, setForm] = useState<TableForm>(emptyForm);

  const qrRefs = useRef<Record<number, HTMLCanvasElement | null>>({});

  const getGuestUrl = (table: DiningTable) =>
    `${window.location.origin}/table/${table.qr_token}`;

  const fetchTables = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/table/");
      const data = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setTables(data);
    } catch (err: any) {
      setError(
        err.response?.data?.detail || "Unable to load restaurant tables."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  const openCreateModal = () => {
    setEditingTable(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (table: DiningTable) => {
    setEditingTable(table);
    setForm({
      table_number: table.table_number,
      capacity: table.capacity,
      section: table.section,
      location_note: table.location_note || "",
      status: table.status,
      is_active: table.is_active,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingTable(null);
    setForm(emptyForm);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: name === "capacity" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setSaving(true);

      if (editingTable) {
        await api.patch(`/table/${editingTable.id}/`, form);
        alert("Table updated successfully.");
      } else {
        await api.post("/table/", form);
        alert("Table and QR token created successfully.");
      }

      closeModal();
      await fetchTables();
    } catch (err: any) {
        const data = err.response?.data;

        let message = "Unable to save table.";

        if (typeof data === "string") {
          message = data;
        } else if (data && typeof data === "object") {
          message = Object.entries(data)
            .map(([key, value]) => {
              const detail = Array.isArray(value)
                ? value.join(", ")
                : typeof value === "object"
                  ? JSON.stringify(value)
                  : String(value);

              return `${key}: ${detail}`;
            })
            .join("\n");
        } else if (err.message) {
          message = err.message;
        }

        alert(message);
      } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (table: DiningTable) => {
    if (
      !window.confirm(
        `Are you sure you want to delete Table ${table.table_number}?`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/table/${table.id}/`);
      alert("Table deleted successfully.");
      await fetchTables();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Unable to delete table.");
    }
  };

  const downloadQR = (table: DiningTable) => {
    const canvas = qrRefs.current[table.id];

    if (!canvas) {
      alert("QR code is not ready yet.");
      return;
    }

    const link = document.createElement("a");
    link.download = `table-${table.table_number}-qr.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const printQR = (table: DiningTable) => {
    const canvas = qrRefs.current[table.id];

    if (!canvas) {
      alert("QR code is not ready yet.");
      return;
    }

    const image = canvas.toDataURL("image/png");
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print QR codes.");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Table ${table.table_number} QR Code</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              text-align: center;
              padding: 40px;
            }
            img { width: 260px; height: 260px; }
          </style>
        </head>
        <body>
          <h1>Table ${table.table_number}</h1>
          <p>${table.section}</p>
          <img src="${image}" />
          <p>Scan to view our menu</p>
          <script>
            window.onload = () => {
              window.print();
              window.onafterprint = () => window.close();
            };
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  const openGuestPage = (table: DiningTable) => {
    window.open(getGuestUrl(table), "_blank", "noopener,noreferrer");
  };

  const activeCount = tables.filter((table) => table.is_active).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Tables & QR Generator</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Manage restaurant tables and customer QR codes.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={fetchTables}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border bg-surface px-4 py-2 text-sm hover:bg-surface-2"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand"
          >
            <Plus size={17} />
            Add Table
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border bg-surface p-5 shadow-sm">
          <p className="text-sm text-ink-muted">Total Tables</p>
          <h3 className="mt-2 text-2xl font-bold">{tables.length}</h3>
        </div>

        <div className="rounded-2xl border bg-surface p-5 shadow-sm">
          <p className="text-sm text-ink-muted">Active Tables</p>
          <h3 className="mt-2 text-2xl font-bold">{activeCount}</h3>
        </div>

        <div className="rounded-2xl border bg-surface p-5 shadow-sm">
          <p className="text-sm text-ink-muted">QR Codes Available</p>
          <h3 className="mt-2 text-2xl font-bold">
            {tables.filter((table) => table.is_active).length}
          </h3>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-danger/15 p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {/* Table Cards */}
      {loading ? (
        <div className="rounded-2xl border bg-surface p-10 text-center text-ink-muted">
          Loading tables...
        </div>
      ) : tables.length === 0 ? (
        <div className="rounded-2xl border bg-surface p-10 text-center text-ink-muted">
          <QrCode className="mx-auto mb-3" size={35} />
          No tables created yet. Click Add Table to begin.
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {tables.map((table) => (
            <div
              key={table.id}
              className="rounded-2xl border bg-surface p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold">
                    Table {table.table_number}
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    {table.section || "No section specified"}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    table.is_active
                      ? "bg-ok/15 text-ok"
                      : "bg-danger/15 text-danger"
                  }`}
                >
                  {table.is_active ? "QR Active" : "QR Disabled"}
                </span>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col items-center justify-center rounded-xl bg-surface-2 p-4">
                  <QRCodeCanvas
                    value={getGuestUrl(table)}
                    size={180}
                    level="H"
                    includeMargin
                    ref={(element) => {
                      qrRefs.current[table.id] = element;
                    }}
                  />
                  <p className="mt-2 text-xs text-ink-muted">
                    Scan to view menu
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Users size={17} className="text-aqua" />
                    <span>{table.capacity} Guests</span>
                  </div>

                  <div>
                    <p className="text-xs text-ink-muted">Location Note</p>
                    <p className="mt-1 text-sm">
                      {table.location_note || "No location note"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-ink-muted">Table Status</p>
                    <p className="mt-1 text-sm font-semibold">
                      {table.status}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-ink-muted">QR Token</p>
                    <p className="mt-1 break-all font-mono text-xs text-ink-muted">
                      {table.qr_token}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
                <button
                  onClick={() => openEditModal(table)}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-surface-2"
                >
                  <Pencil size={15} />
                  Edit
                </button>

                <button
                  onClick={() => downloadQR(table)}
                  disabled={!table.is_active}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-surface-2 disabled:opacity-40"
                >
                  <Download size={15} />
                  Download
                </button>

                <button
                  onClick={() => printQR(table)}
                  disabled={!table.is_active}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-surface-2 disabled:opacity-40"
                >
                  <Printer size={15} />
                  Print
                </button>

                <button
                  onClick={() => openGuestPage(table)}
                  disabled={!table.is_active}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-surface-2 disabled:opacity-40"
                >
                  <ExternalLink size={15} />
                  Guest Page
                </button>

                <button
                  onClick={() => handleDelete(table)}
                  className="flex items-center gap-2 rounded-lg border border-danger/30 px-3 py-2 text-sm text-danger hover:bg-danger/15"
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-6 w-full max-w-xl rounded-2xl bg-surface p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold">
                {editingTable ? "Edit Table" : "Add Restaurant Table"}
              </h3>

              <button onClick={closeModal}>
                <X />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Table Number *
                </label>
                <input
                  name="table_number"
                  value={form.table_number}
                  onChange={handleChange}
                  placeholder="Example: H1, 01, T1"
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Table Type / Section
                  </label>
                  <select
                    name="section"
                    value={form.section}
                    onChange={handleChange}
                    className="w-full rounded-lg border p-3"
                  >
                    <option value="Indoor">Indoor</option>
                    <option value="Outdoor">Outdoor</option>
                    <option value="Hut">Hut</option>
                    <option value="Garden">Garden</option>
                    <option value="Terrace">Terrace</option>
                    <option value="VIP">VIP</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Guest Capacity *
                  </label>
                  <input
                    name="capacity"
                    type="number"
                    min="1"
                    value={form.capacity}
                    onChange={handleChange}
                    required
                    className="w-full rounded-lg border p-3"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Location Note
                </label>
                <input
                  name="location_note"
                  value={form.location_note}
                  onChange={handleChange}
                  placeholder="Example: Near the garden entrance"
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Table Status
                </label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="w-full rounded-lg border p-3"
                >
                  <option value="AVAILABLE">Available</option>
                  <option value="OCCUPIED">Occupied</option>
                  <option value="RESERVED">Reserved</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>

              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm((previous) => ({
                      ...previous,
                      is_active: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-aqua"
                />
                Enable customer QR access
              </label>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border px-5 py-2"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-brand px-5 py-2 font-semibold text-white hover:bg-brand disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving
                    ? "Saving..."
                    : editingTable
                      ? "Save Changes"
                      : "Create Table & QR"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

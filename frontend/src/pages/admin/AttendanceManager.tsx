import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import api from "../../services/api";

type Row = { id: number; staff_id: number; name: string; role: string; date: string; clock_in: string; clock_out: string | null; hours: number | null; status: string };
const stamp = (value: string | null) => value ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—";

export default function AttendanceManager() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [staffId, setStaffId] = useState("all");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");
  const load = async () => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (staffId !== "all") params.set("staff_id", staffId);
      if (role) params.set("role", role);
      if (status) params.set("status", status.replaceAll(" ", "_"));
      if (start) params.set("start", start);
      if (end) params.set("end", end);
      const response = await api.get(`accounts/attendance/?${params.toString()}`);
      setRows(Array.isArray(response.data) ? response.data : []);
    } catch { setError("Unable to load attendance records. Check your access and try again."); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, [staffId, role, status, start, end]);
  const staff = useMemo(() => [...new Map(rows.map(row => [row.staff_id, row.name])).entries()], [rows]);
  const totalHours = rows.reduce((total, row) => total + (row.hours ?? 0), 0);
  const count = (value: string) => rows.filter(row => row.status === value).length;
  const workingDays = new Set(rows.map(row => `${row.staff_id}-${row.date}`)).size;
  const trackedShifts = rows.filter(row => row.hours != null).length;
  const presentDays = count("PRESENT") + count("LATE");
  return <section className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-xl font-bold">Staff Attendance</h3><p className="mt-1 text-sm text-ink-muted">Clock-ins are recorded at sign-in. An open shift is shown as missed clock-out until staff explicitly sign out.</p></div><button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm"><RefreshCw size={15}/>Refresh</button></header>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
      {[ ["Working days", workingDays], ["Present days", presentDays], ["Absent days", "Not tracked"], ["Late arrivals", count("LATE")], ["Total hours", totalHours.toFixed(2)], ["Average hours", trackedShifts ? (totalHours / trackedShifts).toFixed(2) : "—"] ].map(([label, value]) => <div key={label} className="rounded-xl border border-line bg-surface p-4"><p className="text-sm text-ink-muted">{label}</p><strong className="mt-1 block text-xl">{value}</strong></div>)}
    </div>
    <div className="grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 xl:grid-cols-6">
      <label className="relative"><span className="sr-only">Search staff ID or name</span><Search className="absolute left-3 top-3 text-ink-faint" size={16}/><input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === "Enter" && void load()} placeholder="Search ID or name" className="w-full rounded-lg border border-line py-2 pl-9 pr-3"/></label>
      <select aria-label="Staff member" value={staffId} onChange={e => setStaffId(e.target.value)} className="rounded-lg border border-line px-3 py-2"><option value="all">All Staff</option>{staff.map(([id, name]) => <option key={id} value={id}>{name} (#{id})</option>)}</select>
      <select aria-label="Role" value={role} onChange={e => setRole(e.target.value)} className="rounded-lg border border-line px-3 py-2"><option value="">All roles</option>{["ADMIN", "MANAGER", "WAITER", "KITCHEN"].map(v => <option key={v}>{v}</option>)}</select>
      <select aria-label="Attendance status" value={status} onChange={e => setStatus(e.target.value)} className="rounded-lg border border-line px-3 py-2"><option value="">All statuses</option>{["PRESENT", "LATE", "MISSED_CLOCK_OUT"].map(v => <option key={v}>{v.replaceAll("_", " ")}</option>)}</select>
      <input aria-label="From date" type="date" value={start} onChange={e => setStart(e.target.value)} className="rounded-lg border border-line px-3 py-2"/><input aria-label="To date" type="date" value={end} onChange={e => setEnd(e.target.value)} className="rounded-lg border border-line px-3 py-2"/>
      <button onClick={() => void load()} className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white">Search</button>
    </div>
    {error && <p role="alert" className="rounded-lg bg-danger/15 p-3 text-sm text-danger">{error}</p>}
    <div className="overflow-x-auto rounded-xl border border-line"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-surface-2 text-ink-muted"><tr>{["Staff ID", "Staff Name", "Role", "Date", "Clock-in", "Clock-out", "Total Hours", "Attendance Status"].map(item => <th key={item} className="px-4 py-3 font-medium">{item}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan={8} className="p-8 text-center text-ink-muted">Loading attendance…</td></tr> : rows.length ? rows.map(row => <tr key={row.id} className="border-t border-line"><td className="px-4 py-3">{row.staff_id}</td><td className="px-4 py-3 font-medium">{row.name}</td><td className="px-4 py-3">{row.role}</td><td className="px-4 py-3">{row.date}</td><td className="px-4 py-3">{stamp(row.clock_in)}</td><td className="px-4 py-3">{stamp(row.clock_out)}</td><td className="px-4 py-3">{row.hours == null ? "—" : row.hours.toFixed(2)}</td><td className="px-4 py-3">{row.status.replaceAll("_", " ")}</td></tr>) : <tr><td colSpan={8} className="p-8 text-center text-ink-muted">No attendance records match these filters.</td></tr>}</tbody></table></div>
    <p className="text-xs text-ink-faint">Summary covers the selected date range. Absent days require assigned staff shifts; this RMS does not yet configure shifts, so absence totals cannot be determined reliably.</p>
  </section>;
}

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowUpRight, ClipboardList, Globe2, LoaderCircle, PhoneCall, ShoppingCart, Utensils } from "lucide-react";
import api from "../../services/api";

interface TableInfo {
  table_number: string;
  section?: string;
}

interface RestaurantInfo {
  name: string;
  website?: string | null;
}

export default function CustomerHome() {
  const { qrToken = "" } = useParams<{ qrToken: string }>();
  const navigate = useNavigate();
  const [table, setTable] = useState<TableInfo | null>(null);
  const [restaurant, setRestaurant] = useState<RestaurantInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [calling, setCalling] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [pendingCallId, setPendingCallId] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      api.get(`/table/qr/${qrToken}/`),
      api.get("/restaurant/1/").catch(() => null),
    ])
      .then(([tableResponse, restaurantResponse]) => {
        setTable(tableResponse.data);
        if (restaurantResponse) setRestaurant(restaurantResponse.data);
      })
      .catch((err) => setError(err.response?.data?.detail || "This table QR code is invalid or unavailable."))
      .finally(() => setLoading(false));
  }, [qrToken]);

  useEffect(() => {
    if (pendingCallId === null) return;

    const checkAcceptance = async () => {
      try {
        const response = await api.get(`/table/qr/${qrToken}/call-waiter/`, { params: { call_id: pendingCallId } });
        if (response.data.accepted) {
          setNotice(response.data.detail || "A staff member is on the way.");
          setPendingCallId(null);
        }
      } catch {
        setNotice("We couldn’t check your request. Please call again or ask a staff member.");
        setPendingCallId(null);
      }
    };

    void checkAcceptance();
    const timer = window.setInterval(() => void checkAcceptance(), 2500);
    return () => window.clearInterval(timer);
  }, [pendingCallId, qrToken]);

  const callWaiter = async () => {
    try {
      setCalling(true);
      setNotice("");
      setError("");
      const response = await api.post(`/table/qr/${qrToken}/call-waiter/`);
      setNotice(response.data.detail || "Your request has been sent. Waiting for a staff member to accept.");
      setPendingCallId(response.data.call_id);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Unable to call a waiter. Please ask a staff member for help.");
    } finally {
      setCalling(false);
    }
  };

  const website = restaurant?.website?.trim()
    ? (/^https?:\/\//i.test(restaurant.website) ? restaurant.website : `https://${restaurant.website}`)
    : "";

  if (loading) return <main className="grid min-h-screen place-items-center text-ink-muted"><LoaderCircle className="animate-spin" /> <span className="sr-only">Loading table</span></main>;
  if (error && !table) return <main className="grid min-h-screen place-items-center px-5"><p role="alert" className="rounded-2xl bg-danger/15 p-5 text-danger">{error}</p></main>;

  const actions = [
    { title: "Browse menu", description: "Explore dishes and place an order.", icon: Utensils, onClick: () => navigate(`/table/${qrToken}/menu`), primary: true },
    { title: "Your cart", description: "Review items you’ve chosen.", icon: ShoppingCart, onClick: () => navigate(`/table/${qrToken}/cart`) },
    { title: "My order", description: "Check the progress of an order.", icon: ClipboardList, onClick: () => navigate(`/table/${qrToken}/track`) },
    { title: calling ? "Calling waiter…" : "Call waiter", description: "Ask a staff member for assistance.", icon: PhoneCall, onClick: () => void callWaiter(), disabled: calling },
  ];

  return (
    <main className="min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-brand">Welcome to {restaurant?.name || "our restaurant"}</p>
            <h1 className="mt-1 text-3xl font-semibold">How can we help?</h1>
            <p className="mt-2 text-ink-muted">{table?.section ? `${table.section} · ` : ""}Table {table?.table_number}</p>
          </div>
          <span className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink-muted">Table service</span>
        </header>

        {notice && <p role="status" className="mb-5 rounded-xl bg-ok/15 p-4 text-sm text-ok">{notice}</p>}
        {error && <p role="alert" className="mb-5 rounded-xl bg-danger/15 p-4 text-sm text-danger">{error}</p>}

        <section className="grid gap-4 sm:grid-cols-2">
          {actions.map(({ title, description, icon: Icon, onClick, primary, disabled }) => (
            <button key={title} onClick={onClick} disabled={disabled} className={`group flex min-h-36 items-start gap-4 rounded-2xl border p-5 text-left transition hover:-translate-y-0.5 hover:border-brand/60 disabled:opacity-60 ${primary ? "border-brand/50 bg-brand/10" : "border-line bg-surface"}`}>
              <span className={`rounded-xl p-3 ${primary ? "bg-brand text-white" : "bg-surface-2 text-brand"}`}><Icon size={21} /></span>
              <span><span className="flex items-center gap-2 font-semibold">{title}<ArrowUpRight size={15} className="text-ink-faint transition group-hover:text-brand" /></span><span className="mt-1 block text-sm text-ink-muted">{description}</span></span>
            </button>
          ))}
          {website ? (
            <a href={website} target="_blank" rel="noreferrer" className="group flex min-h-36 items-start gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand/60">
              <span className="rounded-xl bg-surface-2 p-3 text-brand"><Globe2 size={21} /></span>
              <span><span className="flex items-center gap-2 font-semibold">View site<ArrowUpRight size={15} className="text-ink-faint transition group-hover:text-brand" /></span><span className="mt-1 block text-sm text-ink-muted">Visit the restaurant website.</span></span>
            </a>
          ) : (
            <div className="flex min-h-36 items-start gap-4 rounded-2xl border border-line bg-surface p-5 opacity-70" aria-label="Restaurant website is not configured">
              <span className="rounded-xl bg-surface-2 p-3 text-ink-faint"><Globe2 size={21} /></span>
              <span><span className="font-semibold">View site</span><span className="mt-1 block text-sm text-ink-muted">Restaurant website not available.</span></span>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

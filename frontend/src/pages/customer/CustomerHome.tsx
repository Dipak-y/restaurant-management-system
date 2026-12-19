
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Globe2,
  LoaderCircle,
  Phone,
  ShoppingCart,
  Utensils,
  X,
} from "lucide-react";
import api from "../../services/api";
import "./CustomerHome.css";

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

  useEffect(() => {
    Promise.all([
      api.get(`/table/qr/${qrToken}/`),
      api.get("/restaurant/1/").catch(() => null),
    ])
      .then(([tableResponse, restaurantResponse]) => {
        setTable(tableResponse.data);
        if (restaurantResponse) {
          setRestaurant(restaurantResponse.data);
        }
      })
      .catch((err) =>
        setError(
          err.response?.data?.detail ||
            "This table QR code is invalid or unavailable."
        )
      )
      .finally(() => setLoading(false));
  }, [qrToken]);

  const callWaiter = async () => {
    try {
      setCalling(true);
      setNotice("");
      setError("");

      const response = await api.post(
        `/table/qr/${qrToken}/call-waiter/`
      );

      setNotice(response.data.detail || "A waiter has been notified.");
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Unable to call a waiter. Please ask a staff member for help."
      );
    } finally {
      setCalling(false);
    }
  };

  const website = restaurant?.website?.trim()
    ? /^https?:\/\//i.test(restaurant.website)
      ? restaurant.website
      : `https://${restaurant.website}`
    : "";

  const restaurantName = restaurant?.name || "Chulo & Co.";

  const actions = [
    {
      title: "Browse menu",
      description: "Explore dishes and place an order.",
      icon: Utensils,
      onClick: () => navigate(`/table/${qrToken}/menu`),
      primary: true,
    },
    {
      title: "Your cart",
      description: "Review your chosen items.",
      icon: ShoppingCart,
      onClick: () => navigate(`/table/${qrToken}/cart`),
    },
    {
      title: "My order",
      description: "Track the progress of your order.",
      icon: ClipboardList,
      onClick: () => navigate(`/table/${qrToken}/track`),
    },
    {
      title: calling ? "Calling..." : "Call waiter",
      description: "Ask a staff member for assistance.",
      icon: Phone,
      onClick: () => void callWaiter(),
      disabled: calling,
    },
  ];

  if (loading) {
    return (
      <main className="chulo-loading">
        <LoaderCircle className="chulo-spinner" size={40} />
        <p>Preparing your dining experience...</p>
      </main>
    );
  }

  if (error && !table) {
    return (
      <main className="chulo-error">
        <div className="chulo-error-card">
          <Utensils size={38} />
          <h2>Something went wrong</h2>
          <p role="alert">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="chulo-page">

      {/* HERO */}
      <section className="chulo-hero">
        <div className="chulo-hero-overlay" />

        <div className="chulo-hero-content">

          {/* BRAND HEADER */}
          <header className="chulo-header">

            <div className="chulo-brand">
              <img
                src="/images/logo.png"
                alt="Chulo & Co. Restaurant"
                className="chulo-logo"
              />
            </div>

            <div className="chulo-table-pill">
              <Utensils size={20} />
              <span>
                Table {table?.table_number}
                {table?.section ? ` · ${table.section}` : ""}
              </span>
            </div>

          </header>

          {/* WELCOME TEXT */}
          <div className="chulo-welcome">
            <p className="chulo-welcome-label">
              Welcome to <span>{restaurantName}</span>
            </p>

            <h1>
              How can we <span>help?</span>
            </h1>

            <p className="chulo-subtitle">
              Enjoy your dining experience with us.

            </p>
          </div>

        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="chulo-content">

        {/* ALERTS */}
        {notice && (
          <div className="chulo-alert chulo-success" role="status">
            <CheckCircle2 size={27} />
            <span>{notice}</span>
            <button
              onClick={() => setNotice("")}
              aria-label="Close notification"
            >
              <X size={21} />
            </button>
          </div>
        )}

        {error && (
          <div className="chulo-alert chulo-danger" role="alert">
            <span>{error}</span>
            <button
              onClick={() => setError("")}
              aria-label="Close error"
            >
              <X size={21} />
            </button>
          </div>
        )}

        {/* ACTION CARDS */}
        <section className="chulo-actions">

          {actions.map(
            ({ title, description, icon: Icon, onClick, disabled }) => (
              <button
                key={title}
                onClick={onClick}
                disabled={disabled}
                className={`chulo-action-card ${
                  title === "Browse menu" ? "chulo-primary-card" : ""
                }`}
              >
                <span className="chulo-action-icon">
                  <Icon size={39} strokeWidth={1.8} />
                </span>

                <span className="chulo-action-text">
                  <strong>{title}</strong>
                  <small>{description}</small>
                </span>

                <span className="chulo-action-arrow">
                  {disabled ? (
                    <LoaderCircle size={22} className="chulo-spinner" />
                  ) : (
                    <ArrowRight size={25} />
                  )}
                </span>
              </button>
            )
          )}

        </section>

        {/* RESTAURANT WEBSITE */}
        {website ? (
          <a
            href={website}
            target="_blank"
            rel="noreferrer"
            className="chulo-website-card"
          >
            <span className="chulo-website-icon">
              <Globe2 size={42} />
            </span>

            <span className="chulo-website-text">
              <strong>View site</strong>
              <small>Visit the restaurant website.</small>
            </span>

            <ExternalLink size={29} className="chulo-external-icon" />
          </a>
        ) : (
          <div className="chulo-website-card chulo-website-disabled">
            <span className="chulo-website-icon">
              <Globe2 size={42} />
            </span>

            <span className="chulo-website-text">
              <strong>View site</strong>
              <small>Visit the restaurant website.</small>
            </span>
          </div>
        )}
      </section>
    </main>
  );
}

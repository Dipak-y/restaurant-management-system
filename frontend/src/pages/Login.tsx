
import axios from "axios";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { LoaderCircle, LockKeyhole, User } from "lucide-react";
import { useAuth } from  "../context/AuthContext";
import CoffeeCup, { BeanMark } from "../components/CoffeeCup";

export default function Login() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const role = (await login(username, password)).toUpperCase();

        if (role === "ADMIN" || role === "SUPERUSER") {
          navigate("/admin/dashboard");
        } else if (role === "KITCHEN") {
          navigate("/kitchen/dashboard");
        } else if (role === "WAITER" || role === "MANAGER") {
          navigate("/staff/orders");
        } else {
          setError("Your account does not have a valid staff role.");
          await logout();
        }
    } catch (err: unknown) {
      console.error("Login error:", err);

      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.detail ||
          err.message ||
          "Unable to connect to the server."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const field = "flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 focus-within:border-aqua focus-within:ring-2 focus-within:ring-aqua/30";

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3">
            <span className="glow-ring flex h-11 w-11 items-center justify-center rounded-xl bg-surface-2">
              <BeanMark size={26} />
            </span>
            <span className="font-display text-lg font-semibold">Brew &amp; Bean</span>
          </div>

          <h1 className="text-4xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-2 text-ink-muted">
            Sign in to manage orders, tables and your kitchen.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="username" className="mb-2 block text-sm font-medium text-ink">
                Username
              </label>
              <div className={field}>
                <User size={18} className="text-ink-faint" aria-hidden="true" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Enter your username"
                  required
                  className="min-h-12 w-full bg-transparent py-3 outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-ink">
                Password
              </label>
              <div className={field}>
                <LockKeyhole size={18} className="text-ink-faint" aria-hidden="true" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                  className="min-h-12 w-full bg-transparent py-3 outline-none"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-danger/30 bg-danger/15 p-3 text-sm text-danger">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-6 font-semibold text-white shadow-md transition-colors hover:bg-brand-hover disabled:opacity-60"
            >
              {loading && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </section>

      <aside className="relative hidden items-center justify-center overflow-hidden border-l border-line bg-gradient-to-br from-surface to-canvas lg:flex">
        <CoffeeCup className="w-[min(32rem,78%)]" />
        <div className="absolute inset-x-12 bottom-12">
          <p className="font-display text-3xl font-semibold">Every order, perfectly timed.</p>
          <p className="mt-2 max-w-sm text-ink-muted">
            From the QR code on the table to the kitchen pass, one calm dashboard keeps service flowing.
          </p>
        </div>
      </aside>
    </main>
  );
}

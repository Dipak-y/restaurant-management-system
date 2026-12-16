
import axios from "axios";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { LoaderCircle, LockKeyhole, User } from "lucide-react";
import { useAuth } from  "../context/AuthContext";
import CoffeeCup, { BeanMark } from "../components/CoffeeCup";
import { px } from "framer-motion";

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

  const field = "flex items-center gap-3 rounded-xl border border-line bg-white px-4 focus-within:border-aqua focus-within:ring-2 focus-within:ring-aqua/30";

  return (
    <main className=" relative flex min-h-screen items-center justify-center px-5 py-12">
       <video autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-cover">
    <source src="/videos/intro.mp4" type="video/mp4" />
    </video>
     <div className="absolute inset-0 bg-black/60" />
     <div className="logo-shine absolute left-4 top-4 z-30">
       <img
         src="/images/logo.png"
         alt="Restaurant Logo"
         className="h-24 w-auto object-contain"
       />
     </div>
        <section className="relative flex w-full items-center justify-center ">
          <div className="w-full max-w-xs">
          <div className="mb-10 flex items-center gap-3">
          </div>
          {/* <div className="absolute left-8 top-18 z-20 sm:left-10 sm:top-8">
            <img src="/images/logo.png" alt="Restaurant Logo" className="h-24 w-auto object-contain sm:h-16"></img>
            </div> */}
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <div className={'${field} relative justify-center'}>
                <User size={18} className="absolute left-10 text--500" aria-hidden="true" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="Username"
                  required
                  className="min-h-12 w-full bg-transparent py-3 text-center outline-none"
                />
              </div>
            </div>

            <div>
              <div className={'${field} relative justify-center'}>
                <LockKeyhole size={18} className="absolute left-10 text-white-500" aria-hidden="true" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Password"
                  required
                  className="min-h-12 w-full bg-transparent py-3 text-center outline-none"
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
    </main>
  );
}

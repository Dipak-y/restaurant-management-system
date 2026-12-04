import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function ChangePassword() {
  const { setPasswordChanged, role } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState(""); const [next, setNext] = useState(""); const [error, setError] = useState("");
  const submit = async () => {
    setError("");
    try { await api.post("accounts/password/change/", { current_password: current, new_password: next }); setPasswordChanged(); navigate(role === "ADMIN" ? "/admin/dashboard" : role === "KITCHEN" ? "/kitchen/dashboard" : "/staff/orders", { replace: true }); }
    catch (e: any) { setError(e.response?.data?.detail || e.response?.data?.new_password?.join(" ") || "Unable to change password."); }
  };
  return <main className="flex min-h-screen items-center justify-center p-5"><section className="w-full max-w-md space-y-4 rounded-2xl border border-line bg-surface p-6"><h1 className="text-2xl font-bold">Change your password</h1><p className="text-sm text-ink-muted">An administrator reset your password. Choose a new password to continue.</p><input type="password" autoComplete="current-password" placeholder="Temporary current password" value={current} onChange={e => setCurrent(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2"/><input type="password" autoComplete="new-password" placeholder="New password" value={next} onChange={e => setNext(e.target.value)} className="w-full rounded-lg border border-line px-3 py-2"/>{error && <p role="alert" className="text-sm text-danger">{error}</p>}<button onClick={() => void submit()} disabled={!current || !next} className="w-full rounded-lg bg-brand px-4 py-2 font-medium text-white disabled:opacity-50">Update password</button></section></main>;
}

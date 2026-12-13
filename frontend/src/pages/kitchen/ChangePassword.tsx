import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import api from "../../services/api";
export function ChangePassword() {
  const [message, setMessage] = useState({ text: "", ok: false });
  const [saving, setSaving] = useState(false);
  const input = "w-full rounded-lg border border-line px-3 py-2 text-sm";
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    if (data.new_password !== data.confirm) {
      setMessage({ text: "The new passwords don't match.", ok: false });
      return;
    }
    try {
      setSaving(true);
      await api.post("/accounts/password/change/", { current_password: data.current_password, new_password: data.new_password });
      form.reset();
      setMessage({ text: "Password changed.", ok: true });
    } catch (err: any) {
      setMessage({ text: err.response?.data?.detail || err.response?.data?.new_password?.join(" ") || "Unable to change password. Try again.", ok: false });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-semibold">Change password</h2>
      {([["current_password", "Current password", "current-password"], ["new_password", "New password", "new-password"], ["confirm", "Confirm new password", "new-password"]] as const).map(([name, label, auto]) => (
        <label key={name} className="block text-sm text-ink-muted">{label}
        <div className="relative">
      <input name={name} type={showPasswords[name] ? "text" : "password"} autoComplete={auto} required className={`${input} pr-10`}/>
      <button type="button" onClick={() => setShowPasswords(prev => ({...prev, [name]: !prev[name], }))}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
        aria-label={showPasswords[name] ? "Hide password" : "Show password"}>
        {showPasswords[name] ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
        </label>
      ))}
      {message.text && <p role="status" className={`text-sm ${message.ok ? "text-ok" : "text-danger"}`}>{message.text}</p>}
      <button disabled={saving} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Update password</button>
    </form>
  );
}
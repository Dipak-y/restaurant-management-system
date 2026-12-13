import { useState, type FormEvent } from "react";
import api from "../../services/api";
import { BUZZ, TONES, playAlert, unlockSound, type AlertSettings } from "./alerts";

export function PasswordForm() {
  const [message, setMessage] = useState({ text: "", ok: false });
  const [saving, setSaving] = useState(false);
  const input = "w-full rounded-lg border border-line px-3 py-2 text-sm";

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
          <input name={name} type="password" autoComplete={auto} required className={input} />
        </label>
      ))}
      {message.text && <p role="status" className={`text-sm ${message.ok ? "text-ok" : "text-danger"}`}>{message.text}</p>}
      <button disabled={saving} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Update password</button>
    </form>
  );
}

export default function Settings({ value, onChange }: { value: AlertSettings; onChange: (v: AlertSettings) => void }) {
  const set = (patch: Partial<AlertSettings>) => onChange({ ...value, ...patch });
  const row = "flex items-center justify-between gap-4 border-b border-line py-3 text-sm";
  const select = "rounded-lg border border-line px-3 py-2";
  const toggles = [["sound", "Sound"], ["vibrate", "Vibration (Android; not supported on iPhone)"], ["newOrders", "Alert for new orders"]] as const;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-semibold">Alerts on this device</h2>
      {toggles.map(([key, label]) => (
        <label key={key} className={row}>{label}
          <input type="checkbox" className="h-5 w-5 accent-brand" checked={value[key]} onChange={e => set({ [key]: e.target.checked })} />
        </label>
      ))}
      <label className={row}>Sound tone
        <select className={select} value={value.tone} onChange={e => set({ tone: e.target.value as AlertSettings["tone"] })}>
          {Object.entries(TONES).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}
        </select>
      </label>
      <label className={row}>Volume
        <input type="range" min="0.1" max="1" step="0.1" className="accent-brand" value={value.volume} onChange={e => set({ volume: Number(e.target.value) })} />
      </label>
      <label className={row}>Vibration pattern
        <select className={select} value={value.buzz} onChange={e => set({ buzz: e.target.value as AlertSettings["buzz"] })}>
          {Object.entries(BUZZ).map(([key, b]) => <option key={key} value={key}>{b.label}</option>)}
        </select>
      </label>
      <label className={row}>Repeat while a table is calling
        <select className={select} value={value.repeat} onChange={e => set({ repeat: Number(e.target.value) })}>
          <option value={0}>Don't repeat</option>
          {[3, 5, 10].map(s => <option key={s} value={s}>Every {s} seconds</option>)}
        </select>
      </label>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white" onClick={async () => { await unlockSound(); playAlert(value); }}>Test alert</button>
      </div>
    </section>
    <PasswordForm />
    </div>
  );
}
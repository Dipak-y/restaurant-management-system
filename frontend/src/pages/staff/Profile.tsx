import { useEffect, useState, type FormEvent } from "react";
import api from "../../services/api";
import { PasswordForm } from "./Settings";

interface Me {
  username: string; first_name: string; last_name: string; email: string; phone: string; role: string;
  profile_image: string | null;
  documents: { id: number; title: string; uploaded_at: string }[];
  logs: { id: number; action: string; ip_address: string | null; created_at: string }[];
}

const box = "rounded-xl border border-line bg-surface p-5";
const input = "w-full rounded-lg border border-line px-3 py-2 text-sm";
const button = "rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover";
const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export default function Profile({ onSaved, base = '${base}/', password }: { onSaved: (me: Me) => void; base?: string; password?: boolean }) {  const [me, setMe] = useState<Me | null>(null);
  const [message, setMessage] = useState("");

  const failed = (err: any) => {
    const data = err.response?.data;
    setMessage(data?.detail || (data && Object.values(data).flat().join(" ")) || "Something went wrong. Try again.");
  };

  useEffect(() => { api.get(`${base}/`).then(r => setMe(r.data)).catch(failed); }, []);

  const send = async (event: FormEvent<HTMLFormElement>, method: "post" | "patch", url: string, done: string) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const photo = data.get("profile_image");
    if (photo instanceof File && !photo.size) data.delete("profile_image");
    try {
      const response = await api[method](url, data, multipart);
      setMe(response.data);
      onSaved(response.data);
      setMessage(done);
      if (method === "post") form.reset();
    } catch (err) { failed(err); }
  };

  const download = async (id: number, title: string) => {
    try {
      const response = await api.get(`${base}/documents/${id}/`, { responseType: "blob" });
      const name = /filename="?([^";]+)/.exec(response.headers["content-disposition"] || "")?.[1];
      const link = document.createElement("a");
      link.href = URL.createObjectURL(response.data);
      link.download = name || `${title}.${response.data.type.split("/")[1] || "file"}`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) { failed(err); }
  };

  if (!me) return <p className="text-ink-muted">{message || "Loading profile…"}</p>;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {message && <p role="status" className="rounded-lg bg-surface-2 p-3 text-sm lg:col-span-2">{message}</p>}
      <form className={`${box} space-y-3`} onSubmit={e => send(e, "patch", `${base}/`, "Profile saved.")}>
        <div className="flex items-center gap-4">
          {me.profile_image
            ? <img src={me.profile_image} alt="Your profile" className="h-16 w-16 rounded-full object-cover" />
            : <span className="grid h-16 w-16 place-items-center rounded-full bg-surface-3 text-2xl font-semibold">{me.username[0].toUpperCase()}</span>}
          <div><h2 className="font-semibold">{me.username}</h2><p className="text-sm text-ink-muted">{me.role}</p></div>
        </div>
        {(["first_name", "last_name", "email", "phone"] as const).map(field => (
          <label key={field} className="block text-sm capitalize text-ink-muted">
            {field.replace("_", " ")}
            <input name={field} type={field === "email" ? "email" : "text"} defaultValue={me[field]} className={input} />
          </label>
        ))}
        <label className="block text-sm text-ink-muted">Profile photo<input name="profile_image" type="file" accept="image/*" className={input} /></label>
        <button className={button}>Save profile</button>
      </form>

      <div className="space-y-5">
        <section className={box}>
          <h2 className="mb-3 font-semibold">My documents</h2>
          {me.documents.map(d => (
            <div key={d.id} className="flex justify-between border-b border-line py-2 text-sm">
              <span>{d.title}</span>
              <button className="text-aqua underline" onClick={() => download(d.id, d.title)}>Download</button>
            </div>
          ))}
          {!me.documents.length && <p className="text-sm text-ink-muted">No documents yet.</p>}
          <form className="mt-3 space-y-2" onSubmit={e => send(e, "post", `${base}/documents/`, "Document uploaded.")}>
            <input name="title" required placeholder="e.g. Citizenship, certificate" aria-label="Document title" className={input} />
            <input name="file" type="file" required accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" aria-label="Document file" className={input} />
            <button className={button}>Upload document</button>
          </form>
        </section>

        <section className={box}>
          <h2 className="mb-3 font-semibold">Login history</h2>
          <div className="max-h-72 overflow-y-auto">
            {me.logs.map(log => (
              <div key={log.id} className="flex flex-wrap justify-between gap-2 border-b border-line py-2 text-sm">
                <span>{log.action.replaceAll("_", " ").toLowerCase()}</span>
                <span className="text-ink-muted">{new Date(log.created_at).toLocaleString()} {log.ip_address}</span>
              </div>
            ))}
          </div>
        </section>
        {password && <PasswordForm />}
      </div>
    </div>
  );
}
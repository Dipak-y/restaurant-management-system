import { useEffect, useState, type ReactNode } from "react";
import {
  Save,
  RefreshCw,
  ShieldCheck,
  ChevronDown,
  Store,
  SlidersHorizontal,
  Bell,
  Clock,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const RESTAURANT_ID = 1;
const SETTINGS_ID = 1;

interface Restaurant {
  name: string;
  description: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  is_active: boolean;
  logo?: string | null;
}

interface BusinessSettings {
  currency: string;
  tax_rate: number | string;
  service_charge_rate: number | string;
  qr_ordering_enabled: boolean;
  online_ordering_enabled: boolean;
  customer_ordering_available: boolean;
  minimum_order_amount: number | string;
  new_order_sound: boolean;
  waiter_call_alerts: boolean;
  kitchen_notifications: boolean;
  reservation_notifications: boolean;
}

interface OperatingHour {
  id: number;
  day: number;
  day_name: string;
  opening_time: string | null;
  closing_time: string | null;
  is_closed: boolean;
}

type SectionId =
  | "restaurant"
  | "business"
  | "notifications"
  | "security"
  | "hours";

const initialRestaurant: Restaurant = {
  name: "",
  description: "",
  phone: "",
  email: "",
  address: "",
  website: "",
  is_active: true,
};

const initialSettings: BusinessSettings = {
  currency: "NPR",
  tax_rate: 0,
  service_charge_rate: 0,
  qr_ordering_enabled: true,
  online_ordering_enabled: true,
  customer_ordering_available: true,
  minimum_order_amount: 0,
  new_order_sound: true,
  waiter_call_alerts: true,
  kitchen_notifications: true,
  reservation_notifications: true,
};

/* ---------- Collapsible section (defined OUTSIDE main component so inputs keep focus) ---------- */
interface AccordionSectionProps {
  id: SectionId;
  title: string;
  subtitle: string;
  icon: ReactNode;
  open: boolean;
  onToggle: (id: SectionId) => void;
  children: ReactNode;
}

function AccordionSection({
  id,
  title,
  subtitle,
  icon,
  open,
  onToggle,
  children,
}: AccordionSectionProps) {
  return (
    <section className="chulo-glass overflow-hidden rounded-xl">
      <button
        type="button"
        onClick={() => onToggle(id)}
        aria-expanded={open}
        aria-controls={`settings-panel-${id}`}
        id={`settings-header-${id}`}
        className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-ink-muted">
          {icon}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-base font-semibold text-ink">
            {title}
          </span>
          <span className="block text-sm text-ink-muted truncate">
            {subtitle}
          </span>
        </span>
        <ChevronDown
          size={20}
          className={`shrink-0 text-ink-muted transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          id={`settings-panel-${id}`}
          role="region"
          aria-labelledby={`settings-header-${id}`}
          className="border-t border-white/10 p-6 space-y-4"
        >
          {children}
        </div>
      )}
    </section>
  );
}

export default function SettingsManager() {
  const [restaurant, setRestaurant] = useState<Restaurant>(initialRestaurant);
  const [settings, setSettings] = useState<BusinessSettings>(initialSettings);
  const [hours, setHours] = useState<OperatingHour[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingRestaurant, setSavingRestaurant] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingHour, setSavingHour] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [securityMessage, setSecurityMessage] = useState("");
  const [securityError, setSecurityError] = useState("");
  const [activities, setActivities] = useState<
    { username: string; action: string; created_at: string }[]
  >([]);
  const [activeSessions, setActiveSessions] = useState<
    { username: string; role: string; login_at: string }[]
  >([]);
  const { logout } = useAuth();

  // null = everything collapsed (default view = header list only)
  const [openSection, setOpenSection] = useState<SectionId | null>(null);

  const toggleSection = (id: SectionId) =>
    setOpenSection((current) => (current === id ? null : id));

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError("");

      const [restaurantRes, settingsRes, hoursRes] = await Promise.all([
        api.get(`restaurant/${RESTAURANT_ID}/`),
        api.get(`restaurant/settings/${SETTINGS_ID}/`),
        api.get("restaurant/hours/"),
      ]);

      setRestaurant({ ...initialRestaurant, ...restaurantRes.data });
      setSettings({ ...initialSettings, ...settingsRes.data });
      setHours(
        Array.isArray(hoursRes.data)
          ? hoursRes.data
          : hoursRes.data.results || []
      );

      try {
        const activityRes = await api.get("accounts/security/activity/");
        setActivities(Array.isArray(activityRes.data) ? activityRes.data : []);
        const sessionsRes = await api.get("accounts/security/sessions/");
        setActiveSessions(
          Array.isArray(sessionsRes.data) ? sessionsRes.data : []
        );
      } catch {
        setActivities([]);
        setActiveSessions([]);
      }
    } catch (err) {
      console.error(err);
      setError("Unable to load restaurant settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const updateRestaurant = async () => {
    try {
      setSavingRestaurant(true);
      setMessage("");
      setError("");

      if (logoFile) {
        const data = new FormData();
        Object.entries(restaurant).forEach(([key, value]) =>
          data.append(key, String(value ?? ""))
        );
        data.append("logo", logoFile);
        await api.patch(`restaurant/${RESTAURANT_ID}/`, data, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setLogoFile(null);
      } else {
        await api.patch(`restaurant/${RESTAURANT_ID}/`, restaurant);
      }

      setMessage("Restaurant information updated successfully.");
    } catch (err) {
      console.error(err);
      setError("Failed to update restaurant information.");
    } finally {
      setSavingRestaurant(false);
    }
  };

  const updateBusinessSettings = async () => {
    try {
      setSavingSettings(true);
      setMessage("");
      setError("");

      await api.patch(`restaurant/settings/${SETTINGS_ID}/`, settings);

      setMessage("Business settings updated successfully.");
    } catch (err) {
      console.error(err);
      setError("Failed to update business settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  const updateHour = async (hour: OperatingHour) => {
    try {
      setSavingHour(hour.id);
      setMessage("");
      setError("");

      await api.patch(`restaurant/hours/${hour.id}/`, {
        opening_time: hour.opening_time || null,
        closing_time: hour.closing_time || null,
        is_closed: hour.is_closed,
      });

      setMessage(`${hour.day_name} hours updated successfully.`);
    } catch (err) {
      console.error(err);
      setError(`Failed to update ${hour.day_name} hours.`);
    } finally {
      setSavingHour(null);
    }
  };

  const updateHourField = (
    id: number,
    field: keyof OperatingHour,
    value: string | boolean | null
  ) => {
    setHours((previous) =>
      previous.map((hour) =>
        hour.id === id ? { ...hour, [field]: value } : hour
      )
    );
  };

  const changePassword = async () => {
    setSecurityError("");
    setSecurityMessage("");
    try {
      const response = await api.post("accounts/password/change/", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setSecurityMessage(response.data.detail);
      setCurrentPassword("");
      setNewPassword("");
    } catch (err: any) {
      setSecurityError(
        err.response?.data?.detail ||
          err.response?.data?.new_password?.join(" ") ||
          "Unable to change password."
      );
    }
  };

  const logoutAllDevices = async () => {
    if (!window.confirm("Sign out all devices for your account?")) return;
    try {
      await api.post("accounts/logout/all/");
      await logout();
    } catch {
      setSecurityError("Unable to revoke all sessions.");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-64 text-ink-muted">
        <RefreshCw className="animate-spin mr-2" size={20} />
        Loading settings...
      </div>
    );
  }

  return (
    <div className="space-y-4 text-ink">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-ink">Restaurant Settings</h2>
          <p className="text-sm text-ink-muted mt-1">
            Select a section to view and change its settings.
          </p>
        </div>

        <button
          onClick={fetchSettings}
          className="chulo-glass flex items-center gap-2 rounded-lg px-4 py-2 text-sm"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {message && (
        <div className="bg-ok/15 text-ok rounded-lg p-4 text-sm">
          {message}
        </div>
      )}

      {error && (
        <div className="bg-danger/15 text-danger rounded-lg p-4 text-sm">
          {error}
        </div>
      )}

      {/* Restaurant Information */}
      <AccordionSection
        id="restaurant"
        title="Restaurant Information"
        subtitle="Name, contact details, address, logo"
        icon={<Store size={20} />}
        open={openSection === "restaurant"}
        onToggle={toggleSection}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-2">Restaurant Name</label>
            <input
              value={restaurant.name}
              onChange={(e) =>
                setRestaurant({ ...restaurant, name: e.target.value })
              }
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Phone</label>
            <input
              value={restaurant.phone}
              onChange={(e) =>
                setRestaurant({ ...restaurant, phone: e.target.value })
              }
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Email</label>
            <input
              type="email"
              value={restaurant.email}
              onChange={(e) =>
                setRestaurant({ ...restaurant, email: e.target.value })
              }
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Website</label>
            <input
              type="url"
              value={restaurant.website}
              onChange={(e) =>
                setRestaurant({ ...restaurant, website: e.target.value })
              }
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm mb-2">Address</label>
            <textarea
              rows={2}
              value={restaurant.address}
              onChange={(e) =>
                setRestaurant({ ...restaurant, address: e.target.value })
              }
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm mb-2">Restaurant logo</label>
            {restaurant.logo && (
              <img
                src={
                  restaurant.logo.startsWith("http")
                    ? restaurant.logo
                    : `http://127.0.0.1:8000${restaurant.logo}`
                }
                alt="Current restaurant logo"
                className="mb-2 h-16 w-16 rounded-lg object-cover"
              />
            )}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm mb-2">Description</label>
            <textarea
              rows={3}
              value={restaurant.description}
              onChange={(e) =>
                setRestaurant({ ...restaurant, description: e.target.value })
              }
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={restaurant.is_active}
            onChange={(e) =>
              setRestaurant({ ...restaurant, is_active: e.target.checked })
            }
          />
          Restaurant is active
        </label>

        <button
          onClick={updateRestaurant}
          disabled={savingRestaurant}
          className="flex items-center gap-2 bg-brand text-white rounded-lg px-5 py-2 hover:bg-brand-hover disabled:opacity-50"
        >
          <Save size={16} />
          {savingRestaurant ? "Saving..." : "Save Restaurant Information"}
        </button>
      </AccordionSection>

      {/* Business Configuration */}
      <AccordionSection
        id="business"
        title="Business Configuration"
        subtitle="Currency, tax, service charge, ordering options"
        icon={<SlidersHorizontal size={20} />}
        open={openSection === "business"}
        onToggle={toggleSection}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-2">Currency</label>
            <input
              value={settings.currency}
              onChange={(e) =>
                setSettings({ ...settings, currency: e.target.value })
              }
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Tax Rate (%)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={settings.tax_rate}
              onChange={(e) =>
                setSettings({ ...settings, tax_rate: e.target.value })
              }
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Service Charge (%)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={settings.service_charge_rate}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  service_charge_rate: e.target.value,
                })
              }
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Minimum Order Amount</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={settings.minimum_order_amount}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  minimum_order_amount: e.target.value,
                })
              }
              className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.qr_ordering_enabled}
            onChange={(e) =>
              setSettings({
                ...settings,
                qr_ordering_enabled: e.target.checked,
              })
            }
          />
          Enable QR ordering
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.online_ordering_enabled}
            onChange={(e) =>
              setSettings({
                ...settings,
                online_ordering_enabled: e.target.checked,
              })
            }
          />
          Enable online ordering
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.customer_ordering_available}
            onChange={(e) =>
              setSettings({
                ...settings,
                customer_ordering_available: e.target.checked,
              })
            }
          />
          Customer ordering is currently available
        </label>

        <button
          onClick={updateBusinessSettings}
          disabled={savingSettings}
          className="flex items-center gap-2 bg-brand text-white rounded-lg px-5 py-2 hover:bg-brand-hover disabled:opacity-50"
        >
          <Save size={16} />
          {savingSettings ? "Saving..." : "Save Business Settings"}
        </button>
      </AccordionSection>

      {/* Notification Preferences */}
      <AccordionSection
        id="notifications"
        title="Notification Preferences"
        subtitle="Order sound, waiter calls, kitchen, reservations"
        icon={<Bell size={20} />}
        open={openSection === "notifications"}
        onToggle={toggleSection}
      >
        {(
          [
            ["new_order_sound", "New order sound"],
            ["waiter_call_alerts", "Waiter call alerts"],
            ["kitchen_notifications", "Kitchen notifications"],
            ["reservation_notifications", "Reservation notifications"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings[key]}
              onChange={(e) =>
                setSettings({ ...settings, [key]: e.target.checked })
              }
            />
            {label}
          </label>
        ))}
        <button
          onClick={updateBusinessSettings}
          disabled={savingSettings}
          className="flex items-center gap-2 bg-brand text-white rounded-lg px-5 py-2 hover:bg-brand-hover disabled:opacity-50"
        >
          <Save size={16} />
          {savingSettings ? "Saving…" : "Save Notification Preferences"}
        </button>
      </AccordionSection>

      {/* Privacy & Security */}
      <AccordionSection
        id="security"
        title="Privacy & Security"
        subtitle="Change password, active sessions, security activity"
        icon={<ShieldCheck size={20} />}
        open={openSection === "security"}
        onToggle={toggleSection}
      >
        <p className="text-sm text-ink-muted">
          Passwords are write-only. Staff must provide their current password;
          password strength follows the server’s Django validators.
        </p>
        {securityMessage && (
          <p role="status" className="text-sm text-ok">
            {securityMessage}
          </p>
        )}
        {securityError && (
          <p role="alert" className="text-sm text-danger">
            {securityError}
          </p>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur placeholder:text-ink-muted"
          />
          <input
            type="password"
            autoComplete="new-password"
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur placeholder:text-ink-muted"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => void changePassword()}
            disabled={!currentPassword || !newPassword}
            className="rounded-lg bg-brand px-4 py-2 text-sm text-white hover:bg-brand-hover disabled:opacity-50"
          >
            Change my password
          </button>
          <button
            onClick={() => void logoutAllDevices()}
            className="rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-sm hover:bg-white/10"
          >
            Log out all my devices
          </button>
        </div>

        <h4 className="pt-2 font-semibold">Active staff login sessions</h4>
        <div className="overflow-auto rounded-lg border border-white/10">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className="p-2">Account</th>
                <th className="p-2">Role</th>
                <th className="p-2">Signed in</th>
              </tr>
            </thead>
            <tbody>
              {activeSessions.map((session, i) => (
                <tr
                  key={`${session.username}-${session.login_at}-${i}`}
                  className="border-b border-white/10"
                >
                  <td className="p-2">{session.username}</td>
                  <td className="p-2">{session.role}</td>
                  <td className="p-2">
                    {new Date(session.login_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {activeSessions.length === 0 && (
            <p className="p-3 text-sm text-ink-muted">No active sessions.</p>
          )}
        </div>

        <h4 className="pt-2 font-semibold">Recent security activity</h4>
        <div className="max-h-60 overflow-auto rounded-lg border border-white/10">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className="p-2">Account</th>
                <th className="p-2">Activity</th>
                <th className="p-2">Time</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((activity, i) => (
                <tr
                  key={`${activity.username}-${activity.created_at}-${i}`}
                  className="border-b border-white/10"
                >
                  <td className="p-2">{activity.username || "Unknown"}</td>
                  <td className="p-2">
                    {activity.action.replaceAll("_", " ")}
                  </td>
                  <td className="p-2">
                    {new Date(activity.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {activities.length === 0 && (
            <p className="p-3 text-sm text-ink-muted">No activity recorded.</p>
          )}
        </div>
      </AccordionSection>

      {/* Operating Hours */}
      <AccordionSection
        id="hours"
        title="Operating Hours"
        subtitle="Opening and closing time for each day"
        icon={<Clock size={20} />}
        open={openSection === "hours"}
        onToggle={toggleSection}
      >
        {hours.length === 0 && (
          <p className="text-sm text-ink-muted">
            No operating hours have been configured yet.
          </p>
        )}

        {hours.map((hour) => (
          <div
            key={hour.id}
            className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end border-b border-white/10 pb-4"
          >
            <div>
              <p className="font-medium text-sm mb-2">{hour.day_name}</p>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={hour.is_closed}
                  onChange={(e) =>
                    updateHourField(hour.id, "is_closed", e.target.checked)
                  }
                />
                Closed
              </label>
            </div>

            <div>
              <label className="block text-xs text-ink-muted mb-1">
                Opening Time
              </label>
              <input
                type="time"
                disabled={hour.is_closed}
                value={hour.opening_time?.slice(0, 5) || ""}
                onChange={(e) =>
                  updateHourField(hour.id, "opening_time", e.target.value || null)
                }
                className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs text-ink-muted mb-1">
                Closing Time
              </label>
              <input
                type="time"
                disabled={hour.is_closed}
                value={hour.closing_time?.slice(0, 5) || ""}
                onChange={(e) =>
                  updateHourField(hour.id, "closing_time", e.target.value || null)
                }
                className="w-full rounded-lg border border-white/15 bg-white/10 px-3 py-2 backdrop-blur disabled:opacity-50"
              />
            </div>

            <button
              onClick={() => updateHour(hour)}
              disabled={savingHour === hour.id}
              className="flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-50"
            >
              <Save size={15} />
              {savingHour === hour.id ? "Saving..." : "Save Hours"}
            </button>
          </div>
        ))}
      </AccordionSection>
    </div>
  );
}
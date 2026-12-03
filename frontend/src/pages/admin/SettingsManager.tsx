
import { useEffect, useState } from "react";
import { Save, RefreshCw } from "lucide-react";
import api from "../../services/api";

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
}

interface BusinessSettings {
  currency: string;
  tax_rate: number | string;
  service_charge_rate: number | string;
  qr_ordering_enabled: boolean;
  minimum_order_amount: number | string;
}

interface OperatingHour {
  id: number;
  day: number;
  day_name: string;
  opening_time: string | null;
  closing_time: string | null;
  is_closed: boolean;
}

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
  minimum_order_amount: 0,
};

export default function SettingsManager() {
  const [restaurant, setRestaurant] =
    useState<Restaurant>(initialRestaurant);

  const [settings, setSettings] =
    useState<BusinessSettings>(initialSettings);

  const [hours, setHours] = useState<OperatingHour[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingRestaurant, setSavingRestaurant] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingHour, setSavingHour] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError("");

      const [restaurantRes, settingsRes, hoursRes] =
        await Promise.all([
          api.get(`restaurant/${RESTAURANT_ID}/`),
          api.get(`restaurant/settings/${SETTINGS_ID}/`),
          api.get("restaurant/hours/"),
        ]);

      setRestaurant({
        ...initialRestaurant,
        ...restaurantRes.data,
      });

      setSettings({
        ...initialSettings,
        ...settingsRes.data,
      });

      setHours(
        Array.isArray(hoursRes.data)
          ? hoursRes.data
          : hoursRes.data.results || []
      );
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

      await api.patch(
        `restaurant/${RESTAURANT_ID}/`,
        restaurant
      );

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

      await api.patch(
        `restaurant/settings/${SETTINGS_ID}/`,
        settings
      );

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

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-64 text-gray-500">
        <RefreshCw className="animate-spin mr-2" size={20} />
        Loading settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Restaurant Settings
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Manage your restaurant information and business configuration.
          </p>
        </div>

        <button
          onClick={fetchSettings}
          className="flex items-center gap-2 border rounded-lg px-4 py-2 text-sm hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {message && (
        <div className="bg-green-50 text-green-700 rounded-lg p-4 text-sm">
          {message}
        </div>
      )}

      {error && (
        <div className="bg-red-50 text-red-600 rounded-lg p-4 text-sm">
          {error}
        </div>
      )}

      {/* Restaurant Information */}
      <section className="bg-white border rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold">
          Restaurant Information
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-2">Restaurant Name</label>
            <input
              value={restaurant.name}
              onChange={(e) =>
                setRestaurant({ ...restaurant, name: e.target.value })
              }
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Phone</label>
            <input
              value={restaurant.phone}
              onChange={(e) =>
                setRestaurant({ ...restaurant, phone: e.target.value })
              }
              className="w-full border rounded-lg px-3 py-2"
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
              className="w-full border rounded-lg px-3 py-2"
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
              className="w-full border rounded-lg px-3 py-2"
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
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm mb-2">Description</label>
            <textarea
              rows={3}
              value={restaurant.description}
              onChange={(e) =>
                setRestaurant({
                  ...restaurant,
                  description: e.target.value,
                })
              }
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={restaurant.is_active}
            onChange={(e) =>
              setRestaurant({
                ...restaurant,
                is_active: e.target.checked,
              })
            }
          />
          Restaurant is active
        </label>

        <button
          onClick={updateRestaurant}
          disabled={savingRestaurant}
          className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-5 py-2 hover:bg-blue-700 disabled:opacity-50"
        >
          <Save size={16} />
          {savingRestaurant ? "Saving..." : "Save Restaurant Information"}
        </button>
      </section>

      {/* Business Settings */}
      <section className="bg-white border rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold">
          Business Configuration
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-2">Currency</label>
            <input
              value={settings.currency}
              onChange={(e) =>
                setSettings({ ...settings, currency: e.target.value })
              }
              className="w-full border rounded-lg px-3 py-2"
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
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">
              Service Charge (%)
            </label>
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
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">
              Minimum Order Amount
            </label>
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
              className="w-full border rounded-lg px-3 py-2"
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

        <button
          onClick={updateBusinessSettings}
          disabled={savingSettings}
          className="flex items-center gap-2 bg-blue-600 text-white rounded-lg px-5 py-2 hover:bg-blue-700 disabled:opacity-50"
        >
          <Save size={16} />
          {savingSettings ? "Saving..." : "Save Business Settings"}
        </button>
      </section>

      {/* Operating Hours */}
      <section className="bg-white border rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-semibold">Operating Hours</h3>

        {hours.length === 0 && (
          <p className="text-sm text-gray-500">
            No operating hours have been configured yet.
          </p>
        )}

        {hours.map((hour) => (
          <div
            key={hour.id}
            className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end border-b pb-4"
          >
            <div>
              <p className="font-medium text-sm mb-2">
                {hour.day_name}
              </p>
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
              <label className="block text-xs text-gray-500 mb-1">
                Opening Time
              </label>
              <input
                type="time"
                disabled={hour.is_closed}
                value={hour.opening_time?.slice(0, 5) || ""}
                onChange={(e) =>
                  updateHourField(
                    hour.id,
                    "opening_time",
                    e.target.value || null
                  )
                }
                className="w-full border rounded-lg px-3 py-2 disabled:bg-gray-100"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Closing Time
              </label>
              <input
                type="time"
                disabled={hour.is_closed}
                value={hour.closing_time?.slice(0, 5) || ""}
                onChange={(e) =>
                  updateHourField(
                    hour.id,
                    "closing_time",
                    e.target.value || null
                  )
                }
                className="w-full border rounded-lg px-3 py-2 disabled:bg-gray-100"
              />
            </div>

            <button
              onClick={() => updateHour(hour)}
              disabled={savingHour === hour.id}
              className="flex items-center justify-center gap-2 border rounded-lg px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              <Save size={15} />
              {savingHour === hour.id ? "Saving..." : "Save Hours"}
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}


import { useEffect, useMemo, useState } from "react";
import {
  TrendingUp,
  ShoppingBag,
  DollarSign,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";

interface SalesRecord {
  date: string;
  revenue: number | string;
  total_orders: number;
}

const currency = (value: number) =>
  new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: "NPR",
    maximumFractionDigits: 0,
  }).format(value);

export default function AnalyticsManager() {
  const [sales, setSales] = useState<SalesRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSales = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("dashboard/sales/");
      const data = Array.isArray(response.data)
        ? response.data
        : response.data.results || [];

      setSales(data);
    } catch (err) {
      console.error("Analytics error:", err);
      setError("Unable to load analytics. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  const totals = useMemo(() => {
    const revenue = sales.reduce(
      (sum, item) => sum + Number(item.revenue || 0),
      0
    );

    const orders = sales.reduce(
      (sum, item) => sum + Number(item.total_orders || 0),
      0
    );

    return {
      revenue,
      orders,
      average: orders ? revenue / orders : 0,
    };
  }, [sales]);

  const chartData = sales.slice(-7);
  const maxRevenue = Math.max(
    ...chartData.map((item) => Number(item.revenue || 0)),
    1
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64 text-gray-500">
        <RefreshCw className="animate-spin mr-2" size={20} />
        Loading analytics...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Analytics Overview
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Track your restaurant's sales and order performance.
          </p>
        </div>

        <button
          onClick={fetchSales}
          className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total Revenue</p>
            <DollarSign className="text-green-600" size={22} />
          </div>
          <h3 className="text-2xl font-bold mt-3">
            {currency(totals.revenue)}
          </h3>
        </div>

        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Completed Orders</p>
            <ShoppingBag className="text-blue-600" size={22} />
          </div>
          <h3 className="text-2xl font-bold mt-3">
            {totals.orders}
          </h3>
        </div>

        <div className="bg-white rounded-xl border p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Average Order Value</p>
            <TrendingUp className="text-purple-600" size={22} />
          </div>
          <h3 className="text-2xl font-bold mt-3">
            {currency(totals.average)}
          </h3>
        </div>
      </div>

      <div className="bg-white rounded-xl border p-5">
        <div className="flex items-center gap-2 mb-6">
          <BarChart3 size={20} />
          <div>
            <h3 className="font-semibold text-gray-900">
              Sales Performance
            </h3>
            <p className="text-xs text-gray-500">
              Revenue from the latest 7 recorded sales dates
            </p>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="py-16 text-center text-gray-500">
            No completed sales data available yet.
          </div>
        ) : (
          <div className="flex items-end gap-3 h-64 border-b border-gray-200 px-2">
            {chartData.map((item) => {
              const revenue = Number(item.revenue || 0);
              const height = Math.max(
                (revenue / maxRevenue) * 100,
                2
              );

              return (
                <div
                  key={item.date}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-2 min-w-0"
                >
                  <span className="text-xs text-gray-600 truncate max-w-full">
                    {currency(revenue)}
                  </span>

                  <div
                    className="w-full max-w-16 bg-blue-500 hover:bg-blue-600 rounded-t-md transition-all"
                    style={{ height: `${height}%` }}
                    title={`${item.date}: ${currency(revenue)}`}
                  />

                  <span className="text-xs text-gray-500 pb-2">
                    {new Date(`${item.date}T00:00:00`).toLocaleDateString(
                      "en-US",
                      { month: "short", day: "numeric" }
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border p-5">
        <h3 className="font-semibold text-gray-900 mb-4">
          Daily Sales Details
        </h3>

        {sales.length === 0 ? (
          <p className="text-sm text-gray-500">
            No sales records found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="py-3">Date</th>
                  <th className="py-3">Completed Orders</th>
                  <th className="py-3 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((item) => (
                  <tr key={item.date} className="border-b last:border-0">
                    <td className="py-3">{item.date}</td>
                    <td className="py-3">{item.total_orders}</td>
                    <td className="py-3 text-right font-medium">
                      {currency(Number(item.revenue || 0))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

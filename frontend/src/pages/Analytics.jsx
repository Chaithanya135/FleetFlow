import React, { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { analyticsService } from '../services/milestone3Service';

const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#6366f1', '#f43f5e', '#64748b'];

export const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    analyticsService
      .getSummary()
      .then(setData)
      .catch((err) => setError(err.response?.data?.detail || 'Failed to load analytics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-10 text-center text-slate-500 text-sm">Loading operational analytics...</div>;
  if (error) return <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm">{error}</div>;
  if (!data) return null;

  const { kpis, charts } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-blue-600" />
          Operational Analytics Dashboard
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Database-backed fleet performance, delivery metrics, maintenance costs, and fuel trends.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs text-slate-500">Fleet Utilization</span>
          <div className="text-2xl font-extrabold text-blue-600">{kpis.fleet_utilization_pct}%</div>
          <span className="text-[11px] text-slate-400">{kpis.active_vehicles + kpis.vehicles_on_trip} / {kpis.total_vehicles} vehicles</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs text-slate-500">Delivery Completion</span>
          <div className="text-2xl font-extrabold text-emerald-600">{kpis.delivery_completion_rate_pct}%</div>
          <span className="text-[11px] text-slate-400">{kpis.delivered_shipments} / {kpis.total_shipments} delivered</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs text-slate-500">Maintenance Overdue</span>
          <div className="text-2xl font-extrabold text-rose-600">{kpis.maintenance_overdue}</div>
          <span className="text-[11px] text-slate-400">{kpis.maintenance_due} total due/scheduled</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs text-slate-500">Total Fuel Cost</span>
          <div className="text-2xl font-extrabold text-amber-600">₹{kpis.total_fuel_cost_inr.toLocaleString()}</div>
          <span className="text-[11px] text-slate-400">{kpis.total_fuel_liters} litres logged</span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Vehicle Status Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.vehicle_status_distribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                  {charts.vehicle_status_distribution.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Shipment Delivery Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.shipment_status_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Fuel Expenditure Trend (INR)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.fuel_monthly_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="total_cost" stroke="#f59e0b" fill="#fef3c7" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Driver Performance Summary</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.driver_performance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="completion_rate" name="Completion %" fill="#2563eb" radius={[6, 6, 0, 0]} />
                <Bar dataKey="completed_trips" name="Completed Trips" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;

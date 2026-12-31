import React, { useEffect, useState } from 'react';
import { Fuel, Plus, X, IndianRupee } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { fuelService } from '../services/milestone3Service';
import { vehicleService } from '../services/vehicleService';
import { useAuth } from '../context/AuthContext';

export const FuelMonitoring = () => {
  const { role } = useAuth();
  const canAdd = ['Administrator', 'Fleet Manager'].includes(role);
  const [records, setRecords] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    vehicle_id: '',
    fuel_type: 'Diesel',
    quantity_liters: 80,
    fuel_cost: 7200,
    fuel_date: new Date().toISOString().slice(0, 10),
    odometer_reading: 50000,
    fuel_station: 'IndianOil Highway Hub',
  });

  const loadData = async () => {
    const params = vehicleFilter ? { vehicle_id: Number(vehicleFilter) } : {};
    const [recs, ana, vehs] = await Promise.all([
      fuelService.getAll(params),
      fuelService.getAnalytics(params),
      vehicleService.getVehicles(),
    ]);
    setRecords(recs);
    setAnalytics(ana);
    setVehicles(vehs);
    if (!form.vehicle_id && vehs.length > 0) {
      setForm((prev) => ({ ...prev, vehicle_id: String(vehs[0].id), fuel_type: vehs[0].fuel_type || 'Diesel' }));
    }
  };

  useEffect(() => {
    loadData();
  }, [vehicleFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    await fuelService.create({
      ...form,
      vehicle_id: Number(form.vehicle_id),
      quantity_liters: Number(form.quantity_liters),
      fuel_cost: Number(form.fuel_cost),
      odometer_reading: Number(form.odometer_reading),
    });
    setShowModal(false);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Fuel className="w-6 h-6 text-amber-600" />
            Fuel Monitoring &amp; Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track fuel expenditure, consumption efficiency, and cost per kilometre across your fleet.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Vehicles</option>
            {vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicle_id}</option>)}
          </select>

          {canAdd && (
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Fuel Record
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      {analytics && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <span className="text-xs text-slate-500">Total Fuel Consumed</span>
              <div className="text-2xl font-bold text-slate-900">{analytics.total_quantity_liters} L</div>
            </div>
            <div className="bg-white border border-amber-200 rounded-2xl p-4">
              <span className="text-xs text-amber-700">Total Expenditure</span>
              <div className="text-2xl font-bold text-amber-700 flex items-center">
                <IndianRupee className="w-5 h-5" />
                {analytics.total_expenditure_inr.toLocaleString()}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <span className="text-xs text-slate-500">Avg. Efficiency</span>
              <div className="text-2xl font-bold text-blue-600">
                {analytics.avg_consumption_km_per_liter ? `${analytics.avg_consumption_km_per_liter} km/L` : 'N/A'}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <span className="text-xs text-slate-500">Avg. Cost / km</span>
              <div className="text-2xl font-bold text-emerald-600">
                {analytics.avg_cost_per_km ? `₹${analytics.avg_cost_per_km}` : 'N/A'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900 mb-3">Vehicle-Wise Fuel Cost (INR)</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.vehicle_breakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="vehicle_code" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="total_cost" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900 mb-3">Monthly Fuel Expenditure Trend</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.monthly_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="total_cost" stroke="#d97706" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">{analytics.calculation_note}</p>
        </>
      )}

      {/* History Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Code / Date</th>
              <th className="py-3 px-4">Vehicle</th>
              <th className="py-3 px-4">Fuel Type</th>
              <th className="py-3 px-4">Quantity</th>
              <th className="py-3 px-4">Cost (INR)</th>
              <th className="py-3 px-4">Odometer</th>
              <th className="py-3 px-4">Station</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {records.map((r) => (
              <tr key={r.id} className="hover:bg-blue-50/30">
                <td className="py-3 px-4 text-xs">
                  <div className="font-mono font-bold text-blue-600">{r.record_code}</div>
                  <div className="text-slate-400">{r.fuel_date}</div>
                </td>
                <td className="py-3 px-4 text-xs font-semibold text-slate-900">{r.vehicle?.vehicle_id || `#${r.vehicle_id}`}</td>
                <td className="py-3 px-4 text-xs text-slate-700">{r.fuel_type}</td>
                <td className="py-3 px-4 text-xs font-semibold text-slate-800">{r.quantity_liters} L</td>
                <td className="py-3 px-4 text-xs font-bold text-amber-700">₹{r.fuel_cost.toLocaleString()}</td>
                <td className="py-3 px-4 text-xs text-slate-600">{r.odometer_reading.toLocaleString()} km</td>
                <td className="py-3 px-4 text-xs text-slate-500">{r.fuel_station}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Add Fuel Record</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle</label>
                  <select value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm">
                    {vehicles.map((v) => <option key={v.id} value={v.id}>{v.vehicle_id}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Fuel Type</label>
                  <select value={form.fuel_type} onChange={(e) => setForm({ ...form, fuel_type: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm">
                    {['Diesel', 'Petrol', 'CNG', 'Hybrid', 'Electric'].map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Quantity (L)</label>
                  <input type="number" step="0.1" min="1" required value={form.quantity_liters} onChange={(e) => setForm({ ...form, quantity_liters: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Cost (₹)</label>
                  <input type="number" step="0.1" min="1" required value={form.fuel_cost} onChange={(e) => setForm({ ...form, fuel_cost: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
                  <input type="date" required value={form.fuel_date} onChange={(e) => setForm({ ...form, fuel_date: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Odometer (km)</label>
                  <input type="number" min="0" value={form.odometer_reading} onChange={(e) => setForm({ ...form, odometer_reading: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Fuel Station</label>
                <input required value={form.fuel_station} onChange={(e) => setForm({ ...form, fuel_station: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">Save Record</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FuelMonitoring;

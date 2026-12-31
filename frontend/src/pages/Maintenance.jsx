import React, { useEffect, useState } from 'react';
import {
  Wrench,
  Plus,
  Play,
  CheckCircle2,
  XCircle,
  AlertCircle,
  X,
  Calendar,
} from 'lucide-react';
import { maintenanceService } from '../services/milestone3Service';
import { vehicleService } from '../services/vehicleService';
import { useAuth } from '../context/AuthContext';

const STATUS_BADGE = {
  Scheduled: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Due: 'bg-rose-50 text-rose-700 border-rose-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
};

const CATEGORIES = ['Oil Change', 'Tire Replacement', 'Engine Service', 'Brake Service', 'General Inspection'];

export const Maintenance = () => {
  const { role } = useAuth();
  const canManage = ['Administrator', 'Fleet Manager'].includes(role);
  const [records, setRecords] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('all'); // all | overdue | upcoming
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    vehicle_id: '',
    category: 'Oil Change',
    description: '',
    service_provider: 'FleetFlow Service Center',
    scheduled_date: new Date().toISOString().slice(0, 10),
    estimated_cost: 5000,
    odometer_reading: 50000,
    priority: 'Medium',
    status: 'Scheduled',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [recs, vehs] = await Promise.all([
        maintenanceService.getAll({
          status_filter: statusFilter !== 'All' ? statusFilter : undefined,
          category_filter: categoryFilter !== 'All' ? categoryFilter : undefined,
          filter_mode: mode !== 'all' ? mode : undefined,
        }),
        vehicleService.getVehicles(),
      ]);
      setRecords(recs);
      setVehicles(vehs);
      if (!form.vehicle_id && vehs.length > 0) {
        setForm((prev) => ({ ...prev, vehicle_id: String(vehs[0].id) }));
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load maintenance records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [mode, statusFilter, categoryFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await maintenanceService.create({
        ...form,
        vehicle_id: Number(form.vehicle_id),
        estimated_cost: Number(form.estimated_cost),
        odometer_reading: Number(form.odometer_reading),
      });
      setShowModal(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to schedule maintenance.');
    }
  };

  const handleAction = async (fn) => {
    setError('');
    try {
      await fn();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Action failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Wrench className="w-6 h-6 text-blue-600" />
            Vehicle Maintenance
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Schedule services, track overdue maintenance, and keep vehicle statuses synced automatically.
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-600/20"
          >
            <Plus className="w-4 h-4" />
            Schedule Maintenance
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex gap-2">
          {[
            { id: 'all', label: 'All Records' },
            { id: 'overdue', label: 'Overdue' },
            { id: 'upcoming', label: 'Upcoming (14d)' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                mode === m.id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 font-medium"
          >
            {['All', 'Scheduled', 'Due', 'In Progress', 'Completed', 'Cancelled'].map((s) => (
              <option key={s} value={s}>Status: {s}</option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 font-medium"
          >
            {['All', ...CATEGORIES].map((c) => (
              <option key={c} value={c}>Category: {c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-slate-500 text-sm">Loading maintenance records...</div>
        ) : records.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">No maintenance records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Code / Vehicle</th>
                  <th className="py-3 px-4">Category &amp; Provider</th>
                  <th className="py-3 px-4">Scheduled Date</th>
                  <th className="py-3 px-4">Cost (INR)</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-blue-50/30">
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs font-bold text-blue-600">{r.maintenance_code}</div>
                      <div className="font-semibold text-slate-900 text-xs">{r.vehicle?.vehicle_id || `#${r.vehicle_id}`}</div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-semibold text-slate-800">{r.category}</div>
                      <div className="text-slate-500">{r.service_provider}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {r.scheduled_date}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <strong>₹{(r.actual_cost ?? r.estimated_cost).toLocaleString()}</strong>
                      <div className="text-[10px] text-slate-400">{r.actual_cost != null ? 'Actual' : 'Estimated'}</div>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-700">{r.priority}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${STATUS_BADGE[r.status] || STATUS_BADGE.Scheduled}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {canManage && (
                        <div className="inline-flex items-center gap-1.5">
                          {['Scheduled', 'Due'].includes(r.status) && (
                            <button
                              onClick={() => handleAction(() => maintenanceService.start(r.id))}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white text-xs font-semibold border border-amber-200"
                            >
                              <Play className="w-3 h-3" /> Start
                            </button>
                          )}
                          {['Scheduled', 'Due', 'In Progress'].includes(r.status) && (
                            <button
                              onClick={() => handleAction(() => maintenanceService.complete(r.id, { actual_cost: r.estimated_cost }))}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white text-xs font-semibold border border-emerald-200"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Complete
                            </button>
                          )}
                          {!['Completed', 'Cancelled'].includes(r.status) && (
                            <button
                              onClick={() => handleAction(() => maintenanceService.cancel(r.id, 'Cancelled by operator.'))}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white"
                              title="Cancel"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Schedule Vehicle Maintenance</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle</label>
                  <select value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900">
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>{v.vehicle_id} ({v.current_status})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Service Provider</label>
                  <input required value={form.service_provider} onChange={(e) => setForm({ ...form, service_provider: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Scheduled Date</label>
                  <input type="date" required value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Est. Cost (₹)</label>
                  <input type="number" min="0" value={form.estimated_cost} onChange={(e) => setForm({ ...form, estimated_cost: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Odometer (km)</label>
                  <input type="number" min="0" value={form.odometer_reading} onChange={(e) => setForm({ ...form, odometer_reading: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Priority</label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900">
                    {['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Service details..." className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900" />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">Save Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Maintenance;

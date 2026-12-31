import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck,
  PlusCircle,
  Search,
  Filter,
  Edit2,
  Trash2,
  RotateCw,
  AlertCircle,
  CheckCircle2,
  X,
  MapPin,
} from 'lucide-react';
import { vehicleService } from '../services/vehicleService';
import { useAuth } from '../context/AuthContext';

export const Vehicles = () => {
  const { role } = useAuth();
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Notifications
  const [alertMsg, setAlertMsg] = useState(null);

  // Edit Modal State
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const canManage = ['Administrator', 'Fleet Manager'].includes(role);

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await vehicleService.getVehicles({
        search: search || undefined,
        status_filter: statusFilter || undefined,
        type_filter: typeFilter || undefined,
      });
      setVehicles(data || []);
    } catch (err) {
      console.error('Failed to load vehicles:', err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter]);

  useEffect(() => {
    fetchVehicles();
    vehicleService.getDrivers().then((res) => setDrivers(res || []));
  }, [fetchVehicles]);

  const handleDelete = async (vehicleId, vehicleCode) => {
    if (window.confirm(`Are you sure you want to decommission and permanently delete vehicle ${vehicleCode}?`)) {
      try {
        await vehicleService.deleteVehicle(vehicleId);
        setAlertMsg({ type: 'success', text: `Vehicle ${vehicleCode} removed from fleet successfully.` });
        fetchVehicles();
      } catch (err) {
        console.error('Delete failed:', err);
        const errDetail = err.response?.data?.detail || 'Delete operation failed.';
        setAlertMsg({ type: 'error', text: errDetail });
      }
    }
  };

  const openEditModal = (vehicle) => {
    setEditingVehicle({
      id: vehicle.id,
      vehicle_id: vehicle.vehicle_id,
      registration_number: vehicle.registration_number,
      vehicle_type: vehicle.vehicle_type,
      capacity: vehicle.capacity,
      fuel_type: vehicle.fuel_type,
      current_status: vehicle.current_status,
      location: vehicle.location,
      assigned_driver_id: vehicle.assigned_driver_id || '',
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const payload = {
        registration_number: editingVehicle.registration_number,
        vehicle_type: editingVehicle.vehicle_type,
        capacity: Number(editingVehicle.capacity),
        fuel_type: editingVehicle.fuel_type,
        current_status: editingVehicle.current_status,
        location: editingVehicle.location,
        assigned_driver_id: editingVehicle.assigned_driver_id ? Number(editingVehicle.assigned_driver_id) : null,
      };
      await vehicleService.updateVehicle(editingVehicle.vehicle_id, payload);
      setAlertMsg({ type: 'success', text: `Vehicle ${editingVehicle.vehicle_id} updated successfully.` });
      setIsEditModalOpen(false);
      fetchVehicles();
    } catch (err) {
      console.error('Update failed:', err);
      alert(err.response?.data?.detail || 'Update failed.');
    } finally {
      setSavingEdit(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Available':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'In Transit':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Under Maintenance':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const statuses = ['All', 'Active', 'Available', 'In Transit', 'Under Maintenance'];
  const types = ['All', 'Truck', 'Van', 'Bus', 'Car', 'Container Vehicle'];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Fleet Asset Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Audit specifications, driver assignments, and vehicle statuses in PostgreSQL
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchVehicles}
            title="Refresh"
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-xs"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {canManage && (
            <button
              onClick={() => navigate('/register-vehicle')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Register New Vehicle</span>
            </button>
          )}
        </div>
      </div>

      {/* Alert Notification */}
      {alertMsg && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between ${
            alertMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {alertMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{alertMsg.text}</span>
          </div>
          <button onClick={() => setAlertMsg(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search and Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by ID or Registration Number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none"
          >
            {statuses.map((s) => (
              <option key={s} value={s === 'All' ? '' : s}>
                {s === 'All' ? 'All Statuses' : s}
              </option>
            ))}
          </select>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none"
          >
            {types.map((t) => (
              <option key={t} value={t === 'All' ? '' : t}>
                {t === 'All' ? 'All Types' : t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Full Vehicle Data Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Vehicle ID</th>
                <th className="py-3.5 px-4">Registration Plate</th>
                <th className="py-3.5 px-4">Type & Capacity</th>
                <th className="py-3.5 px-4">Fuel Type</th>
                <th className="py-3.5 px-4">Assigned Driver</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    Loading registered vehicles...
                  </td>
                </tr>
              ) : vehicles.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    No vehicles match the selected criteria.
                  </td>
                </tr>
              ) : (
                vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">{v.vehicle_id}</td>
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-600">{v.registration_number}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800">{v.vehicle_type}</span>
                      <span className="text-[10px] text-slate-400 block">{v.capacity} kg</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium text-[11px]">
                        {v.fuel_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {v.driver ? (
                        <div>
                          <div className="font-semibold text-slate-800">{v.driver.full_name}</div>
                          <div className="text-[10px] text-slate-400">{v.driver.email}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{v.location}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block px-2.5 py-1 rounded-full border text-[11px] font-semibold ${getStatusBadge(v.current_status)}`}>
                        {v.current_status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {canManage && (
                          <button
                            onClick={() => openEditModal(v)}
                            title="Edit Vehicle"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canManage && (
                          <button
                            onClick={() => handleDelete(v.id, v.vehicle_id)}
                            title="Decommission Vehicle"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Vehicle Modal */}
      {isEditModalOpen && editingVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm">Edit Vehicle: {editingVehicle.vehicle_id}</h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Registration Plate</label>
                <input
                  type="text"
                  required
                  value={editingVehicle.registration_number}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, registration_number: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vehicle Type</label>
                  <select
                    value={editingVehicle.vehicle_type}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, vehicle_type: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Truck">Truck</option>
                    <option value="Van">Van</option>
                    <option value="Bus">Bus</option>
                    <option value="Car">Car</option>
                    <option value="Container Vehicle">Container Vehicle</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Capacity (kg)</label>
                  <input
                    type="number"
                    required
                    value={editingVehicle.capacity}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, capacity: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editingVehicle.current_status}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, current_status: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Available">Available</option>
                    <option value="In Transit">In Transit</option>
                    <option value="Under Maintenance">Under Maintenance</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Driver</label>
                  <select
                    value={editingVehicle.assigned_driver_id}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, assigned_driver_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="">-- Unassigned --</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Location</label>
                <input
                  type="text"
                  required
                  value={editingVehicle.location}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, location: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-all disabled:opacity-50"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Vehicles;

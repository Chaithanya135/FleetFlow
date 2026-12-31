import React from 'react';
import { Truck, Fuel, Gauge, Trash2, Edit2, UserCheck, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const VehicleListTable = ({
  vehicles = [],
  onDelete,
  onStatusChange,
  loading = false,
}) => {
  const { role, isDriver, user } = useAuth();
  const canDelete = ['Administrator', 'Fleet Manager'].includes(role);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Available':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'In Transit':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'Maintenance':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'Out of Service':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400 animate-pulse">
        Loading fleet records from database...
      </div>
    );
  }

  if (vehicles.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">
        <Truck className="w-12 h-12 text-slate-600 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-slate-300">No Vehicles Found</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          No fleet assets match your filter criteria or no vehicles are currently enrolled.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-950/70 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
            <tr>
              <th className="py-3.5 px-4">Vehicle / Plate</th>
              <th className="py-3.5 px-4">Make & Model</th>
              <th className="py-3.5 px-4">Type & Capacity</th>
              <th className="py-3.5 px-4">Fuel & Odometer</th>
              <th className="py-3.5 px-4">Location</th>
              <th className="py-3.5 px-4">Assigned Driver</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-slate-300">
            {vehicles.map((v) => {
              const canModify =
                role === 'Administrator' ||
                role === 'Fleet Manager' ||
                role === 'Dispatcher' ||
                (isDriver && v.assigned_driver_id === user?.id);

              return (
                <tr key={v.id} className="hover:bg-slate-800/40 transition-colors">
                  {/* Vehicle ID & Plate */}
                  <td className="py-3 px-4">
                    <div className="font-bold text-white text-sm">{v.vehicle_id}</div>
                    <div className="font-mono text-slate-400 text-[11px]">{v.registration_number}</div>
                  </td>

                  {/* Make & Model */}
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-200">
                      {v.make} {v.model}
                    </div>
                    <div className="text-slate-500 text-[11px]">Year {v.year}</div>
                  </td>

                  {/* Type & Capacity */}
                  <td className="py-3 px-4">
                    <div className="text-slate-200">{v.vehicle_type}</div>
                    <div className="text-slate-400 text-[11px]">
                      {(v.capacity_kg / 1000).toFixed(1)} Metric Tonnes
                    </div>
                  </td>

                  {/* Fuel & Odometer */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1.5 font-mono text-slate-200">
                      <Fuel className="w-3.5 h-3.5 text-blue-400" />
                      <span>{v.fuel_level_pct}% ({v.fuel_type})</span>
                    </div>
                    <div className="text-slate-500 text-[11px] font-mono">
                      {v.odometer_km?.toLocaleString()} km
                    </div>
                  </td>

                  {/* Location */}
                  <td className="py-3 px-4">
                    <span className="text-slate-300 font-medium">{v.current_city || 'Central Hub'}</span>
                  </td>

                  {/* Driver */}
                  <td className="py-3 px-4">
                    {v.driver ? (
                      <div>
                        <span className="font-semibold text-slate-200 block">{v.driver.full_name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {v.driver.license_number || v.driver.username}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-500 italic">Unassigned</span>
                    )}
                  </td>

                  {/* Status Badge */}
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full border text-[11px] font-semibold ${getStatusBadge(
                        v.current_status
                      )}`}
                    >
                      {v.current_status}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {canModify && (
                        <select
                          value={v.current_status}
                          onChange={(e) => onStatusChange(v.id, e.target.value)}
                          className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-300 focus:outline-none"
                        >
                          <option value="Available">Available</option>
                          <option value="In Transit">In Transit</option>
                          {role !== 'Driver' && <option value="Maintenance">Maintenance</option>}
                          {role !== 'Driver' && <option value="Out of Service">Out of Service</option>}
                        </select>
                      )}

                      {canDelete && (
                        <button
                          onClick={() => onDelete(v.id)}
                          title="Decommission Vehicle"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default VehicleListTable;

import React from 'react';
import { Truck, Fuel, Gauge, MapPin, User as UserIcon, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const FleetOverview = ({ vehicles = [], onStatusUpdate, loading = false }) => {
  const { user, isDriver, role } = useAuth();

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Available':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'In Transit':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30 animate-pulse';
      case 'Maintenance':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'Out of Service':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  const getFuelColor = (pct) => {
    if (pct <= 20) return 'text-rose-400 bg-rose-500';
    if (pct <= 50) return 'text-amber-400 bg-amber-500';
    return 'text-emerald-400 bg-emerald-500';
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-48 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {vehicles.map((v) => {
        const canUpdateThis =
          role === 'Administrator' ||
          role === 'Fleet Manager' ||
          role === 'Dispatcher' ||
          (isDriver && v.assigned_driver_id === user?.id);

        return (
          <div
            key={v.id}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm hover:border-slate-700 transition-all flex flex-col justify-between"
          >
            {/* Header: ID, Registration and Status */}
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-blue-950/40 border border-blue-800/40 text-blue-400">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base leading-tight">
                      {v.vehicle_id}
                    </h3>
                    <span className="text-xs font-mono text-slate-400">{v.registration_number}</span>
                  </div>
                </div>

                <span
                  className={`text-xs px-2.5 py-1 rounded-full border font-semibold ${getStatusBadge(
                    v.current_status
                  )}`}
                >
                  {v.current_status}
                </span>
              </div>

              {/* Model & Type */}
              <div className="mb-4">
                <p className="text-sm font-medium text-slate-200">
                  {v.make} {v.model} ({v.year})
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[11px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                    {v.vehicle_type}
                  </span>
                  <span className="text-[11px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                    {v.fuel_type}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Cap: {(v.capacity_kg / 1000).toFixed(1)}T
                  </span>
                </div>
              </div>

              {/* Telemetry info */}
              <div className="space-y-2 py-3 border-y border-slate-800/80 text-xs text-slate-300">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Fuel className="w-3.5 h-3.5" /> Fuel Level
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="w-20 bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${v.fuel_level_pct}%` }}
                        className={`h-full ${getFuelColor(v.fuel_level_pct).split(' ')[1]}`}
                      />
                    </div>
                    <span className="font-mono font-medium">{v.fuel_level_pct}%</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Gauge className="w-3.5 h-3.5" /> Odometer
                  </span>
                  <span className="font-mono font-medium text-slate-200">
                    {v.odometer_km?.toLocaleString()} km
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <MapPin className="w-3.5 h-3.5" /> Location
                  </span>
                  <span className="font-medium text-slate-200">{v.current_city || 'Regional Hub'}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <UserIcon className="w-3.5 h-3.5" /> Assigned Driver
                  </span>
                  <span className="font-medium text-slate-200">
                    {v.driver ? v.driver.full_name : 'Unassigned'}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Status Control */}
            {canUpdateThis && (
              <div className="mt-4 pt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400 font-medium">Quick Status:</span>
                <div className="flex gap-1.5">
                  {v.current_status !== 'Available' && (
                    <button
                      onClick={() => onStatusUpdate(v.id, 'Available')}
                      className="px-2 py-1 text-[11px] font-medium rounded-lg bg-emerald-950/60 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/60 transition-colors"
                    >
                      Available
                    </button>
                  )}
                  {v.current_status !== 'In Transit' && (
                    <button
                      onClick={() => onStatusUpdate(v.id, 'In Transit')}
                      className="px-2 py-1 text-[11px] font-medium rounded-lg bg-blue-950/60 hover:bg-blue-900 text-blue-300 border border-blue-800/60 transition-colors"
                    >
                      In Transit
                    </button>
                  )}
                  {v.current_status !== 'Maintenance' && role !== 'Driver' && (
                    <button
                      onClick={() => onStatusUpdate(v.id, 'Maintenance')}
                      className="px-2 py-1 text-[11px] font-medium rounded-lg bg-amber-950/60 hover:bg-amber-900 text-amber-300 border border-amber-800/60 transition-colors"
                    >
                      Service
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default FleetOverview;

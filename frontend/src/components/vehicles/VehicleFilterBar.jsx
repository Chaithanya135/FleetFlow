import React from 'react';
import { Search, Plus, Filter, RotateCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const VehicleFilterBar = ({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  typeFilter,
  setTypeFilter,
  fuelFilter,
  setFuelFilter,
  onOpenRegister,
  onRefresh,
}) => {
  const { role } = useAuth();
  const canRegister = ['Administrator', 'Fleet Manager', 'Dispatcher'].includes(role);

  const statuses = ['All', 'Available', 'In Transit', 'Maintenance', 'Out of Service'];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by ID, plate, model, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-9 pr-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <button
            onClick={onRefresh}
            title="Refresh Fleet Data"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {canRegister && (
            <button
              onClick={onOpenRegister}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-all shadow-md shadow-blue-600/30 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Register Vehicle</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs">
        {/* Status Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {statuses.map((s) => {
            const active = (statusFilter === '' && s === 'All') || statusFilter === s;
            return (
              <button
                key={s}
                onClick={() => setStatusFilter(s === 'All' ? '' : s)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>

        {/* Dropdowns */}
        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1 text-slate-300 text-xs focus:outline-none"
          >
            <option value="">All Vehicle Types</option>
            <option value="Heavy Truck">Heavy Truck</option>
            <option value="Medium Truck">Medium Truck</option>
            <option value="Light Commercial">Light Commercial</option>
            <option value="Cargo Van">Cargo Van</option>
            <option value="Trailer">Trailer</option>
            <option value="Electric Van">Electric Van</option>
          </select>

          <select
            value={fuelFilter}
            onChange={(e) => setFuelFilter(e.target.value)}
            className="bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1 text-slate-300 text-xs focus:outline-none"
          >
            <option value="">All Fuels</option>
            <option value="Diesel">Diesel</option>
            <option value="Petrol">Petrol</option>
            <option value="Electric">Electric</option>
            <option value="CNG">CNG</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default VehicleFilterBar;

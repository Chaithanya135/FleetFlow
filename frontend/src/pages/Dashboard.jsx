import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck,
  CheckCircle2,
  Navigation,
  AlertTriangle,
  Users,
  Percent,
  Search,
  PlusCircle,
  RotateCw,
  Activity,
  MapPin,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import { vehicleService } from '../services/vehicleService';
import { useAuth } from '../context/AuthContext';

export const Dashboard = () => {
  const { role, isDriver } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [statusBreakdown, setStatusBreakdown] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const canRegister = ['Administrator', 'Fleet Manager'].includes(role);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, statusData, activityData, vehiclesData] = await Promise.all([
        vehicleService.getDashboardStats(),
        vehicleService.getVehicleStatusBreakdown(),
        vehicleService.getRecentActivity(),
        vehicleService.getVehicles({
          search: search || undefined,
          status_filter: statusFilter || undefined,
        }),
      ]);
      setStats(statsData);
      setStatusBreakdown(statusData.breakdown || []);
      setRecentActivities(activityData || []);
      setVehicles(vehiclesData || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleQuickStatusChange = async (vehicleId, newStatus) => {
    try {
      await vehicleService.updateVehicle(vehicleId, { current_status: newStatus });
      fetchDashboardData();
    } catch (err) {
      console.error('Failed to update status:', err);
      alert('Failed to update status. Check permissions.');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Available':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'In Transit':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 animate-pulse';
      case 'Under Maintenance':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const statuses = ['All', 'Active', 'Available', 'In Transit', 'Under Maintenance'];

  return (
    <div className="space-y-6">
      {/* Header with Title and Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Fleet Monitoring Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time fleet utilization, asset readiness, and logistics status tracking
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            title="Refresh Dashboard"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-xs"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          {canRegister && (
            <button
              onClick={() => navigate('/register-vehicle')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white transition-all shadow-md shadow-blue-600/25"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Register New Vehicle</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 Metric KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* 1. Total Vehicles */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Vehicles</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{stats?.total_vehicles ?? '--'}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Enrolled Assets</p>
        </div>

        {/* 2. Active Vehicles */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Vehicles</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-emerald-600">{stats?.active_vehicles ?? '--'}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">On Active Trips</p>
        </div>

        {/* 3. Available Vehicles */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Available</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-blue-600">{stats?.available_vehicles ?? '--'}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Ready for Dispatch</p>
        </div>

        {/* 4. Vehicles Under Maintenance */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Maintenance</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-amber-600">{stats?.vehicles_under_maintenance ?? '--'}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">In Service Depot</p>
        </div>

        {/* 5. Total Drivers */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Drivers</span>
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-indigo-600">{stats?.total_drivers ?? '--'}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Licensed Operators</p>
        </div>

        {/* 6. Fleet Utilization Percentage */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Utilization</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-purple-600">
            {stats ? `${stats.fleet_utilization_pct}%` : '--'}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Active Duty Cycle</p>
        </div>
      </div>

      {/* Middle Row: Vehicle Status Overview & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Vehicle Status Overview & Progress Distribution */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Vehicle Status Overview</h2>
              <p className="text-xs text-slate-500">Fleet operational availability distribution</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
              Total Assets: {stats?.total_vehicles || 0}
            </span>
          </div>

          {/* Segmented Progress Bar */}
          <div className="h-3 w-full bg-slate-100 rounded-full flex overflow-hidden mb-5">
            {statusBreakdown.map((item) => {
              const colors = {
                Active: 'bg-emerald-500',
                Available: 'bg-blue-500',
                'In Transit': 'bg-indigo-500',
                'Under Maintenance': 'bg-amber-500',
              };
              return (
                <div
                  key={item.status}
                  style={{ width: `${item.percentage}%` }}
                  title={`${item.status}: ${item.count} (${item.percentage}%)`}
                  className={`${colors[item.status] || 'bg-slate-400'} transition-all`}
                />
              );
            })}
          </div>

          {/* Status Breakdown Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {statusBreakdown.map((item) => (
              <button
                key={item.status}
                onClick={() => setStatusFilter(item.status === statusFilter ? '' : item.status)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  statusFilter === item.status
                    ? 'border-blue-500 bg-blue-50/50'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100/60'
                }`}
              >
                <div className="text-xs font-semibold text-slate-600">{item.status}</div>
                <div className="text-xl font-bold text-slate-900 mt-1">{item.count}</div>
                <div className="text-[11px] text-slate-400">{item.percentage}% of fleet</div>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Fleet Activity Feed */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Recent Fleet Activity</h2>
              <Clock className="w-4 h-4 text-slate-400" />
            </div>

            <div className="space-y-3">
              {recentActivities.slice(0, 4).map((act) => (
                <div key={act.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start gap-2.5">
                  <div className="p-1.5 rounded-lg bg-blue-100 text-blue-600 shrink-0 mt-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-800 truncate">{act.title}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{act.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-tight mt-0.5">{act.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400 italic">Locations shown are sample hub staging points.</span>
          </div>
        </div>
      </div>

      {/* Fleet Monitoring Table Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        {/* Table Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Fleet Monitoring Table</h2>
            <p className="text-xs text-slate-500">Live operational status and driver assignment registry</p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, Plate, Location..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none"
            >
              {statuses.map((s) => (
                <option key={s} value={s === 'All' ? '' : s}>
                  {s === 'All' ? 'All Statuses' : s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* The Data Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Vehicle ID</th>
                <th className="py-3 px-4">Registration Number</th>
                <th className="py-3 px-4">Vehicle Type</th>
                <th className="py-3 px-4">Assigned Driver</th>
                <th className="py-3 px-4">Fuel Type</th>
                <th className="py-3 px-4">Current Status</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    Loading live fleet records from PostgreSQL...
                  </td>
                </tr>
              ) : vehicles.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-8 text-center text-slate-400">
                    No vehicles found matching your criteria.
                  </td>
                </tr>
              ) : (
                vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{v.vehicle_id}</td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-600">{v.registration_number}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-800">{v.vehicle_type}</span>
                      <span className="text-[10px] text-slate-400 block">{v.capacity} kg</span>
                    </td>
                    <td className="py-3 px-4">
                      {v.driver ? (
                        <div className="font-semibold text-slate-800">{v.driver.full_name}</div>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-medium">
                        {v.fuel_type}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2.5 py-1 rounded-full border text-[11px] font-semibold ${getStatusBadge(v.current_status)}`}>
                        {v.current_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{v.location}</span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <select
                        value={v.current_status}
                        onChange={(e) => handleQuickStatusChange(v.id, e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] text-slate-700 focus:outline-none"
                      >
                        <option value="Active">Active</option>
                        <option value="Available">Available</option>
                        <option value="In Transit">In Transit</option>
                        <option value="Under Maintenance">Under Maintenance</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

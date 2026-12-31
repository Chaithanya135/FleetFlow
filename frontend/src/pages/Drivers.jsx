import React, { useState, useEffect } from 'react';
import { Mail, Phone, ShieldAlert, Award, Truck, Plus, UserCog, X, AlertCircle } from 'lucide-react';
import { driverM3Service } from '../services/milestone3Service';
import { vehicleService } from '../services/vehicleService';
import { useAuth } from '../context/AuthContext';

const AVAIL_BADGE = {
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'On Trip': 'bg-blue-50 text-blue-700 border-blue-200',
  'On Leave': 'bg-amber-50 text-amber-700 border-amber-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const Drivers = () => {
  const { role } = useAuth();
  const canManage = ['Administrator', 'Fleet Manager'].includes(role);
  const canAssign = ['Administrator', 'Fleet Manager', 'Dispatcher'].includes(role);

  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Register Driver Modal
  const [showRegister, setShowRegister] = useState(false);
  const [regForm, setRegForm] = useState({
    full_name: '',
    email: '',
    license_number: '',
    license_expiry_date: '2027-12-31',
    phone: '+91-98450-',
    experience_years: 3,
    availability_status: 'Available',
  });

  // Assign Vehicle & Availability Modal
  const [assignDriver, setAssignDriver] = useState(null);
  const [assignForm, setAssignForm] = useState({ availability_status: 'Available', vehicle_id: '' });

  const loadData = async () => {
    try {
      setLoading(true);
      const [profs, vehs, perf] = await Promise.all([
        driverM3Service.getProfiles(),
        vehicleService.getVehicles(),
        driverM3Service.getPerformance().catch(() => []),
      ]);
      setDrivers(profs || []);
      setVehicles(vehs || []);
      setPerformance(perf || []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load driver data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRegisterDriver = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await driverM3Service.register({
        ...regForm,
        experience_years: Number(regForm.experience_years),
      });
      setShowRegister(false);
      setRegForm({
        full_name: '',
        email: '',
        license_number: '',
        license_expiry_date: '2027-12-31',
        phone: '+91-98450-',
        experience_years: 3,
        availability_status: 'Available',
      });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to register driver.');
    }
  };

  const openAssignModal = (driver) => {
    const currentVeh = vehicles.find((v) => v.assigned_driver_id === driver.user_id);
    setAssignDriver(driver);
    setAssignForm({
      availability_status: driver.availability_status === 'On Trip' ? 'Available' : driver.availability_status,
      vehicle_id: currentVeh ? currentVeh.vehicle_id : '',
    });
    setError('');
  };

  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    if (!assignDriver) return;
    setError('');
    try {
      await driverM3Service.updateProfile(assignDriver.user_id, {
        availability_status: assignForm.availability_status,
      });

      if (assignForm.vehicle_id) {
        await vehicleService.updateVehicle(assignForm.vehicle_id, {
          assigned_driver_id: assignDriver.user_id,
        });
      }
      setAssignDriver(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update driver assignment.');
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-slate-500 text-sm">Loading drivers...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Driver Management &amp; Assignment</h1>
          <p className="text-xs text-slate-500 mt-1">
            Driver profiles, license compliance, availability, vehicle assignment, and performance metrics
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => {
              setError('');
              setShowRegister(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-600/20"
          >
            <Plus className="w-4 h-4" />
            Register Driver
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {drivers.map((driver) => {
          const perf = performance.find((p) => p.driver_id === driver.user_id);

          return (
            <div key={driver.user_id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
                      {driver.full_name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm leading-tight">{driver.full_name}</h3>
                      <span className="text-[11px] font-mono text-blue-600">{driver.driver_code}</span>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${AVAIL_BADGE[driver.availability_status] || AVAIL_BADGE.Available}`}>
                    {driver.availability_status}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> {driver.email}</div>
                  <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {driver.phone}</div>
                  <div className="flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-blue-600" />
                    <span>Assigned Vehicles: <strong>{driver.assigned_vehicles?.length ? driver.assigned_vehicles.join(', ') : 'None'}</strong></span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">License #</span>
                    <span className="font-mono font-semibold text-slate-800">{driver.license_number}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">License Expiry</span>
                    <span className={driver.license_expired || driver.license_expiring_soon ? 'text-rose-600 font-bold flex items-center gap-1' : 'text-slate-700'}>
                      {(driver.license_expired || driver.license_expiring_soon) && <ShieldAlert className="w-3 h-3" />}
                      {driver.license_expiry_date}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Experience</span>
                    <span className="text-slate-800 font-semibold">{driver.experience_years} yrs</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Trips (Active / Done)</span>
                    <span className="text-slate-800 font-semibold">{driver.active_trips} / {driver.completed_trips}</span>
                  </div>
                  {perf && (
                    <div className="flex justify-between pt-1 border-t border-slate-200/70">
                      <span className="text-slate-500 flex items-center gap-1"><Award className="w-3 h-3 text-blue-600" /> Completion Rate</span>
                      <span className="text-blue-600 font-bold">{perf.delivery_completion_rate_pct}%</span>
                    </div>
                  )}
                </div>
              </div>

              {canAssign && (
                <button
                  onClick={() => openAssignModal(driver)}
                  className="w-full py-2 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 border border-blue-200 transition-colors"
                >
                  <UserCog className="w-3.5 h-3.5" />
                  Assign Vehicle / Availability
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Assign Vehicle & Availability Modal */}
      {assignDriver && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Assign &amp; Update — {assignDriver.full_name}</h2>
              <button onClick={() => setAssignDriver(null)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveAssignment} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Availability Status</label>
                <select
                  value={assignForm.availability_status}
                  onChange={(e) => setAssignForm({ ...assignForm, availability_status: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                >
                  {['Available', 'On Trip', 'On Leave', 'Inactive'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Assign Vehicle (Excludes Maintenance)</label>
                <select
                  value={assignForm.vehicle_id}
                  onChange={(e) => setAssignForm({ ...assignForm, vehicle_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                >
                  <option value="">-- Keep Unchanged --</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.vehicle_id} disabled={v.current_status === 'Under Maintenance'}>
                      {v.vehicle_id} ({v.vehicle_type}) - {v.current_status}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAssignDriver(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">Save Assignment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Register Driver Modal */}
      {showRegister && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Register New Driver</h2>
              <button onClick={() => setShowRegister(false)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleRegisterDriver} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                <input required value={regForm.full_name} onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })} placeholder="e.g., Karthik Rao (Driver)" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                <input type="email" required value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} placeholder="driver.karthik@fleetflow.io" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">License # *</label>
                  <input required value={regForm.license_number} onChange={(e) => setRegForm({ ...regForm, license_number: e.target.value })} placeholder="KA01-2022-001234" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">License Expiry *</label>
                  <input type="date" required value={regForm.license_expiry_date} onChange={(e) => setRegForm({ ...regForm, license_expiry_date: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone *</label>
                  <input required value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Experience (yrs)</label>
                  <input type="number" step="0.5" min="0" value={regForm.experience_years} onChange={(e) => setRegForm({ ...regForm, experience_years: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowRegister(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">Register</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Drivers;

import React, { useState, useEffect } from 'react';
import { X, Truck, ShieldCheck, AlertCircle, CheckCircle } from 'lucide-react';
import { vehicleService } from '../../services/vehicleService';

export const VehicleRegistrationModal = ({ isOpen, onClose, onVehicleAdded }) => {
  const [step, setStep] = useState(1);
  const [drivers, setDrivers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [formData, setFormData] = useState({
    vehicle_id: '',
    registration_number: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    vehicle_type: 'Heavy Truck',
    capacity_kg: 15000,
    fuel_type: 'Diesel',
    current_status: 'Available',
    odometer_km: 0,
    fuel_level_pct: 100,
    current_city: 'Bangalore Logistics Hub',
    assigned_driver_id: '',
    notes: '',
  });

  useEffect(() => {
    if (isOpen) {
      // Fetch available drivers for assignment
      vehicleService
        .getDrivers()
        .then((res) => setDrivers(res))
        .catch((err) => console.error('Failed to load drivers:', err));
      setStep(1);
      setErrorMessage('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === 'year' || name === 'capacity_kg' || name === 'odometer_km' || name === 'fuel_level_pct'
          ? Number(value)
          : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');

    try {
      const payload = {
        ...formData,
        assigned_driver_id: formData.assigned_driver_id ? Number(formData.assigned_driver_id) : null,
      };
      const created = await vehicleService.registerVehicle(payload);
      onVehicleAdded(created);
      onClose();
    } catch (err) {
      console.error('Registration failed:', err);
      const detail = err.response?.data?.detail || 'Failed to register vehicle. Please check inputs.';
      setErrorMessage(typeof detail === 'string' ? detail : JSON.stringify(detail));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-950/60 border border-blue-800/40 text-blue-400">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Vehicle Registration Workflow</h3>
              <p className="text-xs text-slate-400">Enroll an active logistics transport asset into the fleet</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Progress */}
        <div className="px-6 pt-4 pb-2 border-b border-slate-800 flex items-center justify-between text-xs font-semibold">
          <div
            onClick={() => setStep(1)}
            className={`cursor-pointer flex items-center gap-2 pb-2 border-b-2 transition-all ${
              step === 1 ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center text-[10px]">
              1
            </span>
            Identifiers & Model
          </div>
          <div
            onClick={() => setStep(2)}
            className={`cursor-pointer flex items-center gap-2 pb-2 border-b-2 transition-all ${
              step === 2 ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center text-[10px]">
              2
            </span>
            Specifications & Energy
          </div>
          <div
            onClick={() => setStep(3)}
            className={`cursor-pointer flex items-center gap-2 pb-2 border-b-2 transition-all ${
              step === 3 ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center text-[10px]">
              3
            </span>
            Driver & Operational Hub
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Vehicle ID / Fleet Code *
                  </label>
                  <input
                    type="text"
                    name="vehicle_id"
                    required
                    placeholder="e.g. FL-107"
                    value={formData.vehicle_id}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Registration Number (Plate) *
                  </label>
                  <input
                    type="text"
                    name="registration_number"
                    required
                    placeholder="e.g. KA-04-XY-8877"
                    value={formData.registration_number}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Make *</label>
                  <input
                    type="text"
                    name="make"
                    required
                    placeholder="e.g. Volvo / Tata"
                    value={formData.make}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Model *</label>
                  <input
                    type="text"
                    name="model"
                    required
                    placeholder="e.g. FH16 750"
                    value={formData.model}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Year of Manufacture *
                  </label>
                  <input
                    type="number"
                    name="year"
                    min="1995"
                    max="2030"
                    required
                    value={formData.year}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Vehicle Type *
                  </label>
                  <select
                    name="vehicle_type"
                    value={formData.vehicle_type}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Heavy Truck">Heavy Truck</option>
                    <option value="Medium Truck">Medium Truck</option>
                    <option value="Light Commercial">Light Commercial</option>
                    <option value="Cargo Van">Cargo Van</option>
                    <option value="Trailer">Trailer</option>
                    <option value="Electric Van">Electric Van</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Fuel / Energy Type *
                  </label>
                  <select
                    name="fuel_type"
                    value={formData.fuel_type}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Diesel">Diesel</option>
                    <option value="Petrol">Petrol</option>
                    <option value="Electric">Electric</option>
                    <option value="CNG">CNG</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Payload Capacity (kg) *
                  </label>
                  <input
                    type="number"
                    name="capacity_kg"
                    min="100"
                    step="100"
                    required
                    value={formData.capacity_kg}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Initial Odometer (km)
                  </label>
                  <input
                    type="number"
                    name="odometer_km"
                    min="0"
                    value={formData.odometer_km}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Fuel Level (%)
                  </label>
                  <input
                    type="number"
                    name="fuel_level_pct"
                    min="0"
                    max="100"
                    value={formData.fuel_level_pct}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Initial Operational Status *
                  </label>
                  <select
                    name="current_status"
                    value={formData.current_status}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Available">Available (Idle / Ready)</option>
                    <option value="In Transit">In Transit (Active Dispatch)</option>
                    <option value="Maintenance">Maintenance (Workshop)</option>
                    <option value="Out of Service">Out of Service</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Assign Driver (Optional)
                  </label>
                  <select
                    name="assigned_driver_id"
                    value={formData.assigned_driver_id}
                    onChange={handleChange}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">-- No Driver Assigned --</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.full_name} ({d.license_number || d.username})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Assigned Terminal / City Hub
                </label>
                <input
                  type="text"
                  name="current_city"
                  placeholder="e.g. Bangalore Express Hub"
                  value={formData.current_city}
                  onChange={handleChange}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Inspection / Compliance Notes
                </label>
                <textarea
                  rows="2"
                  name="notes"
                  placeholder="Notes regarding insurance, GPS transponder ID, or pre-delivery inspection..."
                  value={formData.notes}
                  onChange={handleChange}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                ></textarea>
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 border border-slate-700 transition-colors"
              >
                Back
              </button>
            ) : (
              <div></div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep(step + 1)}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md shadow-blue-600/30"
                >
                  Continue
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md shadow-emerald-600/30 disabled:opacity-50 flex items-center gap-2"
                >
                  {submitting ? 'Registering...' : 'Complete Registration'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VehicleRegistrationModal;

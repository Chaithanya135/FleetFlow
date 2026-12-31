import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Plus,
  Play,
  CheckCircle2,
  XCircle,
  Eye,
  Truck,
  UserCheck,
  ArrowRight,
  AlertCircle,
  X,
} from 'lucide-react';
import { tripService, shipmentService, routeService } from '../services/milestone2Service';
import { vehicleService } from '../services/vehicleService';
import { useAuth } from '../context/AuthContext';
import FleetMap from '../components/map/FleetMap';
import api from '../services/api';

const TRIP_STATUS_BADGE = {
  Scheduled: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Started: 'bg-sky-50 text-sky-700 border-sky-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const Trips = () => {
  const { isDriver } = useAuth();
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [cities, setCities] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState(null);

  const [form, setForm] = useState({
    origin: 'Bengaluru',
    destination: 'Mysuru',
    vehicle_id: '',
    driver_id: '',
    planned_departure: new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16),
    route_type: 'Fastest Route',
    shipment_ids: [],
    notes: '',
  });

  const loadTrips = async () => {
    try {
      setLoading(true);
      const data = await tripService.getAll({
        status_filter: statusFilter !== 'All' ? statusFilter : undefined,
      });
      setTrips(data);
    } catch (err) {
      console.error('Failed to load trips:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, [statusFilter]);

  useEffect(() => {
    routeService.getCities().then(setCities).catch(() => {});
    if (!isDriver) {
      vehicleService.getVehicles().then(setVehicles).catch(() => {});
      api.get('/users/drivers').then((r) => setDrivers(r.data)).catch(() => {});
      shipmentService.getAll({ status_filter: 'Created' }).then(setShipments).catch(() => {});
    }
  }, [isDriver]);

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await tripService.create({
        origin: form.origin,
        destination: form.destination,
        vehicle_id: form.vehicle_id ? Number(form.vehicle_id) : null,
        driver_id: form.driver_id ? Number(form.driver_id) : null,
        planned_departure: new Date(form.planned_departure).toISOString(),
        route_type: form.route_type,
        shipment_ids: form.shipment_ids.map(Number),
        notes: form.notes,
      });
      setShowModal(false);
      await loadTrips();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to schedule trip.');
    }
  };

  const handleStatusChange = async (tripId, newStatus) => {
    setError('');
    try {
      const updated = await tripService.updateStatus(tripId, { trip_status: newStatus });
      if (selectedTrip && selectedTrip.id === tripId) setSelectedTrip(updated);
      await loadTrips();
    } catch (err) {
      setError(err.response?.data?.detail || `Failed to update trip.`);
    }
  };

  const toggleShipmentSelection = (shpId) => {
    setForm((prev) => ({
      ...prev,
      shipment_ids: prev.shipment_ids.includes(shpId)
        ? prev.shipment_ids.filter((id) => id !== shpId)
        : [...prev.shipment_ids, shpId],
    }));
  };

  const parsedWaypoints = (trip) => {
    if (!trip?.route_waypoints_json) return [];
    try {
      return JSON.parse(trip.route_waypoints_json).map((p) => [p.lat, p.lng]);
    } catch {
      return [];
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <CalendarClock className="w-6 h-6 text-blue-600" />
            Trip Scheduling
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Schedule trips, prevent vehicle/driver conflicts, and update trip status.
          </p>
        </div>

        {!isDriver && (
          <button
            onClick={() => {
              setError('');
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-600/20"
          >
            <Plus className="w-4 h-4" />
            Schedule Trip
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {['All', 'Scheduled', 'Started', 'In Progress', 'Completed', 'Cancelled'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              statusFilter === st
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-10 text-center text-slate-500 text-sm">Loading trips...</div>
        ) : trips.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">No trips found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Trip #</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">Vehicle & Driver</th>
                  <th className="py-3 px-4">Distance</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {trips.map((t) => (
                  <tr key={t.id} className="hover:bg-blue-50/30 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-blue-600">
                      {t.trip_number}
                      <div className="text-[11px] font-sans font-normal text-slate-400">
                        {new Date(t.planned_departure).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 text-slate-800 font-semibold text-xs">
                        <span>{t.origin}</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <span>{t.destination}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">{t.shipments?.length || 0} shipments</div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="flex items-center gap-1 text-slate-800 font-medium">
                        <Truck className="w-3.5 h-3.5 text-blue-600" />
                        <span>{t.vehicle ? t.vehicle.vehicle_id : 'Unassigned'}</span>
                      </div>
                      <div className="flex items-center gap-1 text-slate-500 mt-0.5">
                        <UserCheck className="w-3 h-3 text-emerald-600" />
                        <span>{t.driver ? t.driver.full_name : 'No Driver'}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <strong>{t.distance_km} km</strong>
                      <div className="text-slate-400">{Math.round(t.estimated_duration_min)} min</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${TRIP_STATUS_BADGE[t.trip_status] || TRIP_STATUS_BADGE.Scheduled}`}>
                        {t.trip_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {t.trip_status === 'Scheduled' && (
                          <button
                            onClick={() => handleStatusChange(t.id, 'In Progress')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white text-xs font-semibold border border-emerald-200"
                          >
                            <Play className="w-3 h-3" /> Start
                          </button>
                        )}
                        {['Started', 'In Progress'].includes(t.trip_status) && (
                          <button
                            onClick={() => handleStatusChange(t.id, 'Completed')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white text-xs font-semibold border border-blue-200"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Complete
                          </button>
                        )}
                        {!isDriver && ['Scheduled', 'Started'].includes(t.trip_status) && (
                          <button
                            onClick={() => handleStatusChange(t.id, 'Cancelled')}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white"
                            title="Cancel Trip"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedTrip(t)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Trip Details Modal */}
      {selectedTrip && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedTrip.trip_number}: {selectedTrip.origin} → {selectedTrip.destination}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedTrip.route_type} • {selectedTrip.distance_km} km • Traffic: {selectedTrip.traffic_level} (Simulated)
                </p>
              </div>
              <button onClick={() => setSelectedTrip(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <FleetMap
                height="280px"
                markers={[
                  selectedTrip.origin_lat && {
                    id: 'orig',
                    lat: selectedTrip.origin_lat,
                    lng: selectedTrip.origin_lng,
                    type: 'pickup',
                    label: `Origin: ${selectedTrip.origin}`,
                    details: selectedTrip.trip_number,
                  },
                  selectedTrip.destination_lat && {
                    id: 'dest',
                    lat: selectedTrip.destination_lat,
                    lng: selectedTrip.destination_lng,
                    type: 'delivery',
                    label: `Destination: ${selectedTrip.destination}`,
                    details: selectedTrip.trip_status,
                  },
                ].filter(Boolean)}
                polylines={[
                  {
                    positions: parsedWaypoints(selectedTrip),
                    color: '#2563eb',
                    label: `${selectedTrip.route_type} (${selectedTrip.distance_km} km)`,
                  },
                ]}
              />

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div><span className="text-slate-500">Vehicle:</span> <strong className="text-slate-900">{selectedTrip.vehicle?.vehicle_id || 'Unassigned'}</strong></div>
                <div><span className="text-slate-500">Driver:</span> <strong className="text-slate-900">{selectedTrip.driver?.full_name || 'Unassigned'}</strong></div>
                <div><span className="text-slate-500">Departure:</span> <span className="text-slate-700">{new Date(selectedTrip.planned_departure).toLocaleString()}</span></div>
                <div><span className="text-slate-500">Est. Arrival:</span> <span className="text-slate-700">{selectedTrip.estimated_arrival ? new Date(selectedTrip.estimated_arrival).toLocaleString() : 'TBD'}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Trip Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Schedule New Trip</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTrip} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Origin City</label>
                  <select
                    value={form.origin}
                    onChange={(e) => setForm({ ...form, origin: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  >
                    {(cities.length ? cities.map((c) => c.name) : ['Bengaluru', 'Mysuru', 'Chennai', 'Hyderabad', 'Pune', 'Mumbai']).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Destination City</label>
                  <select
                    value={form.destination}
                    onChange={(e) => setForm({ ...form, destination: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  >
                    {(cities.length ? cities.map((c) => c.name) : ['Bengaluru', 'Mysuru', 'Chennai', 'Hyderabad', 'Pune', 'Mumbai']).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle (Excludes Maintenance)</label>
                  <select
                    value={form.vehicle_id}
                    onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  >
                    <option value="">-- Optional --</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id} disabled={v.current_status === 'Under Maintenance'}>
                        {v.vehicle_id} ({v.current_status})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Driver</label>
                  <select
                    value={form.driver_id}
                    onChange={(e) => setForm({ ...form, driver_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  >
                    <option value="">-- Optional --</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>{d.full_name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Planned Departure</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.planned_departure}
                    onChange={(e) => setForm({ ...form, planned_departure: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Route Preference</label>
                  <select
                    value={form.route_type}
                    onChange={(e) => setForm({ ...form, route_type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                  >
                    {['Fastest Route', 'Shortest Route', 'Fuel Efficient Route', 'Traffic Avoidance'].map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>

              {shipments.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Link Shipments</label>
                  <div className="max-h-28 overflow-y-auto space-y-1.5 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    {shipments.map((s) => (
                      <label key={s.id} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.shipment_ids.includes(s.id)}
                          onChange={() => toggleShipmentSelection(s.id)}
                        />
                        <span className="font-mono text-blue-600 font-semibold">{s.tracking_number}</span>
                        <span>{s.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">
                  Schedule Trip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Trips;

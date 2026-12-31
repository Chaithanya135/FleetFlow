import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Route as RouteIcon,
  Fuel,
  Clock,
  AlertTriangle,
  CheckCircle2,
  CalendarPlus,
} from 'lucide-react';
import { routeService, tripService } from '../services/milestone2Service';
import { vehicleService } from '../services/vehicleService';
import { useAuth } from '../context/AuthContext';
import FleetMap from '../components/map/FleetMap';

const ROUTE_COLORS = {
  'Fastest Route': '#2563eb',
  'Shortest Route': '#059669',
  'Fuel Efficient Route': '#d97706',
  'Traffic Avoidance': '#7c3aed',
};

const TRAFFIC_BADGE = {
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Moderate: 'bg-amber-50 text-amber-700 border-amber-200',
  High: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const RoutePlanner = () => {
  const navigate = useNavigate();
  const { isDriver } = useAuth();
  const [cities, setCities] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [origin, setOrigin] = useState('Bengaluru');
  const [destination, setDestination] = useState('Chennai');
  const [vehicleId, setVehicleId] = useState('');
  const [preference, setPreference] = useState('Fastest Route');
  const [simTraffic, setSimTraffic] = useState('');
  const [result, setResult] = useState(null);
  const [selectedRouteType, setSelectedRouteType] = useState(null);
  const [loading, setLoading] = useState(false);
  const [creatingTrip, setCreatingTrip] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    routeService.getCities().then(setCities).catch(() => {});
    vehicleService.getVehicles().then(setVehicles).catch(() => {});
  }, []);

  const handleCalculate = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const data = await routeService.compare({
        origin,
        destination,
        vehicle_id: vehicleId ? Number(vehicleId) : null,
        preference,
        simulated_traffic: simTraffic || null,
      });
      setResult(data);
      setSelectedRouteType(data.routes[0]?.route_type || null);
    } catch (err) {
      console.error('Route comparison error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleCalculate();
  }, []);

  const activeRoute = useMemo(() => {
    if (!result?.routes) return null;
    return result.routes.find((r) => r.route_type === selectedRouteType) || result.routes[0];
  }, [result, selectedRouteType]);

  const mapMarkers = useMemo(() => {
    if (!activeRoute) return [];
    return [
      {
        id: 'origin',
        lat: activeRoute.origin_coords.lat,
        lng: activeRoute.origin_coords.lng,
        type: 'pickup',
        label: `Origin: ${activeRoute.origin}`,
        details: 'Departure Hub',
      },
      {
        id: 'dest',
        lat: activeRoute.destination_coords.lat,
        lng: activeRoute.destination_coords.lng,
        type: 'delivery',
        label: `Destination: ${activeRoute.destination}`,
        details: `ETA: ${new Date(activeRoute.eta_iso).toLocaleTimeString()}`,
      },
    ];
  }, [activeRoute]);

  const mapPolylines = useMemo(() => {
    if (!result?.routes) return [];
    return result.routes.map((r) => {
      const isSelected = r.route_type === activeRoute?.route_type;
      return {
        positions: r.waypoints.map((w) => [w.lat, w.lng]),
        color: ROUTE_COLORS[r.route_type] || '#2563eb',
        weight: isSelected ? 5 : 3,
        opacity: isSelected ? 0.95 : 0.4,
        dashArray: isSelected ? null : '6, 6',
        label: `${r.route_type}: ${r.distance_km} km • ${Math.round(r.estimated_duration_min)} min`,
      };
    });
  }, [result, activeRoute]);

  const handleScheduleTripFromRoute = async () => {
    if (!activeRoute) return;
    setCreatingTrip(true);
    setMessage('');
    try {
      const trip = await tripService.create({
        origin: activeRoute.origin,
        destination: activeRoute.destination,
        vehicle_id: vehicleId ? Number(vehicleId) : null,
        planned_departure: new Date(Date.now() + 1800 * 1000).toISOString(),
        distance_km: activeRoute.distance_km,
        estimated_duration_min: activeRoute.estimated_duration_min,
        route_type: activeRoute.route_type,
        traffic_level: activeRoute.traffic_condition,
        route_waypoints_json: JSON.stringify(activeRoute.waypoints),
        notes: `Created from Route Planner (${activeRoute.route_type})`,
      });
      setMessage(`Trip ${trip.trip_number} scheduled!`);
      setTimeout(() => navigate('/trips'), 1000);
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Could not create trip.');
    } finally {
      setCreatingTrip(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          <RouteIcon className="w-6 h-6 text-blue-600" />
          Route Planner
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Compare routes by distance, fuel cost, and simulated traffic conditions.
        </p>
      </div>

      {/* Light Form */}
      <form
        onSubmit={handleCalculate}
        className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end shadow-xs"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Origin</label>
          <select value={origin} onChange={(e) => setOrigin(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900">
            {(cities.length ? cities.map((c) => c.name) : ['Bengaluru', 'Mysuru', 'Chennai', 'Hyderabad', 'Pune', 'Mumbai']).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Destination</label>
          <select value={destination} onChange={(e) => setDestination(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900">
            {(cities.length ? cities.map((c) => c.name) : ['Bengaluru', 'Mysuru', 'Chennai', 'Hyderabad', 'Pune', 'Mumbai']).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle</label>
          <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900">
            <option value="">Default Truck</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>{v.vehicle_id} ({v.fuel_type})</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Preference</label>
          <select value={preference} onChange={(e) => setPreference(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900">
            {['Fastest Route', 'Shortest Route', 'Fuel Efficient Route', 'Traffic Avoidance'].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Traffic (Sim)</label>
          <select value={simTraffic} onChange={(e) => setSimTraffic(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900">
            <option value="">Auto</option>
            <option value="Low">Low</option>
            <option value="Moderate">Moderate</option>
            <option value="High">High</option>
          </select>
        </div>

        <button type="submit" disabled={loading} className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs">
          {loading ? 'Calculating...' : 'Compare Routes'}
        </button>
      </form>

      <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
        <span><strong>Simulated Traffic:</strong> Traffic levels (Low / Moderate / High) are simulated for local demonstration.</span>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{message}</span>
        </div>
      )}

      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {result.routes.map((r) => {
              const isSelected = r.route_type === activeRoute?.route_type;
              return (
                <div
                  key={r.route_type}
                  onClick={() => setSelectedRouteType(r.route_type)}
                  className={`cursor-pointer p-4 rounded-2xl border transition-all ${
                    isSelected
                      ? 'bg-blue-50/50 border-blue-500 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: ROUTE_COLORS[r.route_type] || '#2563eb' }} />
                      <h3 className="font-bold text-slate-900 text-sm">{r.route_type}</h3>
                      {r.recommended && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                          Recommended
                        </span>
                      )}
                    </div>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${TRAFFIC_BADGE[r.traffic_condition]}`}>
                      {r.traffic_condition}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Distance</span>
                      <strong className="text-slate-900">{r.distance_km} km</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Time</span>
                      <strong className="text-slate-900">{Math.round(r.estimated_duration_min)} min</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Fuel Est.</span>
                      <strong className="text-slate-900">{r.estimated_fuel_liters} L (₹{Math.round(r.estimated_fuel_cost_inr)})</strong>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3 text-blue-600" /> ETA: {new Date(r.eta_iso).toLocaleTimeString()}</span>
                    <span className="flex items-center gap-1"><Fuel className="w-3 h-3 text-amber-600" /> Score: {r.optimization_score}/100</span>
                  </div>
                </div>
              );
            })}

            {!isDriver && activeRoute && (
              <button
                onClick={handleScheduleTripFromRoute}
                disabled={creatingTrip}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20"
              >
                <CalendarPlus className="w-4 h-4" />
                {creatingTrip ? 'Scheduling...' : `Create Trip with ${activeRoute.route_type}`}
              </button>
            )}
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Route Map ({origin} → {destination})
            </h2>
            <FleetMap markers={mapMarkers} polylines={mapPolylines} height="430px" />
          </div>
        </div>
      )}
    </div>
  );
};

export default RoutePlanner;

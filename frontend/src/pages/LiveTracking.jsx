import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  Radio,
  Play,
  Pause,
  StepForward,
  Wifi,
  WifiOff,
  Truck,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { trackingService } from '../services/milestone2Service';
import FleetMap from '../components/map/FleetMap';

export const LiveTracking = () => {
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [wsStatus, setWsStatus] = useState('connecting');
  const [autoSimulate, setAutoSimulate] = useState(false);
  const [trafficOverride, setTrafficOverride] = useState('Moderate');
  const [etaDetails, setEtaDetails] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    let pollTimer = null;
    let isMounted = true;

    const fetchPolling = async () => {
      try {
        const data = await trackingService.getVehicles();
        if (isMounted) {
          setVehicles(data);
          setLastUpdated(new Date().toLocaleTimeString());
          if (!selectedVehicleId && data.length > 0) {
            const preferred = data.find((v) => v.trip_id) || data[0];
            setSelectedVehicleId(preferred.vehicle_id);
          }
        }
      } catch (err) {
        console.error('Tracking polling error:', err);
      }
    };

    const connectWs = () => {
      try {
        const ws = new WebSocket(trackingService.getWebSocketUrl());
        wsRef.current = ws;

        ws.onopen = () => {
          if (isMounted) setWsStatus('connected');
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.vehicles && isMounted) {
              setVehicles(msg.vehicles);
              setLastUpdated(new Date().toLocaleTimeString());
              setSelectedVehicleId((prev) => {
                if (prev) return prev;
                const active = msg.vehicles.find((v) => v.trip_id) || msg.vehicles[0];
                return active ? active.vehicle_id : null;
              });
            }
          } catch (e) {
            console.error('WS parse error:', e);
          }
        };

        ws.onerror = () => {
          if (isMounted) {
            setWsStatus('fallback');
            if (!pollTimer) {
              fetchPolling();
              pollTimer = setInterval(fetchPolling, 5000);
            }
          }
        };

        ws.onclose = () => {
          if (isMounted) {
            setWsStatus('fallback');
            if (!pollTimer) {
              fetchPolling();
              pollTimer = setInterval(fetchPolling, 5000);
            }
          }
        };
      } catch {
        setWsStatus('fallback');
        fetchPolling();
        pollTimer = setInterval(fetchPolling, 5000);
      }
    };

    fetchPolling();
    connectWs();

    return () => {
      isMounted = false;
      if (pollTimer) clearInterval(pollTimer);
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.vehicle_id === selectedVehicleId) || vehicles[0] || null,
    [vehicles, selectedVehicleId]
  );

  useEffect(() => {
    if (!selectedVehicle) return;
    trackingService
      .calculateEta({
        total_distance_km: selectedVehicle.trip_id ? 320 : 120,
        progress_pct: selectedVehicle.route_progress_pct || 0,
        average_speed_kmh: 58,
        traffic_level: trafficOverride || selectedVehicle.traffic_level || 'Moderate',
      })
      .then(setEtaDetails)
      .catch(() => {});
  }, [selectedVehicle, trafficOverride]);

  const handleSimulateStep = async () => {
    try {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            action: 'step',
            vehicle_id: selectedVehicle?.vehicle_id || null,
            step_progress_pct: 10,
            traffic_level: trafficOverride,
          })
        );
      } else {
        const updated = await trackingService.simulateStep({
          vehicle_id: selectedVehicle?.vehicle_id || null,
          step_progress_pct: 10,
          traffic_level: trafficOverride,
        });
        setVehicles(updated);
        setLastUpdated(new Date().toLocaleTimeString());
      }
    } catch (err) {
      console.error('Simulate step failed:', err);
    }
  };

  useEffect(() => {
    if (!autoSimulate) return;
    const timer = setInterval(() => {
      handleSimulateStep();
    }, 3000);
    return () => clearInterval(timer);
  }, [autoSimulate, selectedVehicleId, trafficOverride]);

  const mapMarkers = useMemo(() => {
    return vehicles.map((v) => ({
      id: v.vehicle_id,
      lat: v.latitude,
      lng: v.longitude,
      type: 'vehicle',
      label: `${v.vehicle_code} (${v.current_status})`,
      details: `Speed: ${v.speed_kmh} km/h • Progress: ${v.route_progress_pct}%`,
    }));
  }, [vehicles]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Radio className="w-6 h-6 text-blue-600" />
            Live GPS Tracking &amp; ETA
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time WebSocket tracking with simulated GPS movement and ETA calculation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Simulated GPS
          </span>

          <span
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 ${
              wsStatus === 'connected'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-amber-50 border-amber-200 text-amber-700'
            }`}
          >
            {wsStatus === 'connected' ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {wsStatus === 'connected' ? 'WebSocket Connected' : 'Polling Fallback'}
          </span>
        </div>
      </div>

      {/* Light Simulation Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleSimulateStep}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <StepForward className="w-4 h-4" />
            Step Forward (+10%)
          </button>

          <button
            onClick={() => setAutoSimulate((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border ${
              autoSimulate
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {autoSimulate ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {autoSimulate ? 'Pause Auto-Sim' : 'Auto-Simulate (3s)'}
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Traffic:</span>
            <select
              value={trafficOverride}
              onChange={(e) => setTrafficOverride(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 text-xs font-medium"
            >
              <option value="Low">Low</option>
              <option value="Moderate">Moderate</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Updated: <strong className="text-slate-800">{lastUpdated || 'Waiting...'}</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
          {vehicles.map((v) => {
            const isSelected = selectedVehicle?.vehicle_id === v.vehicle_id;
            return (
              <div
                key={v.vehicle_id}
                onClick={() => setSelectedVehicleId(v.vehicle_id)}
                className={`cursor-pointer p-3.5 rounded-2xl border transition-all ${
                  isSelected
                    ? 'bg-blue-50/50 border-blue-500 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                    <Truck className="w-4 h-4 text-blue-600" />
                    <span>{v.vehicle_code}</span>
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {v.current_status}
                  </span>
                </div>

                {v.trip_number && (
                  <div className="text-xs text-blue-600 mt-1 font-medium">
                    {v.trip_number}: {v.origin} → {v.destination}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 mt-2.5 text-[11px] text-slate-500">
                  <div>Speed: <strong className="text-slate-800">{v.speed_kmh} km/h</strong></div>
                  <div>Progress: <strong className="text-emerald-600">{v.route_progress_pct}%</strong></div>
                  <div>ETA: <strong className="text-slate-800">{v.eta_minutes ? `${v.eta_minutes}m` : 'Idle'}</strong></div>
                </div>

                <div className="mt-2 w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(v.route_progress_pct || 0, 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            <FleetMap markers={mapMarkers} height="350px" />
          </div>

          {selectedVehicle && etaDetails && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                ETA Summary — {selectedVehicle.vehicle_code}
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Distance Left</span>
                  <strong className="text-base text-slate-900">{etaDetails.distance_remaining_km} km</strong>
                </div>
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                  <span className="text-blue-700 block">Time Left</span>
                  <strong className="text-base text-blue-700">{etaDetails.remaining_minutes} min</strong>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block">Initial ETA</span>
                  <strong className="text-sm text-slate-800">{new Date(etaDetails.initial_eta_iso).toLocaleTimeString()}</strong>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-emerald-700 block">Updated ETA</span>
                  <strong className="text-sm text-emerald-700">{new Date(etaDetails.updated_eta_iso).toLocaleTimeString()}</strong>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                {etaDetails.formula_explanation}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveTracking;

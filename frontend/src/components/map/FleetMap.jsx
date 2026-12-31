import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle, MapPin } from 'lucide-react';

const MARKER_COLORS = {
  pickup: { bg: '#10b981', border: '#065f46', text: 'P' },
  delivery: { bg: '#f43f5e', border: '#9f1239', text: 'D' },
  vehicle: { bg: '#3b82f6', border: '#1e3a8a', text: 'V' },
  hub: { bg: '#6366f1', border: '#312e81', text: 'H' },
};

const createCustomIcon = (type = 'vehicle') => {
  const cfg = MARKER_COLORS[type] || MARKER_COLORS.vehicle;
  return L.divIcon({
    className: 'fleetflow-custom-marker',
    html: `<div style="
      width: 28px; height: 28px; border-radius: 50%;
      background: ${cfg.bg}; border: 3px solid ${cfg.border};
      color: #fff; font-weight: 700; font-size: 12px;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 10px rgba(0,0,0,0.45);
    ">${cfg.text}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
};

export const FleetMap = ({
  markers = [],
  polylines = [],
  height = '400px',
  center = [12.9716, 77.5946],
  zoom = 6,
  showLegend = true,
}) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center,
      zoom,
      zoomControl: true,
    });

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18,
    });

    tileLayer.on('tileerror', () => {
      setTileError(true);
    });

    tileLayer.addTo(map);
    const layerGroup = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = [];

    polylines.forEach((line) => {
      if (line.positions && line.positions.length > 1) {
        const poly = L.polyline(line.positions, {
          color: line.color || '#3b82f6',
          weight: line.weight || 4,
          opacity: line.opacity || 0.85,
          dashArray: line.dashArray || null,
        });
        if (line.label) {
          poly.bindPopup(`<div style="color:#0f172a;font-size:12px;"><strong>${line.label}</strong></div>`);
        }
        poly.addTo(group);
        line.positions.forEach((pt) => bounds.push(pt));
      }
    });

    markers.forEach((m) => {
      if (m.lat != null && m.lng != null) {
        const marker = L.marker([m.lat, m.lng], {
          icon: createCustomIcon(m.type || 'vehicle'),
        });
        const popupHtml = `
          <div style="color:#0f172a; min-width:160px; font-family:Inter, sans-serif;">
            <div style="font-weight:700; font-size:13px; margin-bottom:4px;">${m.label || 'Asset'}</div>
            <div style="font-size:11px; color:#475569; line-height:1.4;">${m.details || ''}</div>
            <div style="font-size:10px; color:#64748b; margin-top:4px;">Coords: ${Number(m.lat).toFixed(4)}, ${Number(m.lng).toFixed(4)}</div>
          </div>
        `;
        marker.bindPopup(popupHtml);
        marker.addTo(group);
        bounds.push([m.lat, m.lng]);
      }
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 10);
    }
  }, [markers, polylines]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
      {tileError && (
        <div className="bg-amber-50 border-b border-amber-200 px-3 py-2 text-xs text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            Map tiles unavailable (offline). Marker coordinates and route lines are still active.
          </span>
        </div>
      )}

      <div ref={mapContainerRef} style={{ height, width: '100%', zIndex: 1 }} />

      {showLegend && (
        <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
              Pickup (P)
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
              Delivery (D)
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
              Vehicle (V)
            </span>
          </div>
          <span className="text-[11px] text-slate-500 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-blue-600" />
            OpenStreetMap
          </span>
        </div>
      )}
    </div>
  );
};

export default FleetMap;

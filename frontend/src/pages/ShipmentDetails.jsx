import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Package,
  Truck,
  UserCheck,
  Clock,
  AlertTriangle,
  MapPin,
} from 'lucide-react';
import { shipmentService } from '../services/milestone2Service';
import { vehicleService } from '../services/vehicleService';
import { useAuth } from '../context/AuthContext';
import FleetMap from '../components/map/FleetMap';
import api from '../services/api';

const ALLOWED_NEXT = {
  Created: ['Assigned', 'Cancelled'],
  Assigned: ['In Transit', 'Delayed', 'Cancelled'],
  'In Transit': ['Delayed', 'Delivered'],
  Delayed: ['In Transit', 'Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

export const ShipmentDetails = () => {
  const { id } = useParams();
  const { isDriver } = useAuth();
  const [shipment, setShipment] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusNotes, setStatusNotes] = useState('');
  const [assignForm, setAssignForm] = useState({ assigned_vehicle_id: '', assigned_driver_id: '' });

  const loadData = async () => {
    try {
      setLoading(true);
      const shp = await shipmentService.getById(id);
      setShipment(shp);
      setAssignForm({
        assigned_vehicle_id: shp.assigned_vehicle_id || '',
        assigned_driver_id: shp.assigned_driver_id || '',
      });
      if (!isDriver) {
        const [vList, dRes] = await Promise.all([
          vehicleService.getVehicles(),
          api.get('/users/drivers'),
        ]);
        setVehicles(vList);
        setDrivers(dRes.data);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load shipment details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await shipmentService.assign(id, {
        assigned_vehicle_id: assignForm.assigned_vehicle_id ? Number(assignForm.assigned_vehicle_id) : null,
        assigned_driver_id: assignForm.assigned_driver_id ? Number(assignForm.assigned_driver_id) : null,
        notes: 'Assigned via Shipment Details.',
      });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Assignment failed.');
    }
  };

  const handleStatusChange = async (newStatus) => {
    setError('');
    try {
      if (newStatus === 'Cancelled') {
        await shipmentService.cancel(id, statusNotes || 'Cancelled by operator.');
      } else {
        await shipmentService.updateStatus(id, {
          status: newStatus,
          notes: statusNotes || `Status updated to ${newStatus}.`,
        });
      }
      setStatusNotes('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Status update failed.');
    }
  };

  const mapMarkers = useMemo(() => {
    if (!shipment) return [];
    const list = [];
    if (shipment.pickup_lat && shipment.pickup_lng) {
      list.push({
        id: 'pickup',
        lat: shipment.pickup_lat,
        lng: shipment.pickup_lng,
        type: 'pickup',
        label: `Pickup: ${shipment.pickup_location}`,
        details: shipment.tracking_number,
      });
    }
    if (shipment.delivery_lat && shipment.delivery_lng) {
      list.push({
        id: 'delivery',
        lat: shipment.delivery_lat,
        lng: shipment.delivery_lng,
        type: 'delivery',
        label: `Delivery: ${shipment.delivery_location}`,
        details: shipment.customer_name,
      });
    }
    return list;
  }, [shipment]);

  const mapPolylines = useMemo(() => {
    if (!shipment || !shipment.pickup_lat || !shipment.delivery_lat) return [];
    return [
      {
        positions: [
          [shipment.pickup_lat, shipment.pickup_lng],
          [shipment.delivery_lat, shipment.delivery_lng],
        ],
        color: '#2563eb',
        dashArray: '6, 6',
        label: `${shipment.pickup_location} → ${shipment.delivery_location}`,
      },
    ];
  }, [shipment]);

  if (loading) return <div className="p-10 text-center text-slate-500">Loading shipment...</div>;
  if (!shipment) return <div className="p-8 bg-white rounded-2xl border border-slate-200 text-rose-600">{error || 'Not found'}</div>;

  const nextStatuses = (ALLOWED_NEXT[shipment.status] || []).filter((st) =>
    isDriver ? ['In Transit', 'Delayed', 'Delivered'].includes(st) : true
  );

  return (
    <div className="space-y-6">
      <div>
        <Link to="/shipments" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-blue-600 mb-2">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Shipments
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
          <Package className="w-6 h-6 text-blue-600" />
          <span>{shipment.tracking_number}</span>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            {shipment.status}
          </span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">{shipment.title} • {shipment.customer_name} ({shipment.customer_contact})</p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Summary</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Pickup</span><strong className="text-emerald-700">{shipment.pickup_location}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Delivery</span><strong className="text-rose-700">{shipment.delivery_location}</strong></div>
            <div className="flex justify-between"><span className="text-slate-500">Cargo</span><span className="text-slate-800">{shipment.package_type} ({shipment.weight_kg} kg)</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Priority</span><span className="font-semibold text-slate-800">{shipment.priority}</span></div>
          </div>

          <hr className="border-slate-100" />

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Update Status</h3>
            {nextStatuses.length > 0 ? (
              <>
                <input
                  type="text"
                  value={statusNotes}
                  onChange={(e) => setStatusNotes(e.target.value)}
                  placeholder="Checkpoint note (optional)..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
                <div className="flex flex-wrap gap-2">
                  {nextStatuses.map((st) => (
                    <button
                      key={st}
                      onClick={() => handleStatusChange(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        st === 'Cancelled'
                          ? 'bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200'
                          : st === 'Delayed'
                          ? 'bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white border border-amber-200'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      Mark {st}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-400">Completed ({shipment.status}).</p>
            )}
          </div>

          {!isDriver && !['Delivered', 'Cancelled'].includes(shipment.status) && (
            <>
              <hr className="border-slate-100" />
              <form onSubmit={handleAssign} className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Assign Asset</h3>
                <select
                  value={assignForm.assigned_vehicle_id}
                  onChange={(e) => setAssignForm({ ...assignForm, assigned_vehicle_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                >
                  <option value="">-- Select Vehicle --</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id} disabled={v.current_status === 'Under Maintenance'}>
                      {v.vehicle_id} ({v.current_status})
                    </option>
                  ))}
                </select>
                <select
                  value={assignForm.assigned_driver_id}
                  onChange={(e) => setAssignForm({ ...assignForm, assigned_driver_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                >
                  <option value="">-- Select Driver --</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>{d.full_name}</option>
                  ))}
                </select>
                <button type="submit" className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold">
                  Save Assignment
                </button>
              </form>
            </>
          )}
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blue-600" /> Route Map
            </h2>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              {shipment.vehicle && <span className="flex items-center gap-1"><Truck className="w-3.5 h-3.5 text-blue-600" /> {shipment.vehicle.vehicle_id}</span>}
              {shipment.driver && <span className="flex items-center gap-1"><UserCheck className="w-3.5 h-3.5 text-emerald-600" /> {shipment.driver.full_name}</span>}
            </div>
          </div>
          <FleetMap markers={mapMarkers} polylines={mapPolylines} height="340px" />
        </div>
      </div>

      {/* Light Timeline */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-600" />
          Tracking Timeline
        </h2>
        <div className="space-y-4 border-l-2 border-blue-100 ml-2 pl-5">
          {(shipment.events || []).map((ev) => (
            <div key={ev.id} className="relative">
              <span className="absolute -left-[27px] top-1 w-3 h-3 rounded-full bg-blue-600 border-2 border-white" />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-sm">
                <div className="font-semibold text-slate-900">
                  {ev.previous_status ? `${ev.previous_status} → ${ev.new_status}` : ev.new_status}
                </div>
                <span className="text-xs text-slate-400">{new Date(ev.timestamp).toLocaleString()}</span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">{ev.notes}</p>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {ev.location && `📍 ${ev.location} `}
                {ev.updated_by_name && `• 👤 ${ev.updated_by_name}`}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ShipmentDetails;

import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, RefreshCw, AlertTriangle, Check, Cpu, Clock } from 'lucide-react';
import { alertService } from '../services/milestone3Service';
import { useAuth } from '../context/AuthContext';

const SEVERITY_BADGE = {
  Critical: 'bg-rose-50 text-rose-700 border-rose-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const Alerts = () => {
  const { isDriver } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [severityFilter, setSeverityFilter] = useState('All');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const data = await alertService.getAll({
        unread_only: unreadOnly,
        severity: severityFilter !== 'All' ? severityFilter : undefined,
      });
      setAlerts(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [severityFilter, unreadOnly]);

  const handleScan = async () => {
    setScanning(true);
    try {
      const res = await alertService.scan();
      setScanResult({
        ...res,
        ranAt: new Date().toLocaleTimeString(),
      });
      await loadAlerts();
    } finally {
      setScanning(false);
    }
  };

  const unreadCount = alerts.filter((a) => !a.is_read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-blue-600" />
            Maintenance &amp; Compliance Alerts
            {unreadCount > 0 && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                {unreadCount} unread
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Internal notifications for overdue maintenance, upcoming services, and driver license expiry.
          </p>
        </div>

        <button
          onClick={async () => {
            await alertService.markAllRead();
            await loadAlerts();
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold self-start"
        >
          <CheckCheck className="w-3.5 h-3.5" />
          Mark All Read
        </button>
      </div>

      {/* Background Job & Celery Task Status Card */}
      {!isDriver && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">Background Job: Maintenance &amp; License Alert Scanner</h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Active (Local Mode)
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Celery Task: <code className="font-mono text-indigo-600">fleetflow.scan_maintenance_alerts</code> • Beat Schedule: Hourly (3600s) • Runs locally without requiring Redis.
                </p>
              </div>
            </div>

            <button
              onClick={handleScan}
              disabled={scanning}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
              {scanning ? 'Running Job...' : 'Run Background Job Now'}
            </button>
          </div>

          {scanResult && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">
                Job completed: Scanned <strong>{scanResult.scanned_maintenance}</strong> maintenance record(s) &amp; <strong>{scanResult.scanned_drivers}</strong> driver(s) → Created <strong>{scanResult.alerts_created}</strong> new alert(s).
              </span>
              <span className="text-[11px] text-emerald-700 flex items-center gap-1">
                <Clock className="w-3 h-3" /> {scanResult.ranAt}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          {['All', 'Critical', 'High', 'Medium', 'Low'].map((s) => (
            <option key={s} value={s}>Severity: {s}</option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} />
          Unread only
        </label>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">Loading alerts...</div>
        ) : alerts.length === 0 ? (
          <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">No alerts match your filter.</div>
        ) : (
          alerts.map((a) => (
            <div
              key={a.id}
              className={`p-4 rounded-2xl border flex items-start justify-between gap-4 transition-all ${
                a.is_read ? 'bg-slate-50 border-slate-200 opacity-75' : 'bg-white border-blue-200 shadow-xs'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-xl ${a.severity === 'Critical' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{a.alert_type}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${SEVERITY_BADGE[a.severity] || SEVERITY_BADGE.Medium}`}>
                      {a.severity}
                    </span>
                    {a.vehicle && <span className="text-[11px] font-mono text-blue-600">{a.vehicle.vehicle_id}</span>}
                  </div>
                  <p className="text-xs text-slate-700 mt-1">{a.message}</p>
                  <div className="text-[10px] text-slate-400 mt-1">{new Date(a.created_at).toLocaleString()}</div>
                </div>
              </div>

              {!a.is_read && (
                <button
                  onClick={async () => {
                    await alertService.markRead(a.id);
                    await loadAlerts();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white text-xs font-semibold shrink-0"
                >
                  <Check className="w-3 h-3" /> Read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Alerts;

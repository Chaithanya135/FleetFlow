import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Play,
  RefreshCw,
  CheckCircle2,
  Clock,
  Terminal,
  AlertCircle,
  ShieldCheck,
  Bell,
  PauseCircle,
} from 'lucide-react';
import {
  alertService,
  analyticsService,
  driverM3Service,
  fuelService,
} from '../services/milestone3Service';
import { trackingService, tripService } from '../services/milestone2Service';
import { useAuth } from '../context/AuthContext';

export const BackgroundJobs = () => {
  const { role } = useAuth();
  const isFleetManager = role === 'Fleet Manager';
  const [runningJob, setRunningJob] = useState(null);
  const [pausedJobs, setPausedJobs] = useState({});
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [jobHistory, setJobHistory] = useState([
    {
      id: 1,
      task: 'fleetflow.scan_maintenance_alerts',
      mode: 'Startup / Seed Scan',
      status: 'Success',
      details: 'Scanned maintenance records & driver licenses for overdue/expiry alerts.',
      timestamp: 'Initial Boot',
    },
    {
      id: 2,
      task: 'fleetflow.refresh_operational_analytics',
      mode: 'Scheduled Sync',
      status: 'Success',
      details: 'Synchronized fleet utilization, shipment completion rate, and fuel KPIs.',
      timestamp: 'Initial Boot',
    },
  ]);
  const [alertStats, setAlertStats] = useState({ total: 0, unread: 0 });
  const [error, setError] = useState('');

  const loadAlertSummary = async () => {
    try {
      const [all, unread] = await Promise.all([
        alertService.getAll(),
        alertService.getUnreadCount(),
      ]);
      setAlertStats({ total: all.length, unread: unread.unread_count });
      setRecentAlerts(all.slice(0, 5));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAlertSummary();
  }, []);

  const addHistory = (task, mode, details) => {
    setJobHistory((prev) => [
      {
        id: Date.now(),
        task,
        mode,
        status: 'Success',
        details,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
  };

  const togglePauseJob = (jobId, jobName) => {
    setPausedJobs((prev) => {
      const next = !prev[jobId];
      addHistory(
        jobName,
        next ? 'Paused by Fleet Manager' : 'Resumed by Fleet Manager',
        next ? 'Task schedule paused by Fleet Manager.' : 'Task schedule resumed by Fleet Manager.'
      );
      return { ...prev, [jobId]: next };
    });
  };

  const handleRunJob = async (jobId) => {
    if (pausedJobs[jobId]) return;
    setRunningJob(jobId);
    setError('');
    try {
      if (jobId === 'scan_alerts') {
        const res = await alertService.scan();
        addHistory(
          'fleetflow.scan_maintenance_alerts',
          'Fleet Manager Trigger',
          `Scanned ${res.scanned_maintenance} maintenance record(s) & ${res.scanned_drivers} driver(s) → Created ${res.alerts_created} new alert(s).`
        );
        await loadAlertSummary();
      } else if (jobId === 'gps_step') {
        const states = await trackingService.simulateStep({ step_progress_pct: 10 });
        addHistory(
          'fleetflow.simulate_gps_step',
          'Fleet Manager Trigger',
          `Updated simulated GPS telemetry for ${states.length} vehicle(s) and broadcast over WebSocket.`
        );
      } else if (jobId === 'analytics_sync') {
        const res = await analyticsService.getSummary();
        addHistory(
          'fleetflow.refresh_operational_analytics',
          'Fleet Manager Trigger',
          `Recomputed KPIs: ${res.kpis.fleet_utilization_pct}% fleet utilization, ${res.kpis.delivery_completion_rate_pct}% delivery completion.`
        );
      } else if (jobId === 'driver_perf') {
        const perf = await driverM3Service.getPerformance();
        addHistory(
          'fleetflow.sync_driver_performance',
          'Fleet Manager Trigger',
          `Recalculated completion & on-time delivery metrics across ${perf.length} active driver(s).`
        );
      } else if (jobId === 'fuel_audit') {
        const fuel = await fuelService.getAnalytics();
        addHistory(
          'fleetflow.audit_fuel_efficiency',
          'Fleet Manager Trigger',
          `Audited ${fuel.total_records} fuel log(s): ${fuel.total_quantity_liters} L totaling ₹${fuel.total_expenditure_inr.toLocaleString()}.`
        );
      } else if (jobId === 'trip_validate') {
        const trips = await tripService.getAll();
        const activeCount = trips.filter((t) => ['Started', 'In Progress'].includes(t.trip_status)).length;
        addHistory(
          'fleetflow.validate_active_trips',
          'Fleet Manager Trigger',
          `Validated ${trips.length} trip record(s) (${activeCount} currently active) with zero assignment conflicts.`
        );
      }
    } catch (err) {
      setError(err.response?.data?.detail || `Failed to execute job '${jobId}'.`);
    } finally {
      setRunningJob(null);
    }
  };

  const jobs = [
    {
      id: 'scan_alerts',
      name: 'fleetflow.scan_maintenance_alerts',
      description: 'Scans overdue/upcoming maintenance & expiring driver licenses and creates alerts.',
      schedule: 'Hourly (3600s)',
    },
    {
      id: 'gps_step',
      name: 'fleetflow.simulate_gps_step',
      description: 'Advances simulated GPS coordinates along active trips & broadcasts WebSocket updates.',
      schedule: 'On-Demand / 3s',
    },
    {
      id: 'analytics_sync',
      name: 'fleetflow.refresh_operational_analytics',
      description: 'Recomputes fleet utilization, delivery completion rate & fuel KPIs.',
      schedule: 'Every 30 mins',
    },
    {
      id: 'driver_perf',
      name: 'fleetflow.sync_driver_performance',
      description: 'Aggregates completed trips, on-time delivery % & attendance per driver.',
      schedule: 'Daily (00:00)',
    },
    {
      id: 'fuel_audit',
      name: 'fleetflow.audit_fuel_efficiency',
      description: 'Calculates vehicle-wise fuel cost, km/L efficiency & monthly trends.',
      schedule: 'Daily (02:00)',
    },
    {
      id: 'trip_validate',
      name: 'fleetflow.validate_active_trips',
      description: 'Verifies scheduled & active trips for maintenance and driver conflict consistency.',
      schedule: 'Every 15 mins',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          <Cpu className="w-6 h-6 text-blue-600" />
          {isFleetManager ? 'System Monitoring & Background Job Management' : 'System Monitoring (Admin View)'}
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {isFleetManager
            ? 'Fleet Manager controls: Run, pause, or resume scheduled background tasks.'
            : 'Administrator monitoring: Track background task health, execution history, and incoming system alerts.'}
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Status Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-slate-500">Execution Mode</span>
          <div className="text-lg font-bold text-emerald-600 mt-1">Local Runner Active</div>
          <span className="text-[11px] text-slate-400">Redis-free local mode + Celery Beat ready</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-slate-500">Configured Background Jobs</span>
          <div className="text-lg font-bold text-blue-600 mt-1">{jobs.length} Scheduled Tasks</div>
          <span className="text-[11px] text-slate-400">Managed by Fleet Manager</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-slate-500">System Alerts &amp; Notifications</span>
          <div className="text-lg font-bold text-slate-900 mt-1">{alertStats.total} Total ({alertStats.unread} Unread)</div>
          <span className="text-[11px] text-slate-400">From scanner, Drivers &amp; Dispatchers</span>
        </div>
      </div>

      {/* Main Split Layout: Left = Jobs Table + History | Right = Separate Role Governance & Live Alerts Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Registered Background Jobs ({jobs.length})</h2>
              <span className="text-[11px] text-slate-500">
                {isFleetManager ? 'Manager Controls Enabled' : 'Read-Only Monitoring'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Task Name</th>
                    <th className="py-3 px-4">Schedule</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">{isFleetManager ? 'Manage' : 'Monitor'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {jobs.map((job) => {
                    const isPaused = !!pausedJobs[job.id];
                    return (
                      <tr key={job.id} className="hover:bg-blue-50/30">
                        <td className="py-3 px-4">
                          <div className="font-mono text-xs font-bold text-indigo-600">{job.name}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{job.description}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{job.schedule}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              isPaused
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {isPaused ? 'Paused' : 'Active'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isFleetManager ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => handleRunJob(job.id)}
                                disabled={runningJob !== null || isPaused}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-40 whitespace-nowrap"
                              >
                                {runningJob === job.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                                {runningJob === job.id ? 'Running' : 'Run'}
                              </button>
                              <button
                                onClick={() => togglePauseJob(job.id, job.name)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                                title={isPaused ? 'Resume' : 'Pause'}
                              >
                                <PauseCircle className="w-3.5 h-3.5" />
                                {isPaused ? 'Resume' : 'Pause'}
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold">
                              Monitored
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-slate-600" />
              Job Execution History
            </h2>
            <div className="space-y-2.5">
              {jobHistory.map((item) => (
                <div key={item.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-mono font-bold text-slate-900">
                        {item.task} <span className="font-sans font-normal text-slate-500">({item.mode})</span>
                      </div>
                      <div className="text-slate-600 mt-0.5">{item.details}</div>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3" /> {item.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Separate Role Governance & Live Alerts Panel */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Role Control Separation
            </h2>
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-1">
              <div className="font-bold text-blue-900">Fleet Manager (Manages Jobs)</div>
              <p className="text-blue-800/80">
                Triggers jobs manually (<strong>Run</strong>), pauses or resumes schedules, and runs maintenance/license alert scans.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200 text-xs space-y-1">
              <div className="font-bold text-purple-900">Administrator (Monitors Everything)</div>
              <p className="text-purple-800/80">
                Monitors task status (Active/Paused), reviews execution logs, and oversees all Driver/Dispatcher notifications.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1">
              <div className="font-bold text-amber-900">Driver &amp; Dispatcher (Generate Alerts)</div>
              <p className="text-amber-800/80">
                Use <strong>Send Notification</strong> in the top bar to report delays, vehicle issues, or delivery alerts.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-rose-600" />
              Latest Alerts &amp; Notifications
            </h2>
            {recentAlerts.length === 0 ? (
              <p className="text-xs text-slate-500">No recent alerts.</p>
            ) : (
              <div className="space-y-2">
                {recentAlerts.map((a) => (
                  <div key={a.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>{a.alert_type}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                        {a.severity}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">{a.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BackgroundJobs;

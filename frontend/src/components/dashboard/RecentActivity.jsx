import React from 'react';
import { Activity, ArrowUpRight, CheckCircle2, AlertCircle, Wrench } from 'lucide-react';

export const RecentActivity = () => {
  const activities = [
    {
      id: 1,
      type: 'dispatch',
      title: 'Vehicle FL-101 Dispatched',
      desc: 'Assigned to Rajesh Kumar for Bangalore Express route.',
      time: '12 mins ago',
      icon: ArrowUpRight,
      color: 'text-blue-400 bg-blue-950/40 border-blue-800/40',
    },
    {
      id: 2,
      type: 'maintenance',
      title: 'Maintenance Logged: FL-105',
      desc: 'Scheduled 90,000 km brake inspection and oil filter change.',
      time: '1 hour ago',
      icon: Wrench,
      color: 'text-amber-400 bg-amber-950/40 border-amber-800/40',
    },
    {
      id: 3,
      type: 'inspection',
      title: 'Inspection Cleared: FL-102',
      desc: 'Fleet Manager approved vehicle return to available pool.',
      time: '3 hours ago',
      icon: CheckCircle2,
      color: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/40',
    },
    {
      id: 4,
      type: 'alert',
      title: 'Fuel Threshold Check: FL-106',
      desc: 'Vehicle fuel level at 15%. Scheduled for maintenance depot refueling.',
      time: '5 hours ago',
      icon: AlertCircle,
      color: 'text-rose-400 bg-rose-950/40 border-rose-800/40',
    },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-bold text-white">Live Operations Feed</h2>
          <p className="text-xs text-slate-400">Real-time dispatches, telemetry and alerts</p>
        </div>
        <div className="p-2 bg-slate-800 rounded-lg text-slate-300">
          <Activity className="w-5 h-5" />
        </div>
      </div>

      <div className="space-y-4">
        {activities.map((act) => {
          const Icon = act.icon;
          return (
            <div key={act.id} className="flex items-start gap-3.5 p-3 rounded-xl bg-slate-950/50 border border-slate-800/60">
              <div className={`p-2 rounded-xl border shrink-0 ${act.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-200 truncate">{act.title}</h4>
                  <span className="text-[10px] text-slate-500 whitespace-nowrap">{act.time}</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{act.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RecentActivity;

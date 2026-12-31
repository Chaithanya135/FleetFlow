import React from 'react';
import { PieChart, CheckCircle2, Navigation, AlertTriangle, XCircle } from 'lucide-react';

export const VehicleStatusBreakdown = ({ statusBreakdown = [], total = 0, onStatusClick }) => {
  const getStatusConfig = (status) => {
    switch (status) {
      case 'Available':
        return {
          color: 'bg-emerald-500',
          textColor: 'text-emerald-400',
          bgLight: 'bg-emerald-950/40 border-emerald-800/40',
          icon: CheckCircle2,
        };
      case 'In Transit':
        return {
          color: 'bg-blue-500',
          textColor: 'text-blue-400',
          bgLight: 'bg-blue-950/40 border-blue-800/40',
          icon: Navigation,
        };
      case 'Maintenance':
        return {
          color: 'bg-amber-500',
          textColor: 'text-amber-400',
          bgLight: 'bg-amber-950/40 border-amber-800/40',
          icon: AlertTriangle,
        };
      case 'Out of Service':
        return {
          color: 'bg-rose-500',
          textColor: 'text-rose-400',
          bgLight: 'bg-rose-950/40 border-rose-800/40',
          icon: XCircle,
        };
      default:
        return {
          color: 'bg-slate-500',
          textColor: 'text-slate-400',
          bgLight: 'bg-slate-900 border-slate-700',
          icon: CheckCircle2,
        };
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-base font-bold text-white">Fleet Status Distribution</h2>
          <p className="text-xs text-slate-400">Real-time breakdown of all {total} assets</p>
        </div>
        <div className="p-2 bg-slate-800 rounded-lg text-slate-300">
          <PieChart className="w-5 h-5" />
        </div>
      </div>

      {/* Segmented multi-color progress bar */}
      <div className="h-3 w-full bg-slate-800 rounded-full flex overflow-hidden mb-6">
        {statusBreakdown.map((item) => {
          const config = getStatusConfig(item.status);
          const width = item.percentage > 0 ? `${item.percentage}%` : '0%';
          return (
            <div
              key={item.status}
              style={{ width }}
              title={`${item.status}: ${item.count} (${item.percentage}%)`}
              className={`${config.color} transition-all duration-500 hover:opacity-80`}
            />
          );
        })}
      </div>

      {/* Status Pills Grid */}
      <div className="grid grid-cols-2 gap-3">
        {statusBreakdown.map((item) => {
          const config = getStatusConfig(item.status);
          const Icon = config.icon;
          return (
            <button
              key={item.status}
              onClick={() => onStatusClick && onStatusClick(item.status)}
              className={`p-3 rounded-xl border text-left transition-all hover:scale-[1.02] flex items-center justify-between ${config.bgLight}`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${config.textColor}`} />
                <div>
                  <span className="text-xs font-semibold text-slate-200 block">{item.status}</span>
                  <span className="text-[11px] text-slate-400">{item.percentage}% of fleet</span>
                </div>
              </div>
              <span className={`text-lg font-bold ${config.textColor}`}>{item.count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default VehicleStatusBreakdown;

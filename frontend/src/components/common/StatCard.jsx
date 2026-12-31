import React from 'react';

export const StatCard = ({ title, value, subtitle, icon: Icon, color = 'blue', trend }) => {
  const colorStyles = {
    blue: 'border-blue-500/20 bg-blue-950/20 text-blue-400',
    emerald: 'border-emerald-500/20 bg-emerald-950/20 text-emerald-400',
    amber: 'border-amber-500/20 bg-amber-950/20 text-amber-400',
    rose: 'border-rose-500/20 bg-rose-950/20 text-rose-400',
    purple: 'border-purple-500/20 bg-purple-950/20 text-purple-400',
    indigo: 'border-indigo-500/20 bg-indigo-950/20 text-indigo-400',
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm hover:border-slate-700 transition-all">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</span>
        {Icon && (
          <div className={`p-2.5 rounded-xl border ${colorStyles[color] || colorStyles.blue}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-white">{value}</span>
        {trend && (
          <span className="text-xs font-medium text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/40">
            {trend}
          </span>
        )}
      </div>

      {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
    </div>
  );
};

export default StatCard;

import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, User as UserIcon, ShieldCheck, Activity } from 'lucide-react';

export const Navbar = () => {
  const { user, role, logout } = useAuth();

  const getRoleBadgeColor = (r) => {
    switch (r) {
      case 'Administrator':
        return 'bg-purple-900/60 text-purple-300 border-purple-500/40';
      case 'Fleet Manager':
        return 'bg-blue-900/60 text-blue-300 border-blue-500/40';
      case 'Dispatcher':
        return 'bg-emerald-900/60 text-emerald-300 border-emerald-500/40';
      case 'Driver':
        return 'bg-amber-900/60 text-amber-300 border-amber-500/40';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <header className="h-16 bg-slate-900/80 backdrop-blur border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Title / Status */}
      <div className="flex items-center gap-3">
        <span className="flex h-2.5 w-2.5 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
        </span>
        <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold hidden sm:inline">
          FastAPI Engine Online
        </span>
      </div>

      {/* User Info & Actions */}
      <div className="flex items-center gap-4">
        {user && (
          <div className="flex items-center gap-3 bg-slate-800/80 py-1.5 px-3 rounded-xl border border-slate-700/60">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-200">
              <UserIcon className="w-4 h-4" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-sm font-semibold text-slate-100 leading-tight">
                {user.full_name || user.username}
              </span>
              <span className="text-xs text-slate-400">{user.email}</span>
            </div>
            <span
              className={`text-xs px-2 py-0.5 rounded-full border font-medium ml-2 ${getRoleBadgeColor(
                role
              )}`}
            >
              {role}
            </span>
          </div>
        )}

        <button
          onClick={logout}
          title="Sign Out"
          className="p-2 rounded-lg bg-slate-800 hover:bg-red-950/40 hover:text-red-400 text-slate-400 transition-colors border border-slate-700/60 hover:border-red-800/60"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};

export default Navbar;

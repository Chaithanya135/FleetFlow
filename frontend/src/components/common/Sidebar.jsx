import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Truck,
  MapPin,
  Package,
  CalendarClock,
  Route as RouteIcon,
  Users,
  PlusCircle,
  UserCheck,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Sidebar = () => {
  const { role } = useAuth();

  const navItems = [
    {
      name: 'Fleet Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      roles: ['Administrator', 'Fleet Manager', 'Dispatcher', 'Driver'],
    },
    {
      name: 'Shipments',
      path: '/shipments',
      icon: Package,
      roles: ['Administrator', 'Fleet Manager', 'Dispatcher', 'Driver'],
      badge: 'M2',
    },
    {
      name: 'Trip Scheduling',
      path: '/trips',
      icon: CalendarClock,
      roles: ['Administrator', 'Fleet Manager', 'Dispatcher', 'Driver'],
      badge: 'M2',
    },
    {
      name: 'Route Planner',
      path: '/route-planner',
      icon: RouteIcon,
      roles: ['Administrator', 'Fleet Manager', 'Dispatcher', 'Driver'],
      badge: 'M2',
    },
    {
      name: 'Live GPS Tracking',
      path: '/tracking',
      icon: MapPin,
      roles: ['Administrator', 'Fleet Manager', 'Dispatcher', 'Driver'],
      badge: 'M2',
    },
    {
      name: 'Vehicle Management',
      path: '/vehicles',
      icon: Truck,
      roles: ['Administrator', 'Fleet Manager', 'Dispatcher', 'Driver'],
    },
    {
      name: 'Vehicle Registration',
      path: '/register-vehicle',
      icon: PlusCircle,
      roles: ['Administrator', 'Fleet Manager'],
    },
    {
      name: 'Driver Directory',
      path: '/drivers',
      icon: Users,
      roles: ['Administrator', 'Fleet Manager', 'Dispatcher'],
    },
    {
      name: 'User Management',
      path: '/users',
      icon: ShieldCheck,
      roles: ['Administrator'],
    },
    {
      name: 'My Profile',
      path: '/profile',
      icon: UserCheck,
      roles: ['Administrator', 'Fleet Manager', 'Dispatcher', 'Driver'],
    },
  ];

  return (
    <aside className="w-64 bg-slate-950 border-r border-slate-800 flex flex-col justify-between h-screen sticky top-0 shrink-0">
      <div className="flex-1 overflow-y-auto">
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 gap-3 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 font-bold text-xl tracking-wider">
            FF
          </div>
          <div className="flex flex-col">
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-400 via-indigo-300 to-white bg-clip-text text-transparent">
              FleetFlow
            </h1>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">
              Logistics & Fleet OS
            </span>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="p-4 space-y-1.5">
          <p className="px-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Operations
          </p>
          {navItems
            .filter((item) => item.roles.includes(role))
            .map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] font-semibold bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
        </nav>
      </div>

      {/* Role Notice Card */}
      <div className="p-4 m-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
        <div className="flex items-center gap-2 text-blue-400 font-semibold mb-1">
          <ShieldCheck className="w-4 h-4" />
          <span>RBAC Enforced</span>
        </div>
        <p className="text-slate-400 text-[11px] leading-relaxed">
          Signed in as <strong className="text-slate-200">{role}</strong>. Operations restricted to authorized tier.
        </p>
      </div>
    </aside>
  );
};

export default Sidebar;

import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Truck,
  PlusCircle,
  Users,
  ShieldAlert,
  User,
  LogOut,
  Bell,
  ChevronRight,
  ShieldCheck,
  Package,
  CalendarClock,
  Route as RouteIcon,
  MapPin,
  Wrench,
  Fuel,
  CalendarCheck,
  BarChart3,
  FileBarChart2,
  Cpu,
  Send,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { alertService } from '../services/milestone3Service';

export const DashboardLayout = () => {
  const { user, role, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [notifyForm, setNotifyForm] = useState({
    alert_type: 'Operational Notification',
    severity: 'Medium',
    message: '',
  });
  const [notifySuccess, setNotifySuccess] = useState('');

  const canGenerateNotification = ['Driver', 'Dispatcher'].includes(role);

  useEffect(() => {
    alertService
      .getUnreadCount()
      .then((res) => setUnreadCount(res.unread_count || 0))
      .catch(() => {});
  }, [role]);

  const handleGenerateNotification = async (e) => {
    e.preventDefault();
    try {
      await alertService.generate(notifyForm);
      setNotifySuccess('Notification sent to Admin & Fleet Manager!');
      setNotifyForm({ alert_type: 'Operational Notification', severity: 'Medium', message: '' });
      const res = await alertService.getUnreadCount();
      setUnreadCount(res.unread_count || 0);
      setTimeout(() => {
        setNotifySuccess('');
        setShowNotifyModal(false);
      }, 1200);
    } catch {
      setNotifySuccess('Failed to send notification.');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const ROLE_NAV_ITEMS = {
    Administrator: [
      { name: 'Admin Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'Fleet Monitoring', path: '/vehicles', icon: Truck },
      { name: 'Driver Performance Reports', path: '/drivers', icon: Users },
      { name: 'Operational Analytics', path: '/analytics', icon: BarChart3 },
      { name: 'Shipment Monitoring', path: '/shipments', icon: Package },
      { name: 'Maintenance Analysis', path: '/maintenance', icon: Wrench },
      { name: 'System Monitoring', path: '/background-jobs', icon: Cpu },
      { name: 'User Management', path: '/users', icon: ShieldAlert },
      { name: 'My Account', path: '/profile', icon: User },
    ],
    'Fleet Manager': [
      { name: 'Fleet Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'Fleet Overview', path: '/analytics', icon: BarChart3 },
      { name: 'Vehicle Management', path: '/vehicles', icon: Truck },
      { name: 'Driver Management', path: '/drivers', icon: Users },
      { name: 'Trip Management', path: '/trips', icon: CalendarClock },
      { name: 'Maintenance Schedule', path: '/maintenance', icon: Wrench },
      { name: 'Fuel Monitoring', path: '/fuel', icon: Fuel },
      { name: 'Driver Attendance', path: '/attendance', icon: CalendarCheck },
      { name: 'Driver Analytics Logs', path: '/alerts', icon: Bell },
      { name: 'Fleet Reports', path: '/reports', icon: FileBarChart2 },
      { name: 'System Monitoring', path: '/background-jobs', icon: Cpu },
      { name: 'My Account', path: '/profile', icon: User },
    ],
    Driver: [
      { name: 'Driver Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'My Assigned Trips', path: '/trips', icon: CalendarClock },
      { name: 'My Attendance', path: '/attendance', icon: CalendarCheck },
      { name: 'My Activity Logs', path: '/shipments', icon: Package },
      { name: 'My Account', path: '/profile', icon: User },
    ],
    Dispatcher: [
      { name: 'Dispatcher Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'Logistic Dashboard', path: '/analytics', icon: BarChart3 },
      { name: 'Shipment Tracking', path: '/shipments', icon: Package },
      { name: 'Trip Scheduling', path: '/trips', icon: CalendarClock },
      { name: 'Route Planner', path: '/route-planner', icon: RouteIcon },
      { name: 'Live GPS Tracking', path: '/tracking', icon: MapPin },
      { name: 'Driver Directory', path: '/drivers', icon: Users },
      { name: 'Delivery Reports', path: '/reports', icon: FileBarChart2 },
      { name: 'My Account', path: '/profile', icon: User },
    ],
  };

  const navItems = ROLE_NAV_ITEMS[role] || ROLE_NAV_ITEMS.Administrator;

  const getRoleBadgeColor = (r) => {
    switch (r) {
      case 'Administrator':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Fleet Manager':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Dispatcher':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Driver':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 font-sans text-slate-800 overflow-hidden">
      {/* Dark Navy / Charcoal Sidebar */}
      <aside className="w-64 bg-[#0f172a] text-slate-300 flex flex-col justify-between shrink-0 border-r border-slate-800">
        <div className="flex-1 overflow-y-auto">
          {/* Brand Logo Header */}
          <div className="h-16 flex items-center px-6 gap-3 border-b border-slate-800/80 bg-[#090d16]">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/30 font-bold text-lg">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-white text-base tracking-tight leading-none">FleetFlow</h1>
              <span className="text-[10px] text-blue-400 font-medium tracking-wider uppercase">Logistics OS</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            <p className="px-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Main Menu</p>
            {navItems.map((item) => {
              if (item.adminOnly && !isAdmin) return null;
              if (item.roles && !item.roles.includes(role)) return null;

              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 font-bold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer / User Profile & Logout */}
        <div className="p-4 border-t border-slate-800/80 bg-[#090d16]/70">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-bold text-xs">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-white truncate max-w-[120px]">{user?.full_name}</span>
                <span className="text-[10px] text-slate-400 truncate max-w-[120px]">{user?.email}</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-rose-950/40 text-slate-300 hover:text-rose-400 border border-slate-700/60 hover:border-rose-800/50 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area (Light Background) */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-20 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className="font-semibold text-slate-800">FleetFlow Logistics Platform</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-blue-600 font-semibold">{role} Workspace</span>
          </div>

          <div className="flex items-center gap-4">
            {canGenerateNotification ? (
              <button
                onClick={() => setShowNotifyModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Notification</span>
              </button>
            ) : (
              <button
                onClick={() => navigate('/alerts')}
                className="relative p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                title="View Alerts & Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-xs font-medium text-slate-600 hidden sm:inline">PostgreSQL Engine Active</span>
            </div>

            <span className={`text-xs px-2.5 py-1 rounded-full border font-semibold ${getRoleBadgeColor(role)}`}>
              {role}
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Generate Notification Modal for Driver & Dispatcher */}
      {showNotifyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Generate Notification ({role})</h2>
              <button onClick={() => setShowNotifyModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleGenerateNotification} className="p-6 space-y-4">
              {notifySuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                  {notifySuccess}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
                  <select
                    value={notifyForm.alert_type}
                    onChange={(e) => setNotifyForm({ ...notifyForm, alert_type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                  >
                    <option value="Operational Notification">Operational Notification</option>
                    <option value="Route Delay">Route Delay</option>
                    <option value="Vehicle Issue">Vehicle Issue</option>
                    <option value="Delivery Alert">Delivery Alert</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Severity</label>
                  <select
                    value={notifyForm.severity}
                    onChange={(e) => setNotifyForm({ ...notifyForm, severity: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Message *</label>
                <textarea
                  required
                  rows={3}
                  value={notifyForm.message}
                  onChange={(e) => setNotifyForm({ ...notifyForm, message: e.target.value })}
                  placeholder="Describe the delay, issue, or update..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNotifyModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
                  Send Notification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardLayout;

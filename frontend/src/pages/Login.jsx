import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Truck, ShieldCheck, ArrowRight, AlertCircle, KeyRound, CheckCircle2 } from 'lucide-react';

export const Login = () => {
  const [email, setEmail] = useState('admin@fleetflow.io');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      console.error('Login error:', err);
      const detail = err.response?.data?.detail || 'Invalid email or password';
      setError(typeof detail === 'string' ? detail : JSON.stringify(detail));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSelect = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-xl shadow-blue-500/25 mb-3">
            <Truck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">FleetFlow</h1>
          <p className="text-xs text-slate-400 mt-1">
            Intelligent Fleet Management & Logistics Tracking Platform
          </p>
        </div>

        {/* Error notification */}
        {error && (
          <div className="mb-5 p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form with Email & Password */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. admin@fleetflow.io"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-all shadow-lg shadow-blue-600/30 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{submitting ? 'Authenticating with JWT...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Demo Credentials Section for all 4 Roles */}
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5 justify-center mb-3 text-slate-400">
            <KeyRound className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-[11px] font-semibold uppercase tracking-wider">Demo Credentials (One-Click)</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleDemoSelect('admin@fleetflow.io', 'admin123')}
              className="p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-purple-900/40 hover:border-purple-500/60 text-left transition-all group"
            >
              <span className="font-bold text-purple-300 block text-[11px]">Administrator</span>
              <span className="text-[10px] text-slate-400 font-mono block">admin@fleetflow.io</span>
            </button>

            <button
              type="button"
              onClick={() => handleDemoSelect('manager@fleetflow.io', 'manager123')}
              className="p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-blue-900/40 hover:border-blue-500/60 text-left transition-all group"
            >
              <span className="font-bold text-blue-300 block text-[11px]">Fleet Manager</span>
              <span className="text-[10px] text-slate-400 font-mono block">manager@fleetflow.io</span>
            </button>

            <button
              type="button"
              onClick={() => handleDemoSelect('dispatcher@fleetflow.io', 'dispatcher123')}
              className="p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-emerald-900/40 hover:border-emerald-500/60 text-left transition-all group"
            >
              <span className="font-bold text-emerald-300 block text-[11px]">Dispatcher</span>
              <span className="text-[10px] text-slate-400 font-mono block">dispatcher@fleetflow.io</span>
            </button>

            <button
              type="button"
              onClick={() => handleDemoSelect('driver.rajesh@fleetflow.io', 'driver123')}
              className="p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800/80 border border-amber-900/40 hover:border-amber-500/60 text-left transition-all group"
            >
              <span className="font-bold text-amber-300 block text-[11px]">Driver (Rajesh)</span>
              <span className="text-[10px] text-slate-400 font-mono block">driver.rajesh@fleetflow.io</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

import React from 'react';
import { User, Mail, ShieldCheck, Calendar, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Profile = () => {
  const { user, role } = useAuth();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Personal Profile</h1>
        <p className="text-xs text-slate-500 mt-1">
          Authenticated operator identity and assigned system privileges
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xs space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-2xl shadow-md shadow-blue-600/30">
            {user?.full_name?.charAt(0) || 'U'}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{user?.full_name}</h2>
            <span className="text-xs text-slate-500 block">{user?.email}</span>
            <span className="inline-block mt-2 px-3 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-xs border border-blue-200">
              {role}
            </span>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-6 space-y-4 text-xs">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-500 font-medium">Account ID</span>
            <span className="font-mono font-bold text-slate-800">#{user?.id || user?.user_id}</span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-500 font-medium">Authentication Type</span>
            <span className="font-semibold text-slate-800">JWT (JSON Web Token HS256)</span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-500 font-medium">Access Tier</span>
            <span className="font-semibold text-slate-800">{role} Permissions</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;

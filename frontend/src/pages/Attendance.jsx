import React, { useEffect, useState } from 'react';
import { CalendarCheck, Plus, X } from 'lucide-react';
import { driverM3Service } from '../services/milestone3Service';
import { useAuth } from '../context/AuthContext';

const ATT_BADGE = {
  Present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Absent: 'bg-rose-50 text-rose-700 border-rose-200',
  'On Leave': 'bg-amber-50 text-amber-700 border-amber-200',
};

export const Attendance = () => {
  const { isDriver } = useAuth();
  const [records, setRecords] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    driver_id: '',
    attendance_date: new Date().toISOString().slice(0, 10),
    status: 'Present',
    check_in_time: '08:30',
    check_out_time: '17:30',
    notes: '',
  });

  const loadData = async () => {
    const [att, profs] = await Promise.all([
      driverM3Service.getAttendance({ status_filter: statusFilter !== 'All' ? statusFilter : undefined }),
      driverM3Service.getProfiles(),
    ]);
    setRecords(att);
    setDrivers(profs);
    if (!form.driver_id && profs.length > 0) {
      setForm((prev) => ({ ...prev, driver_id: String(profs[0].user_id) }));
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const handleSave = async (e) => {
    e.preventDefault();
    await driverM3Service.recordAttendance({
      ...form,
      driver_id: Number(form.driver_id),
    });
    setShowModal(false);
    await loadData();
  };

  const presentCount = records.filter((r) => r.status === 'Present').length;
  const absentCount = records.filter((r) => r.status === 'Absent').length;
  const leaveCount = records.filter((r) => r.status === 'On Leave').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <CalendarCheck className="w-6 h-6 text-blue-600" />
            Driver Attendance
          </h1>
          <p className="text-xs text-slate-500 mt-1">Daily driver shifts, check-in/out logs, and attendance summary.</p>
        </div>

        {!isDriver && (
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Mark Attendance
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-emerald-200 rounded-2xl p-4">
          <span className="text-xs text-slate-500">Present</span>
          <div className="text-2xl font-bold text-emerald-600">{presentCount}</div>
        </div>
        <div className="bg-white border border-rose-200 rounded-2xl p-4">
          <span className="text-xs text-slate-500">Absent</span>
          <div className="text-2xl font-bold text-rose-600">{absentCount}</div>
        </div>
        <div className="bg-white border border-amber-200 rounded-2xl p-4">
          <span className="text-xs text-slate-500">On Leave</span>
          <div className="text-2xl font-bold text-amber-600">{leaveCount}</div>
        </div>
      </div>

      <div className="flex gap-2">
        {['All', 'Present', 'Absent', 'On Leave'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border ${
              statusFilter === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Driver</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Check-In / Out</th>
              <th className="py-3 px-4">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {records.map((r) => (
              <tr key={r.id} className="hover:bg-blue-50/30">
                <td className="py-3 px-4 text-xs font-semibold text-slate-800">{r.attendance_date}</td>
                <td className="py-3 px-4 text-xs text-slate-700">{r.driver?.full_name || `Driver #${r.driver_id}`}</td>
                <td className="py-3 px-4">
                  <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${ATT_BADGE[r.status] || ATT_BADGE.Present}`}>
                    {r.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-xs text-slate-600">{r.check_in_time || '--'} → {r.check_out_time || '--'}</td>
                <td className="py-3 px-4 text-xs text-slate-500">{r.notes || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Record Attendance</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Driver</label>
                <select value={form.driver_id} onChange={(e) => setForm({ ...form, driver_id: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm">
                  {drivers.map((d) => <option key={d.user_id} value={d.user_id}>{d.full_name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
                  <input type="date" value={form.attendance_date} onChange={(e) => setForm({ ...form, attendance_date: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm">
                    {['Present', 'Absent', 'On Leave'].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Check-In</label>
                  <input type="time" value={form.check_in_time} onChange={(e) => setForm({ ...form, check_in_time: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Check-Out</label>
                  <input type="time" value={form.check_out_time} onChange={(e) => setForm({ ...form, check_out_time: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;

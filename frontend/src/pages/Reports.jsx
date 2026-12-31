import React, { useEffect, useState } from 'react';
import { FileBarChart2, Download } from 'lucide-react';
import { analyticsService } from '../services/milestone3Service';

const REPORT_TYPES = [
  { id: 'fleet-utilization', label: 'Fleet Utilization' },
  { id: 'vehicle-status', label: 'Vehicle Status' },
  { id: 'driver-performance', label: 'Driver Performance' },
  { id: 'shipment-delivery', label: 'Shipment Delivery' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'fuel', label: 'Fuel Consumption' },
];

export const Reports = () => {
  const [reportType, setReportType] = useState('fleet-utilization');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    analyticsService
      .getReport(reportType)
      .then(setReport)
      .finally(() => setLoading(false));
  }, [reportType]);

  const columns = report?.rows?.length > 0 ? Object.keys(report.rows[0]) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <FileBarChart2 className="w-6 h-6 text-blue-600" />
            Fleet Performance Reports
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate database-consistent operational reports and export as CSV.
          </p>
        </div>

        <button
          onClick={() => analyticsService.downloadCsv(reportType)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((r) => (
          <button
            key={r.id}
            onClick={() => setReportType(r.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              reportType === r.id
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center text-slate-500 text-sm">Loading report...</div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">{report?.title}</h2>
            <span className="text-xs text-slate-500">{report?.rows?.length || 0} row(s)</span>
          </div>

          {report?.rows?.length === 0 ? (
            <div className="p-10 text-center text-slate-500 text-sm">No data available for this report.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {columns.map((col) => (
                      <th key={col} className="py-3 px-4">{col.replace(/_/g, ' ')}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {report.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-blue-50/30">
                      {columns.map((col) => (
                        <td key={col} className="py-3 px-4">{String(row[col] ?? '-')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Reports;

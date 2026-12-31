import api from './api';

export const maintenanceService = {
  getAll: async (params = {}) => (await api.get('/maintenance/', { params })).data,
  create: async (payload) => (await api.post('/maintenance/', payload)).data,
  update: async (id, payload) => (await api.put(`/maintenance/${id}`, payload)).data,
  start: async (id) => (await api.post(`/maintenance/${id}/start`)).data,
  complete: async (id, payload = {}) => (await api.post(`/maintenance/${id}/complete`, payload)).data,
  cancel: async (id, notes) => (await api.post(`/maintenance/${id}/cancel`, null, { params: { notes } })).data,
};

export const alertService = {
  getAll: async (params = {}) => (await api.get('/alerts/', { params })).data,
  getUnreadCount: async () => (await api.get('/alerts/unread-count')).data,
  generate: async (payload) => (await api.post('/alerts/generate', payload)).data,
  markRead: async (id) => (await api.patch(`/alerts/${id}/read`)).data,
  markAllRead: async () => (await api.post('/alerts/mark-all-read')).data,
  scan: async () => (await api.post('/alerts/scan')).data,
};

export const driverM3Service = {
  getProfiles: async () => (await api.get('/drivers/profiles')).data,
  register: async (payload) => (await api.post('/drivers/register', payload)).data,
  updateProfile: async (userId, payload) => (await api.put(`/drivers/profiles/${userId}`, payload)).data,
  getAttendance: async (params = {}) => (await api.get('/drivers/attendance', { params })).data,
  recordAttendance: async (payload) => (await api.post('/drivers/attendance', payload)).data,
  getPerformance: async () => (await api.get('/drivers/performance')).data,
};

export const fuelService = {
  getAll: async (params = {}) => (await api.get('/fuel/', { params })).data,
  create: async (payload) => (await api.post('/fuel/', payload)).data,
  getAnalytics: async (params = {}) => (await api.get('/fuel/analytics', { params })).data,
};

export const analyticsService = {
  getSummary: async (params = {}) => (await api.get('/analytics/summary', { params })).data,
  getReport: async (reportType, params = {}) => (await api.get(`/analytics/reports/${reportType}`, { params })).data,
  exportCsvUrl: (reportType) => {
    const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api';
    return `${base}/analytics/reports/${reportType}/export`;
  },
  downloadCsv: async (reportType, params = {}) => {
    const res = await api.get(`/analytics/reports/${reportType}/export`, { params, responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `fleetflow_${reportType}_report.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

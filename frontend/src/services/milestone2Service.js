import api from './api';

export const shipmentService = {
  getAll: async (params = {}) => {
    const res = await api.get('/shipments/', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await api.get(`/shipments/${id}`);
    return res.data;
  },
  create: async (payload) => {
    const res = await api.post('/shipments/', payload);
    return res.data;
  },
  update: async (id, payload) => {
    const res = await api.put(`/shipments/${id}`, payload);
    return res.data;
  },
  assign: async (id, payload) => {
    const res = await api.post(`/shipments/${id}/assign`, payload);
    return res.data;
  },
  updateStatus: async (id, payload) => {
    const res = await api.patch(`/shipments/${id}/status`, payload);
    return res.data;
  },
  cancel: async (id, notes) => {
    const res = await api.post(`/shipments/${id}/cancel`, null, { params: { notes } });
    return res.data;
  },
  getHistory: async (id) => {
    const res = await api.get(`/shipments/${id}/history`);
    return res.data;
  },
};

export const tripService = {
  getAll: async (params = {}) => {
    const res = await api.get('/trips/', { params });
    return res.data;
  },
  getById: async (id) => {
    const res = await api.get(`/trips/${id}`);
    return res.data;
  },
  create: async (payload) => {
    const res = await api.post('/trips/', payload);
    return res.data;
  },
  assign: async (id, payload) => {
    const res = await api.post(`/trips/${id}/assign`, payload);
    return res.data;
  },
  updateStatus: async (id, payload) => {
    const res = await api.patch(`/trips/${id}/status`, payload);
    return res.data;
  },
};

export const routeService = {
  getCities: async () => {
    const res = await api.get('/routes/cities');
    return res.data;
  },
  compare: async (payload) => {
    const res = await api.post('/routes/compare', payload);
    return res.data;
  },
  calculate: async (payload) => {
    const res = await api.post('/routes/calculate', payload);
    return res.data;
  },
};

export const trackingService = {
  getVehicles: async () => {
    const res = await api.get('/tracking/vehicles');
    return res.data;
  },
  simulateStep: async (payload = { step_progress_pct: 10 }) => {
    const res = await api.post('/tracking/simulate-step', payload);
    return res.data;
  },
  calculateEta: async (payload) => {
    const res = await api.post('/tracking/eta', payload);
    return res.data;
  },
  getWebSocketUrl: () => {
    const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api';
    if (base.startsWith('/')) {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${proto}//${window.location.host}${base}/tracking/ws`;
    }
    const wsBase = base.replace(/^http/, 'ws');
    return `${wsBase}/tracking/ws`;
  },
};

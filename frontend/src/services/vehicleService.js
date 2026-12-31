import api from './api';

export const vehicleService = {
  async getVehicles(params = {}) {
    const response = await api.get('/vehicles/', { params });
    return response.data;
  },

  async getVehicleById(id) {
    const response = await api.get(`/vehicles/${id}`);
    return response.data;
  },

  async registerVehicle(vehicleData) {
    const response = await api.post('/vehicles/', vehicleData);
    return response.data;
  },

  async updateVehicle(id, vehicleData) {
    const response = await api.put(`/vehicles/${id}`, vehicleData);
    return response.data;
  },

  async deleteVehicle(id) {
    const response = await api.delete(`/vehicles/${id}`);
    return response.data;
  },

  async getDashboardStats() {
    const response = await api.get('/dashboard/stats');
    return response.data;
  },

  async getVehicleStatusBreakdown() {
    const response = await api.get('/dashboard/vehicle-status');
    return response.data;
  },

  async getRecentActivity() {
    const response = await api.get('/dashboard/recent-activity');
    return response.data;
  },

  async getDrivers() {
    const response = await api.get('/users/drivers');
    return response.data;
  },

  async getUsers() {
    const response = await api.get('/users/');
    return response.data;
  },
};

export default vehicleService;

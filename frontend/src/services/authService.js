import api from './api';

export const authService = {
  async login(email, password) {
    const response = await api.post('/auth/login', { email, password });
    if (response.data && response.data.access_token) {
      localStorage.setItem('fleetflow_token', response.data.access_token);
      localStorage.setItem('fleetflow_user', JSON.stringify(response.data));
    }
    return response.data;
  },

  async register(userData) {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  async getCurrentUser() {
    const response = await api.get('/auth/me');
    return response.data;
  },

  logout() {
    localStorage.removeItem('fleetflow_token');
    localStorage.removeItem('fleetflow_user');
  },

  getStoredUser() {
    try {
      const userStr = localStorage.getItem('fleetflow_user');
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  },

  getToken() {
    return localStorage.getItem('fleetflow_token');
  },
};

export default authService;

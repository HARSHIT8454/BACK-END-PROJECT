import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cph_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/register') {
        localStorage.removeItem('cph_token');
        localStorage.removeItem('cph_user');
      }
    }
    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (err, fallback = 'Something went wrong') => {
  const data = err?.response?.data;
  if (data?.details && Array.isArray(data.details) && data.details.length > 0) {
    return data.details.map((d) => (typeof d === 'string' ? d : d.message)).join(' | ');
  }
  return data?.message || err?.message || fallback;
};

export { API_BASE_URL };
export default api;

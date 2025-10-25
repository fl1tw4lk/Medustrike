import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle auth errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear auth and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: async (username, email, password) => {
    const response = await apiClient.post('/auth/register', {
      username,
      email,
      password,
    });
    return response.data;
  },

  login: async (username, password) => {
    const response = await apiClient.post('/auth/login', {
      username,
      password,
    });
    return response.data;
  },

  getMe: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },
};

// Jobs API
export const jobsAPI = {
  create: async (jobData) => {
    const response = await apiClient.post('/jobs', jobData);
    return response.data;
  },

  list: async (status = null, limit = 100) => {
    const params = {};
    if (status) params.status = status;
    if (limit) params.limit = limit;
    
    const response = await apiClient.get('/jobs', { params });
    return response.data;
  },

  get: async (jobId) => {
    const response = await apiClient.get(`/jobs/${jobId}`);
    return response.data;
  },

  delete: async (jobId) => {
    const response = await apiClient.delete(`/jobs/${jobId}`);
    return response.data;
  },

  stop: async (jobId) => {
    const response = await apiClient.post(`/jobs/${jobId}/stop`);
    return response.data;
  },

  pause: async (jobId) => {
    const response = await apiClient.post(`/jobs/${jobId}/pause`);
    return response.data;
  },

  getLogs: async (jobId, tool = null, limit = 1000) => {
    const params = {};
    if (tool) params.tool = tool;
    if (limit) params.limit = limit;
    
    const response = await apiClient.get(`/jobs/${jobId}/logs`, { params });
    return response.data;
  },
};

// Reports & Findings API
export const reportsAPI = {
  get: async (jobId) => {
    const response = await apiClient.get(`/reports/${jobId}`);
    return response.data;
  },

  getFindings: async (jobId) => {
    const response = await apiClient.get(`/reports/${jobId}/findings`);
    return response.data;
  },

  getFinding: async (jobId, findingId) => {
    const response = await apiClient.get(`/reports/${jobId}/findings/${findingId}`);
    return response.data;
  },

  updateFinding: async (jobId, findingId, updateData) => {
    const response = await apiClient.patch(`/reports/${jobId}/findings/${findingId}`, updateData);
    return response.data;
  },
};

// Templates API
export const templatesAPI = {
  list: async () => {
    const response = await apiClient.get('/templates');
    return response.data;
  },

  get: async (templateId) => {
    const response = await apiClient.get(`/templates/${templateId}`);
    return response.data;
  },

  create: async (templateData) => {
    const response = await apiClient.post('/templates', templateData);
    return response.data;
  },

  delete: async (templateId) => {
    const response = await apiClient.delete(`/templates/${templateId}`);
    return response.data;
  },
};

// Stats API
export const statsAPI = {
  getDashboard: async () => {
    const response = await apiClient.get('/stats/dashboard');
    return response.data;
  },
};

// Settings API
export const settingsAPI = {
  get: async () => {
    const response = await apiClient.get('/settings');
    return response.data;
  },

  update: async (settingsData) => {
    const response = await apiClient.put('/settings', settingsData);
    return response.data;
  },
};

export default apiClient;

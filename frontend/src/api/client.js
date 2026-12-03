import axios from 'axios';

const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL ||
  'https://task-tracker-backend-vtvb.onrender.com';

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  login: (payload) => apiClient.post('/api/user/login', payload),
  register: (payload) => apiClient.post('/api/user/register', payload),
  getMe: () => apiClient.get('/api/user/me'),
  updateProfile: (payload) => apiClient.put('/api/user/profile', payload),
  updatePassword: (payload) => apiClient.put('/api/user/password', payload),
  getWebhookToken: () => apiClient.get('/api/user/webhook-token'),
  regenerateWebhookToken: () =>
    apiClient.post('/api/user/webhook-token/regenerate'),
  getGmailStatus: () => apiClient.get('/api/user/gmail/status'),
  getGmailConnectUrl: () =>
    apiClient.get('/api/user/gmail/connect', {
      params: { origin: window.location.origin },
    }),
  disconnectGmail: () => apiClient.post('/api/user/gmail/disconnect'),
  getBudgets: () => apiClient.get('/api/user/budgets'),
  setBudget: (month, amount) =>
    apiClient.put('/api/user/budgets', { month, amount }),
};

export const tasksAPI = {
  getAll: () => apiClient.get('/api/tasks/gp'),
  create: (payload) => apiClient.post('/api/tasks/gp', payload),
  update: (id, payload) => apiClient.put(`/api/tasks/${id}/gp`, payload),
  remove: (id) => apiClient.delete(`/api/tasks/${id}/gp`),
  queryChatbot: (query, history) =>
    apiClient.post('/api/tasks/chatbot/query', { query, history }),
  generateSubtasks: (title, description) =>
    apiClient.post('/api/tasks/ai/subtasks', { title, description }),
};

export const expensesAPI = {
  getAll: (params) => apiClient.get('/api/expenses/gp', { params }),
  create: (payload) => apiClient.post('/api/expenses/gp', payload),
  update: (id, payload) => apiClient.put(`/api/expenses/${id}/gp`, payload),
  remove: (id) => apiClient.delete(`/api/expenses/${id}/gp`),
  getSummary: () => apiClient.get('/api/expenses/summary'),
  importEmail: (payload) => apiClient.post('/api/expenses/import-email', payload),
  syncGmail: () => apiClient.post('/api/expenses/sync-gmail'),
};

export default apiClient;

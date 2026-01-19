import axios from 'axios';

const BASE_URL = 'http://127.0.0.1:8000';

// Create axios instance with auth header
const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('adminToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ============ Dashboard Stats ============
export const getDashboardStats = async () => {
  const response = await api.get('/admin/stats');
  return response.data;
};

export const getDashboardOverview = async () => {
  const response = await api.get('/admin/dashboard/overview');
  return response.data;
};

// ============ Members ============
export const getMembers = async (params = {}) => {
  const response = await api.get('/admin/members', { params });
  return response.data;
};

export const getMemberById = async (id) => {
  const response = await api.get(`/admin/members/${id}`);
  return response.data;
};

export const createMember = async (memberData) => {
  const response = await api.post('/admin/members', memberData);
  return response.data;
};

export const updateMember = async (id, memberData) => {
  const response = await api.put(`/admin/members/${id}`, memberData);
  return response.data;
};

export const deleteMember = async (id) => {
  const response = await api.delete(`/admin/members/${id}`);
  return response.data;
};

export const suspendMember = async (id) => {
  const response = await api.patch(`/admin/members/${id}/suspend`);
  return response.data;
};

export const getMemberStats = async () => {
  const response = await api.get('/admin/members/stats');
  return response.data;
};

// ============ Subscriptions ============
export const getSubscriptionPlans = async () => {
  const response = await api.get('/admin/subscription-plans');
  return response.data;
};

export const createSubscriptionPlan = async (planData) => {
  const response = await api.post('/admin/subscription-plans', planData);
  return response.data;
};

export const updateSubscriptionPlan = async (id, planData) => {
  const response = await api.put(`/admin/subscription-plans/${id}`, planData);
  return response.data;
};

export const deleteSubscriptionPlan = async (id) => {
  const response = await api.delete(`/admin/subscription-plans/${id}`);
  return response.data;
};

export const getSubscriptions = async (params = {}) => {
  const response = await api.get('/admin/subscriptions', { params });
  return response.data;
};

export const assignSubscription = async (data) => {
  const response = await api.post('/admin/subscriptions', data);
  return response.data;
};

export const getSubscriptionStats = async () => {
  const response = await api.get('/admin/subscriptions/stats');
  return response.data;
};

// ============ Attendance / Traffic ============
export const getGymTraffic = async () => {
  const response = await api.get('/admin/traffic');
  return response.data;
};

export const getCurrentTraffic = async () => {
  const response = await api.get('/admin/traffic/current');
  return response.data;
};

export const getTrafficStats = async () => {
  const response = await api.get('/admin/traffic/stats');
  return response.data;
};

export const getHourlyTraffic = async (date = null) => {
  const params = date ? { date } : {};
  const response = await api.get('/admin/traffic/hourly', { params });
  return response.data;
};

export const getRecentCheckins = async (limit = 10) => {
  const response = await api.get('/admin/attendance/recent', { params: { limit } });
  return response.data;
};

// ============ Articles ============
export const getArticles = async (params = {}) => {
  const response = await api.get('/admin/articles', { params });
  return response.data;
};

export const getArticleById = async (id) => {
  const response = await api.get(`/admin/articles/${id}`);
  return response.data;
};

export const createArticle = async (articleData) => {
  const response = await api.post('/admin/articles', articleData);
  return response.data;
};

export const updateArticle = async (id, articleData) => {
  const response = await api.put(`/admin/articles/${id}`, articleData);
  return response.data;
};

export const deleteArticle = async (id) => {
  const response = await api.delete(`/admin/articles/${id}`);
  return response.data;
};

export const publishArticle = async (id) => {
  const response = await api.patch(`/admin/articles/${id}/publish`);
  return response.data;
};

export const getArticleStats = async () => {
  const response = await api.get('/admin/articles/stats');
  return response.data;
};

// ============ Leaderboard ============
export const getAdminLeaderboard = async (limit = 20) => {
  const response = await api.get('/admin/leaderboard', { params: { limit } });
  return response.data;
};

// ============ Attendance Analytics ============
export const getAttendanceStats = async () => {
  const response = await api.get('/admin/attendance/stats');
  return response.data;
};

// ============ Gyms ============
export const getGyms = async () => {
  const response = await api.get('/admin/gyms');
  return response.data;
};

export const createGym = async (gymData) => {
  const response = await api.post('/admin/gyms', gymData);
  return response.data;
};

export const getGymQRCode = async (gymId) => {
  const response = await api.get(`/admin/gyms/${gymId}/qr`);
  return response.data;
};

// ============ Settings ============
export const getSettings = async () => {
  const response = await api.get('/admin/settings');
  return response.data;
};

export const updateSettings = async (settingsData) => {
  const response = await api.put('/admin/settings', settingsData);
  return response.data;
};

export const updateProfile = async (profileData) => {
  const response = await api.put('/admin/profile', profileData);
  return response.data;
};

export const changePassword = async (passwordData) => {
  const response = await api.post('/admin/change-password', passwordData);
  return response.data;
};

export default api;

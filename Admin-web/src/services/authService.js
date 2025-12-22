import axios from "axios";

const API_URL = "http://127.0.0.1:8000";

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("adminToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("adminToken");
      window.location.href = "/";
    }
    return Promise.reject(error);
  }
);

// Signup Admin
export const signupAdmin = async (userData) => {
  const res = await api.post("/auth/signup", {
    ...userData,
    role: "admin"
  });
  return res.data;
};

// Login Admin
export const loginAdmin = async ({ email, password }) => {
  const formData = new URLSearchParams();
  formData.append("username", email);
  formData.append("password", password);

  const res = await axios.post(`${API_URL}/auth/token`, formData, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  localStorage.setItem("adminToken", res.data.access_token);
  return res.data;
};

// Get current admin user
export const getCurrentAdmin = async () => {
  const res = await api.get("/auth/me");
  return res.data;
};

// Logout
export const logoutAdmin = () => {
  localStorage.removeItem("adminToken");
};

// Check if admin is authenticated
export const isAuthenticated = () => {
  return !!localStorage.getItem("adminToken");
};

// Admin Dashboard Stats
export const getDashboardStats = async () => {
  const res = await api.get("/admin/stats");
  return res.data;
};

// Gym Management
export const createGym = async (gymData) => {
  const res = await api.post("/admin/gyms", gymData);
  return res.data;
};

export const getGyms = async () => {
  const res = await api.get("/admin/gyms");
  return res.data;
};

export const getGymQR = async (gymId) => {
  const res = await api.get(`/admin/gyms/${gymId}/qr`);
  return res.data;
};

export default api;

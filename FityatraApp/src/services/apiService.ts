import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Dynamically resolve the backend host so this works on web, simulators, and
// physical devices without ever hardcoding an IP address.
function getApiBaseUrl(): string {
  if (Platform.OS === 'web') return 'http://localhost:8000';

  
  // Stripping the port gives us the machine's current LAN IP.
  const hostUri =
    (Constants.expoConfig as any)?.hostUri ??
    (Constants as any).manifest?.debuggerHost ??
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:8000`;
  }

  // Android emulator routes to host via 10.0.2.2
  if (Platform.OS === 'android') return 'http://10.0.2.2:8000';

  return 'http://localhost:8000'; // iOS simulator
}

const API_BASE_URL = getApiBaseUrl();

class ApiService {
  private static instance: ApiService;

  private constructor() {}

  public static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  // ── Token helpers ──────────────────────────────────────────

  private async getAuthToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('authToken');
    } catch {
      return null;
    }
  }

  private async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await this.getAuthToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  /** Simple fetch wrapper — throws a readable error on non-2xx responses. */
  private async request<T = any>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers = await this.getAuthHeaders();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: { ...headers, ...(options.headers as Record<string, string> || {}) },
        signal: controller.signal,
      });
    } catch (err: any) {
      clearTimeout(timeout);
      if (err.name === 'AbortError') {
        throw new Error('Request timed out. Check your network connection.');
      }
      throw new Error('Network error. Make sure the server is running.');
    }
    clearTimeout(timeout);

    let data: any;
    try {
      data = await response.json();
    } catch {
      throw new Error(`Server error: ${response.status}`);
    }

    if (!response.ok) {
      const detail = data?.detail;
      throw new Error(
        Array.isArray(detail)
          ? detail.map((e: any) => e.msg).join(', ')
          : detail || `Request failed: ${response.status}`
      );
    }

    return data as T;
  }

  // ── Health check ───────────────────────────────────────────

  async testConnection() {
    return this.request('/health');
  }

  // ── Authentication ─────────────────────────────────────────

  async signup(userData: { username: string; email: string; password: string; role?: string }) {
    return this.request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        name: userData.username,
        email: userData.email,
        password: userData.password,
        role: userData.role || 'user',
      }),
    });
  }

  async login(email: string, password: string) {
    // Backend expects OAuth2 form-encoded body
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
        signal: controller.signal,
      });
    } catch (err: any) {
      clearTimeout(timeout);
      if (err.name === 'AbortError') {
        throw new Error('Cannot reach server. Check your network or update the server IP.');
      }
      throw new Error('Network error. Make sure the backend is running.');
    }
    clearTimeout(timeout);

    let data: any;
    try {
      data = await response.json();
    } catch {
      throw new Error(`Server error: ${response.status}`);
    }

    if (!response.ok) {
      const detail = data?.detail;
      const message = Array.isArray(detail)
        ? detail.map((d: any) => d.msg ?? d).join(', ')
        : detail || 'Login failed';
      throw new Error(message);
    }

    // Save JWT token for future requests
    await AsyncStorage.setItem('authToken', data.access_token);
    return data;
  }

  async logout() {
    await AsyncStorage.removeItem('authToken');
  }

  async isAuthenticated(): Promise<boolean> {
    return !!(await this.getAuthToken());
  }

  // ── User / Profile ─────────────────────────────────────────

  async getCurrentUser() {
    return this.request('/auth/me');
  }

  async getProfile() {
    return this.request('/users/profile');
  }

  async updateProfile(data: {
    name?: string;
    age?: number;
    height?: number;
    weight?: number;
    profile_image?: string;
  }) {
    return this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // ── Attendance ─────────────────────────────────────────────

  async checkIn(qrCode: string, gymId: number) {
    return this.request('/attendance/checkin', {
      method: 'POST',
      body: JSON.stringify({ qr_code: qrCode, gym_id: gymId }),
    });
  }

  async getMyAttendanceStatus() {
    return this.request('/attendance/my-status');
  }

  async getAttendanceHistory(limit = 30) {
    return this.request(`/attendance/history?limit=${limit}`);
  }

  // ── Subscriptions ──────────────────────────────────────────

  async getMyActiveSubscription() {
    try {
      return await this.request('/subscriptions/my-active');
    } catch (error: any) {
      // 404 just means no subscription — not an error
      if (error.message?.includes('404') || error.message?.includes('No active subscription')) {
        return null;
      }
      throw error;
    }
  }

  async getAllGyms() {
    return this.request('/gyms');
  }

  async createSubscription(data: {
    gym_id: number;
    plan_name: string;
    duration_days: number;
    price: number;
  }) {
    return this.request('/subscriptions/create', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ── Workouts ───────────────────────────────────────────────

  async getWorkouts(limit = 50) {
    return this.request(`/workouts?limit=${limit}`);
  }

  async createWorkout(data: {
    exercise_name: string;
    sets?: number;
    reps?: number;
    duration_minutes?: number;
    calories_burned?: number;
  }) {
    return this.request('/workouts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateWorkout(
    workoutId: number,
    data: {
      exercise_name: string;
      sets?: number;
      reps?: number;
      duration_minutes?: number;
      calories_burned?: number;
    }
  ) {
    return this.request(`/workouts/${workoutId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteWorkout(workoutId: number) {
    return this.request(`/workouts/${workoutId}`, { method: 'DELETE' });
  }

  // ── Articles ───────────────────────────────────────────────

  async getArticles(limit = 20) {
    return this.request(`/articles?limit=${limit}`);
  }

  async getArticleDetail(articleId: number) {
    return this.request(`/articles/${articleId}`);
  }

  async changePassword(data: { current_password: string; new_password: string }) {
    return this.request('/users/change-password', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // ── Leaderboard ────────────────────────────────────────────

  async getLeaderboard(limit = 20) {
    return this.request(`/leaderboard?limit=${limit}`);
  }
}

export default ApiService.getInstance();

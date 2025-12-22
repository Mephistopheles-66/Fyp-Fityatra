import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Use localhost for web, network IP for iOS/Android
const API_BASE_URL = Platform.OS === 'web' 
  ? 'http://localhost:8000' 
  : 'http://100.64.205.219:8000';

class ApiService {
  private static instance: ApiService;

  private constructor() {}

  public static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  async testConnection() {
    try {
      console.log('Testing connection to:', `${API_BASE_URL}/health`);
      const response = await fetch(`${API_BASE_URL}/health`);
      const data = await response.json();
      console.log('Connection test result:', data);
      return data;
    } catch (error) {
      console.error('Connection test failed:', error);
      throw error;
    }
  }

  private async getAuthToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('authToken');
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  private async getAuthHeaders() {
    const token = await this.getAuthToken();
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  // Authentication
  async signup(userData: {username: string, email: string, password: string, role?: string}) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: userData.username,  // Map username to name for backend
          email: userData.email,
          password: userData.password,
          role: userData.role || 'user'
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Signup failed');
      }

      return data;
    } catch (error) {
      console.error('Signup error:', error);
      throw error;
    }
  }

  async login(email: string, password: string) {
    try {
      console.log('Attempting login to:', `${API_BASE_URL}/auth/token`);
      console.log('Platform:', Platform.OS);
      
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);
      
      console.log('Form data:', formData.toString());
      console.log('Sending login request...');
      
      const response = await fetch(`${API_BASE_URL}/auth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      let data;
      try {
        data = await response.json();
        console.log('Response data:', JSON.stringify(data, null, 2));
      } catch (jsonError) {
        console.error('JSON parse error:', jsonError);
        throw new Error(`Server error: ${response.status} ${response.statusText}`);
      }
      
      if (!response.ok) {
        console.error('Login failed with status:', response.status);
        console.error('Error data:', JSON.stringify(data, null, 2));
        
        // Handle different error formats
        let errorMessage = `Login failed: ${response.status} ${response.statusText}`;
        
        if (data.detail) {
          if (Array.isArray(data.detail)) {
            // FastAPI validation errors
            errorMessage = data.detail.map((err: any) => `${err.loc?.join('.')}: ${err.msg}`).join(', ');
          } else if (typeof data.detail === 'string') {
            errorMessage = data.detail;
          }
        } else if (data.message) {
          errorMessage = data.message;
        }
        
        throw new Error(errorMessage);
      }

      // Store token
      await AsyncStorage.setItem('authToken', data.access_token);
      console.log('Login successful, token stored');
      
      return data;
    } catch (error) {
      console.error('Login error:', error);
      // Ensure error message is a string
      const errorMessage = error instanceof Error 
        ? error.message 
        : `Network error: ${String(error)}`;
      throw new Error(errorMessage);
    }
  }

  async logout() {
    try {
      await AsyncStorage.removeItem('authToken');
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  async getCurrentUser() {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers,
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to get user info');
      }

      return data;
    } catch (error) {
      console.error('Get current user error:', error);
      throw error;
    }
  }

  // Attendance
  async checkIn(qrCode: string, gymId: number) {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/attendance/checkin`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          qr_code: qrCode,
          gym_id: gymId,
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Check-in failed');
      }

      return data;
    } catch (error) {
      console.error('Check-in error:', error);
      throw error;
    }
  }

  async getMyAttendanceStatus() {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/attendance/my-status`, {
        headers,
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to get attendance status');
      }

      return data;
    } catch (error) {
      console.error('Get attendance status error:', error);
      throw error;
    }
  }

  async getAttendanceHistory(limit: number = 30) {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/attendance/history?limit=${limit}`, {
        headers,
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to get attendance history');
      }

      return data;
    } catch (error) {
      console.error('Get attendance history error:', error);
      throw error;
    }
  }

  // Subscriptions
  async getMyActiveSubscription() {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/subscriptions/my-active`, {
        headers,
      });

      const data = await response.json();
      
      if (!response.ok) {
        if (response.status === 404) {
          return null; // No active subscription
        }
        throw new Error(data.detail || 'Failed to get active subscription');
      }

      return data;
    } catch (error) {
      console.error('Get active subscription error:', error);
      throw error;
    }
  }

  async getAllGyms() {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/gyms`, {
        headers,
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to get gyms');
      }

      return data;
    } catch (error) {
      console.error('Get gyms error:', error);
      throw error;
    }
  }

  async createSubscription(subscriptionData: {
    gym_id: number;
    subscription_type: string;
    duration_days: number;
    price: number;
  }) {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/subscriptions/create`, {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(subscriptionData),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to create subscription');
      }

      return data;
    } catch (error) {
      console.error('Create subscription error:', error);
      throw error;
    }
  }

  async isAuthenticated(): Promise<boolean> {
    const token = await this.getAuthToken();
    return !!token;
  }
}

export default ApiService.getInstance();
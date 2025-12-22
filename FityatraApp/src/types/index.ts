// Common types used across the FitYatra mobile application

export interface User {
  id: number;
  username: string;
  email: string;
  role: string;
}

export interface AttendanceStatus {
  today_status: 'present' | 'absent';
  total_visits: number;
  current_streak: number;
  last_checkin: string | null;
  date: string;
}

export interface Gym {
  id: number;
  name: string;
  location: string;
  qr_code: string;
  is_active: boolean;
}

export interface LoginFormData {
  username: string;
  password: string;
}

export interface SignupFormData {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
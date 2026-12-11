import { apiRequest } from './api';
import type { SessionResponse } from '../types/dashboard';

export interface RegisterPayload {
  restaurantName: string;
  ownerName: string;
  email: string;
  mobile?: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export interface LoginPayload {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export const authService = {
  register(payload: RegisterPayload) {
    return apiRequest<SessionResponse & { message: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: LoginPayload) {
    return apiRequest<SessionResponse & { message: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return apiRequest<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    });
  },

  getSession() {
    return apiRequest<SessionResponse>('/api/auth/me');
  },
};

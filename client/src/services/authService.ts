import { apiRequest, clearStoredSessionToken, setStoredSessionToken } from './api';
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
  async register(payload: RegisterPayload) {
    const res = await apiRequest<SessionResponse & { message: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.token) {
      setStoredSessionToken(res.token, true);
    }
    return res;
  },

  async login(payload: LoginPayload) {
    const res = await apiRequest<SessionResponse & { message: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.token) {
      setStoredSessionToken(res.token, payload.rememberMe);
    }
    return res;
  },

  async logout() {
    try {
      return await apiRequest<{ message: string }>('/api/auth/logout', {
        method: 'POST',
      });
    } finally {
      clearStoredSessionToken();
    }
  },

  getSession() {
    return apiRequest<SessionResponse>('/api/auth/me');
  },
};

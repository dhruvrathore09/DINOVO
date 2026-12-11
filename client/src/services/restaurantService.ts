import { apiRequest } from './api';
import type {
  DashboardOverview,
  OrderingMode,
  Owner,
  Restaurant,
  RestaurantStatus,
} from '../types/dashboard';

export interface UpdateProfilePayload {
  name?: string;
  description?: string | null;
  story?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  openingHours?: Record<string, string> | null;
  socialLinks?: Record<string, string> | null;
  status?: Extract<RestaurantStatus, 'DRAFT' | 'ACTIVE'>;
}

export interface UpdateAccountPayload {
  name?: string;
  email?: string;
  mobile?: string | null;
  currentPassword?: string;
  newPassword?: string;
}

export const restaurantService = {
  getOverview() {
    return apiRequest<DashboardOverview>('/api/dashboard/overview');
  },

  updateProfile(payload: UpdateProfilePayload) {
    return apiRequest<{ message: string; restaurant: Restaurant }>(
      '/api/dashboard/restaurant/profile',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  updateOrderingMode(orderingMode: OrderingMode) {
    return apiRequest<{ message: string; restaurant: Restaurant }>(
      '/api/dashboard/restaurant/ordering-mode',
      {
        method: 'PATCH',
        body: JSON.stringify({ orderingMode }),
      }
    );
  },

  updateAccount(payload: UpdateAccountPayload) {
    return apiRequest<{ message: string; owner: Owner }>('/api/dashboard/account', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};

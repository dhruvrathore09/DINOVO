import { apiRequest } from './api';

export interface CategoryRecord {
  id: string;
  name: string;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
  _count?: { items: number };
}

export interface MenuItemRecord {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  isVeg: boolean;
  isAvailable: boolean;
  isRecommended: boolean;
  displayOrder: number;
  category?: { id: string; name: string };
}

export const menuService = {
  listCategories() {
    return apiRequest<{ categories: CategoryRecord[] }>('/api/dashboard/categories');
  },
  createCategory(payload: {
    name: string;
    description?: string | null;
    displayOrder?: number;
    isActive?: boolean;
  }) {
    return apiRequest<{ message: string; category: CategoryRecord }>('/api/dashboard/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateCategory(
    id: string,
    payload: Partial<{
      name: string;
      description: string | null;
      displayOrder: number;
      isActive: boolean;
    }>
  ) {
    return apiRequest<{ message: string; category: CategoryRecord }>(
      `/api/dashboard/categories/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },
  deleteCategory(id: string) {
    return apiRequest<{ message: string }>(`/api/dashboard/categories/${id}`, {
      method: 'DELETE',
    });
  },

  listMenuItems() {
    return apiRequest<{ items: MenuItemRecord[] }>('/api/dashboard/menu-items');
  },
  createMenuItem(payload: {
    categoryId: string;
    name: string;
    description?: string | null;
    price: number;
    imageUrl?: string | null;
    isVeg: boolean;
    isAvailable: boolean;
    isRecommended: boolean;
  }) {
    return apiRequest<{ message: string; item: MenuItemRecord }>('/api/dashboard/menu-items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateMenuItem(
    id: string,
    payload: Partial<{
      categoryId: string;
      name: string;
      description: string | null;
      price: number;
      imageUrl: string | null;
      isVeg: boolean;
      isAvailable: boolean;
      isRecommended: boolean;
    }>
  ) {
    return apiRequest<{ message: string; item: MenuItemRecord }>(
      `/api/dashboard/menu-items/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },
  deleteMenuItem(id: string) {
    return apiRequest<{ message: string }>(`/api/dashboard/menu-items/${id}`, {
      method: 'DELETE',
    });
  },
};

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

  clearWholeMenu() {
    return apiRequest<{
      message: string;
      deletedCategories: number;
      deletedItems: number;
    }>('/api/dashboard/menu', {
      method: 'DELETE',
    });
  },

  aiExtractMenu(payload: {
    imageBase64?: string;
    mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
    rawText?: string;
  }) {
    return apiRequest<{
      source: 'gemini-flash' | 'ocr-parser' | 'smart-text-parser';
      model: string;
      categories: Array<{
        name: string;
        items: Array<{
          name: string;
          description: string | null;
          price: number;
          isVeg: boolean;
        }>;
      }>;
    }>('/api/dashboard/menu/ai-extract', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  aiImportMenu(
    categories: Array<{
      name: string;
      items: Array<{
        name: string;
        description: string | null;
        price: number;
        isVeg: boolean;
      }>;
    }>
  ) {
    return apiRequest<{
      message: string;
      categoriesCreated: number;
      itemsCreated: number;
      skippedDuplicates: number;
    }>('/api/dashboard/menu/ai-import', {
      method: 'POST',
      body: JSON.stringify({ categories }),
    });
  },
};

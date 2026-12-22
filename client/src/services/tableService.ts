import { apiRequest, getStoredSessionToken, resolveApiUrl } from './api';
import type { OrderingMode } from '../types/dashboard';

export interface TableQrRecord {
  id: string;
  tableName: string;
  capacity: number;
  status: 'AVAILABLE' | 'OCCUPIED';
  isActive: boolean;
  createdAt: string;
  qrStatus: 'ACTIVE' | 'INACTIVE';
  qrCreatedAt: string | null;
  qrUrl: string | null;
}

export interface TablesListResponse {
  restaurant: {
    name: string;
    slug: string;
    generalQrEnabled: boolean;
    orderingMode: OrderingMode;
    generalQrUrl: string;
  };
  planTier?: 'FREE' | 'PRO';
  maxTables?: number | null;
  tables: TableQrRecord[];
}

async function downloadProtectedFile(path: string, filename: string) {
  const headers = new Headers();
  const token = getStoredSessionToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(resolveApiUrl(path), { credentials: 'include', headers });
  if (!res.ok) {
    throw new Error('Failed to download file.');
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

export const tableService = {
  listTables() {
    return apiRequest<TablesListResponse>('/api/dashboard/tables');
  },
  createTable(payload: { tableName: string; capacity: number }) {
    return apiRequest<{ message: string; table: TableQrRecord }>('/api/dashboard/tables', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateTable(
    id: string,
    payload: Partial<{ tableName: string; capacity: number; status: 'AVAILABLE' | 'OCCUPIED' }>
  ) {
    return apiRequest<{ message: string; table: TableQrRecord }>(`/api/dashboard/tables/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deactivateTable(id: string) {
    return apiRequest<{ message: string }>(`/api/dashboard/tables/${id}`, {
      method: 'DELETE',
    });
  },
  regenerateQr(id: string) {
    return apiRequest<{ message: string; table: TableQrRecord }>(
      `/api/dashboard/tables/${id}/regenerate-qr`,
      {
        method: 'POST',
      }
    );
  },
  toggleGeneralQr(generalQrEnabled: boolean) {
    return apiRequest<{ message: string; restaurant: { generalQrEnabled: boolean } }>(
      '/api/dashboard/tables/general-qr',
      {
        method: 'PATCH',
        body: JSON.stringify({ generalQrEnabled }),
      }
    );
  },
  downloadTablePng(id: string, tableName: string) {
    const safe = tableName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return downloadProtectedFile(`/api/dashboard/tables/${id}/qr.png`, `${safe}-qr.png`);
  },
  downloadGeneralPng(slug: string) {
    return downloadProtectedFile('/api/dashboard/tables/general-qr.png', `${slug}-general-qr.png`);
  },
  downloadAllPdf(slug: string) {
    return downloadProtectedFile('/api/dashboard/tables/qr-pdf', `${slug}-qr-codes.pdf`);
  },
};

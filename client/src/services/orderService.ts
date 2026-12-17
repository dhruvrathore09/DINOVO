import { apiRequest } from './api';

export interface WaiterCallRecord {
  id: string;
  tableId: string | null;
  tableNameSnapshot: string | null;
  status: 'PENDING' | 'ACKNOWLEDGED' | 'RESOLVED';
  note: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export type OrderStatusType =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELLED';

export interface DashboardOrderRecord {
  id: string;
  orderRef: string;
  tableNameSnapshot: string | null;
  status: OrderStatusType;
  paymentMethod: string;
  subtotal: number;
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    itemNameSnapshot: string;
    unitPriceSnapshot: number;
    quantity: number;
    lineTotal: number;
    isVegSnapshot: boolean;
  }>;
}

export const orderService = {
  listWaiterCalls() {
    return apiRequest<{ waiterCalls: WaiterCallRecord[] }>('/api/dashboard/waiter-calls');
  },
  updateWaiterCallStatus(id: string, status: 'ACKNOWLEDGED' | 'RESOLVED') {
    return apiRequest<{ message: string; waiterCall: WaiterCallRecord }>(
      `/api/dashboard/waiter-calls/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
  },
  listOrders(since?: string) {
    const query = since ? `?since=${encodeURIComponent(since)}` : '';
    return apiRequest<{ orders: DashboardOrderRecord[] }>(`/api/dashboard/orders${query}`);
  },
  updateOrderStatus(id: string, status: OrderStatusType) {
    return apiRequest<{ message: string; order: DashboardOrderRecord }>(
      `/api/dashboard/orders/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
  },
};

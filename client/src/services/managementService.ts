import { apiRequest } from './api';

export interface StaffPermissions {
  manageMenu: boolean;
  manageTables: boolean;
  verifyLoyalty: boolean;
  manageOrders: boolean;
  viewAnalytics: boolean;
  manageStaff: boolean;
  manageSettings: boolean;
}

export type StaffRole = 'MANAGER' | 'CASHIER' | 'RESTAURANT_STAFF';

export interface StaffMember {
  id: string;
  restaurantId: string;
  name: string;
  email: string | null;
  mobile: string | null;
  role: StaffRole;
  permissions: StaffPermissions;
  isActive: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OfferRecord {
  id: string;
  restaurantId: string;
  title: string;
  description: string | null;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  couponCode: string | null;
  minOrderAmount: number;
  maxDiscount: number | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  usageCount: number;
  createdAt: string;
}

export interface RestaurantSettingsRecord {
  id: string;
  restaurantId: string;
  themePreset: 'dinovo-navy' | 'warm-espresso' | 'fresh-herbs' | 'royal-plum';
  primaryColor: string;
  accentColor: string;
  fontPreference: 'modern' | 'classic' | 'compact';
  showFoodImages: boolean;
  allowPayAtCounter: boolean;
  allowOnlinePayment: boolean;
  upiId: string | null;
  paymentNote: string | null;
  notifyOnOrder: boolean;
  notifyOnWaiterCall: boolean;
  notifyOnReview: boolean;
  notifyLowRatingAlert: boolean;
  taxEnabled: boolean;
  taxLabel: string;
  taxRate: number;
  gstNumber: string | null;
  invoiceFooter: string | null;
  qrShowRestaurantName: boolean;
  qrShowTableName: boolean;
  qrFooterText: string;
  qrPrintSize: 'SMALL' | 'MEDIUM' | 'LARGE';
  subscriptionPlan: 'FREE_TRIAL' | 'BASIC' | 'PREMIUM';
  subscriptionStatus: 'ACTIVE' | 'TRIALING' | 'PAST_DUE' | 'CANCELLED';
  billingCycle: 'MONTHLY' | 'ANNUAL';
  renewalDate: string | null;
}

export interface BillingRecordItem {
  id: string;
  plan: 'FREE_TRIAL' | 'BASIC' | 'PREMIUM';
  description: string;
  amountLabel: string;
  status: string;
  recordedAt: string;
}

export interface SupportTicketItem {
  id: string;
  subject: string;
  category: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface SettingsBundleResponse {
  settings: RestaurantSettingsRecord;
  offers: OfferRecord[];
  billingRecords: BillingRecordItem[];
  supportTickets: SupportTicketItem[];
}

export const managementService = {
  getStaff() {
    return apiRequest<{
      staff: StaffMember[];
      defaultPermissionsByRole: Record<StaffRole, StaffPermissions>;
    }>('/api/dashboard/staff');
  },

  createStaff(payload: {
    name: string;
    email?: string | null;
    mobile?: string | null;
    role: StaffRole;
    permissions: StaffPermissions;
    isActive: boolean;
    notes?: string | null;
  }) {
    return apiRequest<{ message: string; member: StaffMember }>('/api/dashboard/staff', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateStaff(
    id: string,
    payload: Partial<{
      name: string;
      email: string | null;
      mobile: string | null;
      role: StaffRole;
      permissions: StaffPermissions;
      isActive: boolean;
      notes: string | null;
    }>
  ) {
    return apiRequest<{ message: string; member: StaffMember }>(`/api/dashboard/staff/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteStaff(id: string) {
    return apiRequest<{ message: string }>(`/api/dashboard/staff/${id}`, {
      method: 'DELETE',
    });
  },

  getSettingsBundle() {
    return apiRequest<SettingsBundleResponse>('/api/dashboard/settings/bundle');
  },

  createOffer(payload: {
    title: string;
    description?: string | null;
    discountType: 'PERCENTAGE' | 'FIXED';
    discountValue: number;
    couponCode?: string | null;
    minOrderAmount?: number;
    maxDiscount?: number | null;
    startsAt?: string | null;
    endsAt?: string | null;
    isActive?: boolean;
  }) {
    return apiRequest<{ message: string; offer: OfferRecord }>('/api/dashboard/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateOffer(
    id: string,
    payload: Partial<{
      title: string;
      description: string | null;
      discountType: 'PERCENTAGE' | 'FIXED';
      discountValue: number;
      couponCode: string | null;
      minOrderAmount: number;
      maxDiscount: number | null;
      startsAt: string | null;
      endsAt: string | null;
      isActive: boolean;
    }>
  ) {
    return apiRequest<{ message: string; offer: OfferRecord }>(`/api/dashboard/offers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteOffer(id: string) {
    return apiRequest<{ message: string }>(`/api/dashboard/offers/${id}`, {
      method: 'DELETE',
    });
  },

  updateTheme(payload: {
    themePreset: 'dinovo-navy' | 'warm-espresso' | 'fresh-herbs' | 'royal-plum';
    primaryColor: string;
    accentColor: string;
    fontPreference: 'modern' | 'classic' | 'compact';
    showFoodImages: boolean;
  }) {
    return apiRequest<{ message: string; settings: RestaurantSettingsRecord }>(
      '/api/dashboard/settings/theme',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  updatePayments(payload: {
    allowPayAtCounter: boolean;
    allowOnlinePayment: boolean;
    upiId?: string | null;
    paymentNote?: string | null;
  }) {
    return apiRequest<{ message: string; settings: RestaurantSettingsRecord }>(
      '/api/dashboard/settings/payments',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  updateNotifications(payload: {
    notifyOnOrder: boolean;
    notifyOnWaiterCall: boolean;
    notifyOnReview: boolean;
    notifyLowRatingAlert: boolean;
  }) {
    return apiRequest<{ message: string; settings: RestaurantSettingsRecord }>(
      '/api/dashboard/settings/notifications',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  updateTax(payload: {
    taxEnabled: boolean;
    taxLabel: string;
    taxRate: number;
    gstNumber?: string | null;
    invoiceFooter?: string | null;
  }) {
    return apiRequest<{ message: string; settings: RestaurantSettingsRecord }>(
      '/api/dashboard/settings/tax',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  updateQrSettings(payload: {
    qrShowRestaurantName: boolean;
    qrShowTableName: boolean;
    qrFooterText: string;
    qrPrintSize: 'SMALL' | 'MEDIUM' | 'LARGE';
  }) {
    return apiRequest<{ message: string; settings: RestaurantSettingsRecord }>(
      '/api/dashboard/settings/qr',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  updateSubscription(payload: {
    subscriptionPlan: 'FREE_TRIAL' | 'BASIC' | 'PREMIUM';
    billingCycle: 'MONTHLY' | 'ANNUAL';
  }) {
    return apiRequest<{
      message: string;
      settings: RestaurantSettingsRecord;
      billingRecord: BillingRecordItem;
    }>('/api/dashboard/settings/subscription', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getProPaymentStatus() {
    return apiRequest<{ latestRequest: BillingRecordItem | null }>(
      '/api/dashboard/billing/pro-status'
    );
  },

  proCheckout(payload: {
    billingCycle: 'MONTHLY' | 'ANNUAL';
    utrNumber: string;
    payerUpiId?: string | null;
    billingName: string;
    gstin?: string | null;
  }) {
    return apiRequest<{
      pendingVerification: boolean;
      message: string;
      settings: RestaurantSettingsRecord;
      billingRecord: BillingRecordItem;
    }>('/api/dashboard/billing/pro-checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listAdminProRequests() {
    return apiRequest<{
      requests: Array<
        BillingRecordItem & {
          restaurant: {
            id: string;
            name: string;
            slug: string;
            owner: { name: string; email: string };
            settings: { subscriptionPlan: string; subscriptionStatus: string } | null;
          };
        }
      >;
    }>('/api/dashboard/admin/pro-requests');
  },

  decideAdminProRequest(id: string, payload: { action: 'APPROVE' | 'REJECT'; note?: string | null }) {
    return apiRequest<{ message: string; billingRecord: BillingRecordItem }>(
      `/api/dashboard/admin/pro-requests/${id}/decision`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  submitSupportTicket(payload: {
    subject: string;
    category: 'MENU_QR' | 'ORDERING' | 'OFFLINE' | 'LOYALTY' | 'BILLING' | 'OTHER';
    message: string;
  }) {
    return apiRequest<{ message: string; ticket: SupportTicketItem }>(
      '/api/dashboard/support/tickets',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },
};

import { apiRequest } from './api';
import type { OrderingMode } from '../types/dashboard';

export interface PublicMenuResponse {
  restaurant: {
    name: string;
    slug: string;
    description: string | null;
    story: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    openingHours: Record<string, string> | null;
    socialLinks: Record<string, string> | null;
    orderingMode: OrderingMode;
    generalQrEnabled: boolean;
    menuVersion: number;
    lastMenuUpdatedAt: string;
    averageRating: number | null;
    reviewCount: number;
    theme?: {
      themePreset: string;
      primaryColor: string;
      accentColor: string;
      fontPreference: 'modern' | 'classic' | 'compact' | string;
      showFoodImages: boolean;
    };
    paymentOptions?: {
      allowPayAtCounter: boolean;
      allowOnlinePayment: boolean;
      upiId: string | null;
      paymentNote: string | null;
    };
    taxConfig?: {
      taxEnabled: boolean;
      taxLabel: string;
      taxRate: number;
    };
  };
  activeOffers?: Array<{
    id: string;
    title: string;
    description: string | null;
    discountType: 'PERCENTAGE' | 'FIXED';
    discountValue: number;
    couponCode: string | null;
    minOrderAmount: number;
    maxDiscount: number | null;
    endsAt: string | null;
  }>;
  tableSession:
    | { identified: true; tableName: string }
    | { identified: false; reason: string }
    | null;
  categories: Array<{
    id: string;
    name: string;
    description: string | null;
    items: Array<{
      id: string;
      name: string;
      description: string | null;
      price: number;
      imageUrl: string | null;
      isVeg: boolean;
      isAvailable: boolean;
      isRecommended: boolean;
    }>;
  }>;
}

export interface ConfirmedOrderResult {
  orderRef: string;
  status: string;
  paymentMethod: string;
  tableName: string | null;
  subtotal: number;
  discountAmount?: number;
  taxAmount?: number;
  totalAmount: number;
  couponCode?: string | null;
  createdAt: string;
  items: Array<{
    name: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    isVeg: boolean;
  }>;
}

export interface PublicReviewRecord {
  id: string;
  reviewerName: string;
  rating: number;
  comment: string | null;
  ownerReply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

export interface CustomerLoyaltyPortal {
  restaurantName: string;
  orderingMode: OrderingMode;
  loyaltyEnabled: boolean;
  config: {
    pointsPerVisit: number;
    pointsPerHundred: number;
    minQualifyingSpend: number;
    streakBonusPoints: number;
  };
  customer: {
    guestToken: string;
    guestCode: string;
    name: string | null;
    mobile: string | null;
    mobileVerified: boolean;
    loyaltyPoints: number;
    currentStreak: number;
    longestStreak: number;
    totalVisits: number;
  };
  milestones: Array<{
    id: string;
    title: string;
    description: string | null;
    pointsRequired: number;
    rewardValue: string;
  }>;
  transactions: Array<{
    id: string;
    type: string;
    pointsDelta: number;
    description: string;
    createdAt: string;
  }>;
  redemptions: Array<{
    id: string;
    redemptionCode: string;
    pointsSpent: number;
    status: 'ISSUED' | 'REDEEMED';
    createdAt: string;
    milestone: { title: string; rewardValue: string };
  }>;
}

export const publicMenuService = {
  getMenu(slug: string, tableToken?: string | null) {
    const query = tableToken ? `?table=${encodeURIComponent(tableToken)}` : '';
    return apiRequest<PublicMenuResponse>(`/api/public/menu/${encodeURIComponent(slug)}${query}`);
  },

  callWaiter(slug: string, payload: { tableToken?: string | null; note?: string | null }) {
    return apiRequest<{
      duplicateCooldown: boolean;
      message: string;
      waiterCall: { id: string; tableName: string | null; status: string; createdAt: string };
    }>(`/api/public/menu/${encodeURIComponent(slug)}/call-waiter`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  placeOrder(
    slug: string,
    payload: {
      tableToken?: string | null;
      guestToken?: string | null;
      couponCode?: string | null;
      paymentMethod: 'PAY_AT_COUNTER' | 'ONLINE';
      notes?: string | null;
      items: Array<{ menuItemId: string; quantity: number }>;
    }
  ) {
    return apiRequest<{ message: string; order: ConfirmedOrderResult }>(
      `/api/public/menu/${encodeURIComponent(slug)}/orders`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  validateCoupon(
    slug: string,
    payload: { couponCode: string; items: Array<{ menuItemId: string; quantity: number }> }
  ) {
    return apiRequest<{
      message: string;
      preview: {
        couponCode: string;
        offerTitle: string;
        subtotal: number;
        discountAmount: number;
        taxEnabled: boolean;
        taxLabel: string;
        taxAmount: number;
        totalAmount: number;
      };
    }>(`/api/public/menu/${encodeURIComponent(slug)}/validate-coupon`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getReviews(slug: string) {
    return apiRequest<{
      averageRating: number | null;
      totalReviews: number;
      reviews: PublicReviewRecord[];
    }>(`/api/public/menu/${encodeURIComponent(slug)}/reviews`);
  },

  submitReview(
    slug: string,
    payload: {
      guestToken?: string | null;
      reviewerName?: string;
      rating: number;
      comment?: string | null;
    }
  ) {
    return apiRequest<{ message: string; review: PublicReviewRecord }>(
      `/api/public/menu/${encodeURIComponent(slug)}/reviews`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  getLoyaltyPortal(slug: string, guestToken?: string | null) {
    const q = guestToken ? `?guestToken=${encodeURIComponent(guestToken)}` : '';
    return apiRequest<CustomerLoyaltyPortal>(
      `/api/public/menu/${encodeURIComponent(slug)}/loyalty${q}`
    );
  },

  recoverLoyalty(slug: string, payload: { guestToken?: string; mobile: string; name?: string }) {
    return apiRequest<{ recovered: boolean; message: string; guestToken: string }>(
      `/api/public/menu/${encodeURIComponent(slug)}/loyalty/recover`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  redeemLoyalty(slug: string, payload: { guestToken: string; milestoneId: string }) {
    return apiRequest<{ message: string }>(
      `/api/public/menu/${encodeURIComponent(slug)}/loyalty/redeem`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },
};

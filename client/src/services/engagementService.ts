import { apiRequest } from './api';

export interface CustomerRecord {
  id: string;
  guestCode: string;
  name: string | null;
  mobile: string | null;
  mobileVerified: boolean;
  loyaltyPoints: number;
  currentStreak: number;
  longestStreak: number;
  totalVisits: number;
  totalSpend: number;
  lastQualifyingVisitDate: string | null;
  createdAt: string;
  orders: Array<{
    id: string;
    orderRef: string;
    totalAmount: number;
    status: string;
    createdAt: string;
  }>;
  loyaltyTx: Array<{
    id: string;
    type: string;
    pointsDelta: number;
    description: string;
    createdAt: string;
  }>;
}

export interface LoyaltyConfigRecord {
  isEnabled: boolean;
  pointsPerVisit: number;
  pointsPerHundred: number;
  minQualifyingSpend: number;
  streakBonusPoints: number;
}

export interface RewardMilestoneRecord {
  id: string;
  title: string;
  description: string | null;
  pointsRequired: number;
  rewardValue: string;
  isActive: boolean;
}

export interface RedemptionRecord {
  id: string;
  redemptionCode: string;
  pointsSpent: number;
  status: 'ISSUED' | 'REDEEMED';
  createdAt: string;
  redeemedAt: string | null;
  customer: { guestCode: string; name: string | null; mobile: string | null };
  milestone: { title: string; rewardValue: string };
}

export interface DashboardReviewRecord {
  id: string;
  reviewerName: string;
  rating: number;
  comment: string | null;
  ownerReply: string | null;
  repliedAt: string | null;
  createdAt: string;
  customer: { guestCode: string; totalVisits: number } | null;
}

export const engagementService = {
  getCustomersAndLoyalty() {
    return apiRequest<{
      config: LoyaltyConfigRecord;
      milestones: RewardMilestoneRecord[];
      redemptions: RedemptionRecord[];
      customers: CustomerRecord[];
      customerDirectoryLocked?: boolean;
      totalTrackedCustomers?: number;
    }>('/api/dashboard/customers');
  },

  updateLoyaltyConfig(payload: LoyaltyConfigRecord) {
    return apiRequest<{ message: string; config: LoyaltyConfigRecord }>(
      '/api/dashboard/loyalty/config',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  createMilestone(payload: {
    title: string;
    description?: string | null;
    pointsRequired: number;
    rewardValue: string;
    isActive?: boolean;
  }) {
    return apiRequest<{ message: string; milestone: RewardMilestoneRecord }>(
      '/api/dashboard/loyalty/milestones',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  updateMilestone(id: string, payload: Partial<RewardMilestoneRecord>) {
    return apiRequest<{ message: string; milestone: RewardMilestoneRecord }>(
      `/api/dashboard/loyalty/milestones/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },

  deleteMilestone(id: string) {
    return apiRequest<{ message: string }>(`/api/dashboard/loyalty/milestones/${id}`, {
      method: 'DELETE',
    });
  },

  verifyManualVisit(payload: {
    customerIdentifier: string;
    spendAmount: number;
    note?: string | null;
  }) {
    return apiRequest<{ message: string }>('/api/dashboard/loyalty/verify-visit', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  markRedemptionRedeemed(id: string) {
    return apiRequest<{ message: string }>(`/api/dashboard/loyalty/redemptions/${id}/redeem`, {
      method: 'PATCH',
    });
  },

  getReviews() {
    return apiRequest<{
      averageRating: number | null;
      totalReviews: number;
      reviews: DashboardReviewRecord[];
    }>('/api/dashboard/reviews');
  },

  replyToReview(id: string, ownerReply: string) {
    return apiRequest<{ message: string; review: DashboardReviewRecord }>(
      `/api/dashboard/reviews/${id}/reply`,
      {
        method: 'PATCH',
        body: JSON.stringify({ ownerReply }),
      }
    );
  },
};

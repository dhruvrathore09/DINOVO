import { apiRequest } from './api';
import type { OrderingMode } from '../types/dashboard';

export interface GroundedInsight {
  id: string;
  category: 'MENU' | 'FEEDBACK' | 'LOYALTY' | 'SALES' | 'MODE_NOTICE';
  severity: 'positive' | 'info' | 'attention';
  title: string;
  detail: string;
}

export interface AnalyticsResponse {
  restaurant: {
    name: string;
    slug: string;
    orderingMode: OrderingMode;
    totalMenuItems: number;
    activeCategories: number;
    totalTables: number;
    activeTables: number;
  };
  periodDays: 7 | 30 | 90;
  menuInsights: {
    vegCount: number;
    nonVegCount: number;
    unavailableCount: number;
    unavailableItems: Array<{ id: string; name: string }>;
    categoryBreakdown: Array<{
      categoryName: string;
      itemCount: number;
      availableCount: number;
      avgPrice: number;
    }>;
  };
  engagementInsights: {
    totalReviews: number;
    averageRating: number | null;
    ratingCounts: Array<{ stars: number; count: number }>;
    totalCustomers: number;
    repeatCustomers: number;
    verifiedVisitsTotal: number;
    pendingWaiterCalls: number;
    totalWaiterCalls: number;
  };
  orderAnalytics:
    | {
        available: true;
        totalOrders: number;
        cancelledOrders: number;
        totalRevenue: number;
        averageOrderValue: number;
        previousPeriodOrders: number;
        previousPeriodRevenue: number;
        revenueGrowthPct: number | null;
        dailySeries: Array<{ date: string; orders: number; revenue: number }>;
        bestSellingItems: Array<{ name: string; quantity: number; revenue: number }>;
        leastSellingItems: Array<{ name: string; quantity: number; revenue: number }>;
        popularCategories: Array<{ categoryName: string; quantity: number; revenue: number }>;
        hourlyDistribution: Array<{ hour: number; orders: number }>;
        frequentCombos: Array<{ pair: string; count: number }>;
      }
    | {
        available: false;
        reason: string;
      };
  insights: GroundedInsight[];
}

export interface AiSummaryResponse {
  source: 'gemini' | 'grounded-analytics';
  model: string;
  summary: string;
  recommendations: string[];
}

export const analyticsService = {
  getAnalytics(days: 7 | 30 | 90 = 30) {
    return apiRequest<AnalyticsResponse>(`/api/dashboard/analytics?days=${days}`);
  },

  generateAiSummary(days: 7 | 30 | 90 = 30) {
    return apiRequest<AiSummaryResponse>('/api/dashboard/analytics/ai-summary', {
      method: 'POST',
      body: JSON.stringify({ days }),
    });
  },
};

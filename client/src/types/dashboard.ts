export type RestaurantStatus = 'DRAFT' | 'ACTIVE' | 'SUSPENDED';
export type OrderingMode = 'MANUAL' | 'ONLINE';

export interface Owner {
  id: string;
  name: string;
  email: string;
  mobile: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Restaurant {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string | null;
  story: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  openingHours: Record<string, string> | null;
  socialLinks: Record<string, string> | null;
  status: RestaurantStatus;
  orderingMode: OrderingMode;
  subscriptionPlan?: 'FREE_TRIAL' | 'BASIC' | 'PREMIUM';
  subscriptionStatus?: string;
  planTier?: 'FREE' | 'PRO';
  createdAt: string;
  updatedAt: string;
}

export interface OverviewMetric {
  value: string | number | null;
  displayText: string;
  available: boolean;
  reason?: string;
}

export interface DashboardOverview {
  restaurant: Restaurant;
  pendingWaiterCalls?: number;
  metrics: {
    totalOrders: OverviewMetric;
    todayOrders: OverviewMetric;
    totalRevenue: OverviewMetric;
    todayRevenue: OverviewMetric;
    totalCustomers: OverviewMetric;
    activeTables: OverviewMetric;
  };
  recentActivity: Array<{ id: string; summary: string; timestamp: string }>;
  popularItems: Array<{ id: string; name: string; count: number }>;
  dailyTrends?: Array<{ date: string; orders: number; revenue: number }>;
}

export interface SessionResponse {
  token?: string;
  owner: Owner;
  restaurant: Restaurant;
  restaurants: Restaurant[];
}

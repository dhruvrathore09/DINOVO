import type { Restaurant } from '../types/dashboard';

export type PlanTier = 'FREE' | 'PRO';

export const FREE_MAX_TABLES = 8;

export const PRO_PRICING = {
  MONTHLY: {
    cycle: 'MONTHLY' as const,
    amount: 499,
    label: '₹499',
    suffix: '/ month',
    description: 'Billed monthly · Cancel anytime',
  },
  ANNUAL: {
    cycle: 'ANNUAL' as const,
    amount: 4790,
    label: '₹4,790',
    suffix: '/ year',
    badge: 'Save 20%',
    description: '₹399/mo equivalent · Billed annually',
  },
} as const;

export const PRO_HIGHLIGHTS = [
  'Unlimited Table QRs across indoor, patio & rooftop zones',
  'Tax / GST invoice configuration & UPI checkout settings',
  'Full Customer Directory with repeat-visit & spend history',
  'AI Business Analytics (7d / 30d / 90d & peak-hour trends)',
  'On-demand Gemini AI Performance Brief & recommendations',
  'Notification preferences & priority restaurant support',
];

export function resolvePlanTier(restaurant?: Restaurant | null): PlanTier {
  if (!restaurant) return 'FREE';
  if (restaurant.planTier === 'PRO' || restaurant.planTier === 'FREE') {
    return restaurant.planTier;
  }
  return restaurant.subscriptionPlan === 'PREMIUM' ? 'PRO' : 'FREE';
}

export function isProRestaurant(restaurant?: Restaurant | null): boolean {
  return resolvePlanTier(restaurant) === 'PRO';
}

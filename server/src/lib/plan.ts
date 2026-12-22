import { prisma as defaultPrisma } from './prisma.js';
import { HttpError } from './httpError.js';

export type PlanTier = 'FREE' | 'PRO';

export const FREE_MAX_TABLES = 8;

export function resolvePlanTier(subscriptionPlan?: string | null): PlanTier {
  return subscriptionPlan === 'PREMIUM' ? 'PRO' : 'FREE';
}

export function attachRestaurantPlan<
  T extends {
    settings?: {
      subscriptionPlan?: string | null;
      subscriptionStatus?: string | null;
    } | null;
  }
>(restaurant: T) {
  const { settings, ...rest } = restaurant;
  const subscriptionPlan = settings?.subscriptionPlan ?? 'FREE_TRIAL';
  return {
    ...rest,
    subscriptionPlan,
    subscriptionStatus: settings?.subscriptionStatus ?? 'TRIALING',
    planTier: resolvePlanTier(subscriptionPlan),
  };
}

export async function getRestaurantPlan(
  restaurantId: string,
  db = defaultPrisma
): Promise<{
  subscriptionPlan: string;
  subscriptionStatus: string;
  planTier: PlanTier;
}> {
  if (!db.restaurantSettings?.findUnique) {
    return {
      subscriptionPlan: 'FREE_TRIAL',
      subscriptionStatus: 'TRIALING',
      planTier: 'FREE',
    };
  }

  const settings = await db.restaurantSettings.findUnique({
    where: { restaurantId },
    select: {
      subscriptionPlan: true,
      subscriptionStatus: true,
    },
  });

  const subscriptionPlan = settings?.subscriptionPlan ?? 'FREE_TRIAL';
  return {
    subscriptionPlan,
    subscriptionStatus: settings?.subscriptionStatus ?? 'TRIALING',
    planTier: resolvePlanTier(subscriptionPlan),
  };
}

export async function requireProPlan(
  restaurantId: string,
  featureLabel = 'This feature',
  db = defaultPrisma
) {
  const plan = await getRestaurantPlan(restaurantId, db);
  if (plan.planTier !== 'PRO') {
    throw new HttpError(
      403,
      `${featureLabel} requires the Dinovo Pro plan. Upgrade to Pro to unlock it.`
    );
  }
  return plan;
}

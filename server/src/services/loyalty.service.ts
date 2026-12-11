import crypto from 'node:crypto';
import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function daysBetweenUtc(a: Date, b: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((startOfUtcDay(b).getTime() - startOfUtcDay(a).getTime()) / msPerDay);
}

function generateGuestCode(): string {
  return `G-${crypto.randomInt(1000, 9999)}${crypto.randomBytes(1).toString('hex').toUpperCase()}`;
}

export async function ensureLoyaltyConfig(restaurantId: string, db = defaultPrisma) {
  const existing = await db.loyaltyConfig.findUnique({ where: { restaurantId } });
  if (existing) return existing;
  return db.loyaltyConfig.create({
    data: { restaurantId },
  });
}

export async function getOrCreateGuestCustomer(
  restaurantId: string,
  rawGuestToken?: string | null,
  db = defaultPrisma
) {
  if (rawGuestToken && rawGuestToken.trim().length > 0) {
    const existing = await db.customer.findFirst({
      where: { restaurantId, guestToken: rawGuestToken.trim() },
    });
    if (existing) return existing;
  }

  const guestToken = `dnv_g_${crypto.randomBytes(18).toString('base64url')}`;
  const guestCode = generateGuestCode();

  return db.customer.create({
    data: {
      restaurantId,
      guestToken,
      guestCode,
    },
  });
}

export async function getCustomerLoyaltyPortal(
  slug: string,
  rawGuestToken?: string | null,
  db = defaultPrisma
) {
  const restaurant = await db.restaurant.findUnique({
    where: { slug },
    select: { id: true, name: true, orderingMode: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  const config = await ensureLoyaltyConfig(restaurant.id, db);
  const customer = await getOrCreateGuestCustomer(restaurant.id, rawGuestToken, db);

  const [milestones, transactions, redemptions] = await Promise.all([
    db.rewardMilestone.findMany({
      where: { restaurantId: restaurant.id, isActive: true },
      orderBy: { pointsRequired: 'asc' },
    }),
    db.loyaltyTransaction.findMany({
      where: { restaurantId: restaurant.id, customerId: customer.id },
      orderBy: { createdAt: 'desc' },
      take: 25,
    }),
    db.rewardRedemption.findMany({
      where: { restaurantId: restaurant.id, customerId: customer.id },
      orderBy: { createdAt: 'desc' },
      include: { milestone: { select: { title: true, rewardValue: true } } },
      take: 20,
    }),
  ]);

  return {
    restaurantName: restaurant.name,
    orderingMode: restaurant.orderingMode,
    loyaltyEnabled: config.isEnabled,
    config: {
      pointsPerVisit: config.pointsPerVisit,
      pointsPerHundred: config.pointsPerHundred,
      minQualifyingSpend: Number(config.minQualifyingSpend),
      streakBonusPoints: config.streakBonusPoints,
    },
    customer: {
      guestToken: customer.guestToken,
      guestCode: customer.guestCode,
      name: customer.name,
      mobile: customer.mobile,
      mobileVerified: customer.mobileVerified,
      loyaltyPoints: customer.loyaltyPoints,
      currentStreak: customer.currentStreak,
      longestStreak: customer.longestStreak,
      totalVisits: customer.totalVisits,
    },
    milestones,
    transactions,
    redemptions,
  };
}

export async function recoverOrBindCustomerMobile(
  slug: string,
  input: { guestToken?: string; mobile: string; name?: string | null },
  db = defaultPrisma
) {
  const restaurant = await db.restaurant.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  const existingByMobile = await db.customer.findFirst({
    where: { restaurantId: restaurant.id, mobile: input.mobile },
  });

  if (existingByMobile) {
    if (input.name && !existingByMobile.name) {
      await db.customer.update({
        where: { id: existingByMobile.id },
        data: { name: input.name },
      });
    }
    return {
      recovered: true,
      message: 'Loyalty profile recovered using your mobile number.',
      guestToken: existingByMobile.guestToken,
    };
  }

  const current = await getOrCreateGuestCustomer(restaurant.id, input.guestToken, db);
  const updated = await db.customer.update({
    where: { id: current.id },
    data: {
      mobile: input.mobile,
      mobileVerified: true,
      ...(input.name ? { name: input.name } : {}),
    },
  });

  return {
    recovered: false,
    message: 'Mobile number saved for loyalty profile recovery.',
    guestToken: updated.guestToken,
  };
}

export async function awardQualifyingActivity(
  params: {
    restaurantId: string;
    customerId: string;
    spendAmount: number;
    orderId?: string;
    source: 'ORDER' | 'VERIFIED_VISIT';
    description: string;
  },
  db = defaultPrisma
) {
  const config = await ensureLoyaltyConfig(params.restaurantId, db);
  if (!config.isEnabled) {
    return { pointsAwarded: 0, visitCounted: false };
  }

  const minSpend = Number(config.minQualifyingSpend);
  if (params.spendAmount < minSpend && params.source === 'ORDER') {
    return { pointsAwarded: 0, visitCounted: false };
  }

  const now = new Date();

  return db.$transaction(async (tx) => {
    const customer = await tx.customer.findFirst({
      where: { id: params.customerId, restaurantId: params.restaurantId },
    });
    if (!customer) {
      throw new HttpError(404, 'Customer record not found.');
    }

    let visitCounted = false;
    let nextStreak = customer.currentStreak;
    let nextLongest = customer.longestStreak;
    let visitPoints = 0;
    let streakBonus = 0;

    const lastDate = customer.lastQualifyingVisitDate;
    const diffDays = lastDate ? daysBetweenUtc(lastDate, now) : null;

    // Multiple orders or scans on the same calendar day never count as multiple visits.
    if (diffDays === null || diffDays >= 1) {
      visitCounted = true;
      visitPoints = config.pointsPerVisit;
      nextStreak = diffDays === 1 ? customer.currentStreak + 1 : 1;
      nextLongest = Math.max(customer.longestStreak, nextStreak);
      if (nextStreak >= 2 && config.streakBonusPoints > 0) {
        streakBonus = config.streakBonusPoints;
      }
    }

    const spendPoints =
      params.spendAmount >= minSpend && config.pointsPerHundred > 0
        ? Math.floor(params.spendAmount / 100) * config.pointsPerHundred
        : 0;

    const totalEarned = visitPoints + spendPoints + streakBonus;

    await tx.customer.update({
      where: { id: customer.id },
      data: {
        loyaltyPoints: { increment: totalEarned },
        totalSpend: { increment: params.spendAmount.toFixed(2) },
        ...(visitCounted
          ? {
              totalVisits: { increment: 1 },
              currentStreak: nextStreak,
              longestStreak: nextLongest,
              lastQualifyingVisitDate: now,
            }
          : {}),
      },
    });

    if (visitPoints + spendPoints > 0) {
      await tx.loyaltyTransaction.create({
        data: {
          restaurantId: params.restaurantId,
          customerId: customer.id,
          orderId: params.orderId ?? null,
          type: params.source === 'ORDER' ? 'EARN_ORDER' : 'EARN_VERIFIED_VISIT',
          pointsDelta: visitPoints + spendPoints,
          description: params.description,
        },
      });
    }

    if (streakBonus > 0) {
      await tx.loyaltyTransaction.create({
        data: {
          restaurantId: params.restaurantId,
          customerId: customer.id,
          orderId: params.orderId ?? null,
          type: 'STREAK_BONUS',
          pointsDelta: streakBonus,
          description: `Visit streak bonus (${nextStreak}-day streak)`,
        },
      });
    }

    return { pointsAwarded: totalEarned, visitCounted, currentStreak: nextStreak };
  });
}

export async function redeemRewardMilestone(
  slug: string,
  guestToken: string,
  milestoneId: string,
  db = defaultPrisma
) {
  const restaurant = await db.restaurant.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  return db.$transaction(async (tx) => {
    const customer = await tx.customer.findFirst({
      where: { restaurantId: restaurant.id, guestToken },
    });
    if (!customer) {
      throw new HttpError(404, 'Loyalty profile not found.');
    }

    const milestone = await tx.rewardMilestone.findFirst({
      where: { id: milestoneId, restaurantId: restaurant.id, isActive: true },
    });
    if (!milestone) {
      throw new HttpError(404, 'Reward milestone not found or inactive.');
    }

    // Atomic conditional balance decrement prevents race-condition double redemptions.
    const decremented = await tx.customer.updateMany({
      where: {
        id: customer.id,
        restaurantId: restaurant.id,
        loyaltyPoints: { gte: milestone.pointsRequired },
      },
      data: {
        loyaltyPoints: { decrement: milestone.pointsRequired },
      },
    });

    if (decremented.count === 0) {
      throw new HttpError(400, 'Insufficient loyalty points for this reward.');
    }

    const redemptionCode = `RWD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const redemption = await tx.rewardRedemption.create({
      data: {
        restaurantId: restaurant.id,
        customerId: customer.id,
        milestoneId: milestone.id,
        redemptionCode,
        pointsSpent: milestone.pointsRequired,
        status: 'ISSUED',
      },
      include: { milestone: { select: { title: true, rewardValue: true } } },
    });

    await tx.loyaltyTransaction.create({
      data: {
        restaurantId: restaurant.id,
        customerId: customer.id,
        type: 'REDEEM',
        pointsDelta: -milestone.pointsRequired,
        description: `Redeemed: ${milestone.title} (${redemptionCode})`,
      },
    });

    return redemption;
  });
}

export async function verifyManualVisitByOwner(
  restaurantId: string,
  input: { customerIdentifier: string; spendAmount: number; note?: string | null },
  db = defaultPrisma
) {
  const identifier = input.customerIdentifier.trim();
  const normalizedMobile = identifier.replace(/\s+/g, '');

  const customer = await db.customer.findFirst({
    where: {
      restaurantId,
      OR: [
        { guestCode: { equals: identifier, mode: 'insensitive' } },
        { mobile: normalizedMobile },
        { id: identifier },
      ],
    },
  });

  if (!customer) {
    throw new HttpError(
      404,
      'Customer not found in this restaurant. Ask the guest to open Loyalty Points & Streaks to view their Guest Code.'
    );
  }

  const result = await awardQualifyingActivity(
    {
      restaurantId,
      customerId: customer.id,
      spendAmount: input.spendAmount,
      source: 'VERIFIED_VISIT',
      description:
        input.note ||
        (input.spendAmount > 0
          ? `Staff-verified visit & bill (₹${input.spendAmount.toFixed(2)})`
          : 'Staff-verified restaurant visit'),
    },
    db
  );

  return { customerCode: customer.guestCode, ...result };
}

export async function listRestaurantCustomers(restaurantId: string, db = defaultPrisma) {
  const [customers, config, milestones, redemptions] = await Promise.all([
    db.customer.findMany({
      where: { restaurantId },
      orderBy: [{ totalVisits: 'desc' }, { updatedAt: 'desc' }],
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            orderRef: true,
            totalAmount: true,
            status: true,
            createdAt: true,
          },
        },
        loyaltyTx: {
          orderBy: { createdAt: 'desc' },
          take: 15,
        },
      },
    }),
    ensureLoyaltyConfig(restaurantId, db),
    db.rewardMilestone.findMany({
      where: { restaurantId },
      orderBy: { pointsRequired: 'asc' },
    }),
    db.rewardRedemption.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { guestCode: true, name: true, mobile: true } },
        milestone: { select: { title: true, rewardValue: true } },
      },
      take: 30,
    }),
  ]);

  return {
    config: {
      ...config,
      minQualifyingSpend: Number(config.minQualifyingSpend),
    },
    milestones,
    redemptions,
    customers: customers.map((c) => ({
      ...c,
      totalSpend: Number(c.totalSpend),
      orders: c.orders.map((o) => ({ ...o, totalAmount: Number(o.totalAmount) })),
    })),
  };
}

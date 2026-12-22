import bcrypt from 'bcryptjs';
import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import { attachRestaurantPlan } from '../lib/plan.js';
import type {
  UpdateAccountInput,
  UpdateOrderingModeInput,
  UpdateProfileInput,
} from '../validators/restaurant.validator.js';

export interface OverviewMetric {
  value: string | number | null;
  displayText: string;
  available: boolean;
  reason?: string;
}

export async function getRestaurantById(restaurantId: string, db = defaultPrisma) {
  const restaurant = await db.restaurant.findUnique({
    where: { id: restaurantId },
    include: {
      settings: {
        select: {
          subscriptionPlan: true,
          subscriptionStatus: true,
        },
      },
    },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }
  return attachRestaurantPlan(restaurant);
}

export async function buildDashboardOverview(restaurantId: string, db = defaultPrisma) {
  const restaurant = await getRestaurantById(restaurantId, db);
  const isManualMode = restaurant.orderingMode === 'MANUAL';

  const activeTableCount = db.restaurantTable
    ? await db.restaurantTable.count({ where: { restaurantId, isActive: true } })
    : null;

  const totalCustomerCount = db.customer
    ? await db.customer.count({ where: { restaurantId } })
    : null;

  const pendingWaiterCalls = db.waiterCall
    ? await db.waiterCall.count({ where: { restaurantId, status: 'PENDING' } })
    : 0;

  if (isManualMode || !db.order) {
    return {
      restaurant,
      pendingWaiterCalls,
      metrics: {
        totalOrders: {
          value: null,
          displayText: 'No data available',
          available: false,
          reason: 'Manual waiter ordering mode does not record digital orders.',
        },
        todayOrders: {
          value: null,
          displayText: 'No data available',
          available: false,
          reason: 'Manual waiter ordering mode does not record digital orders.',
        },
        totalRevenue: {
          value: null,
          displayText: 'No data available',
          available: false,
          reason: 'Revenue is not fabricated for manual waiter ordering.',
        },
        todayRevenue: {
          value: null,
          displayText: 'No data available',
          available: false,
          reason: 'Revenue is not fabricated for manual waiter ordering.',
        },
        totalCustomers:
          totalCustomerCount !== null
            ? {
                value: totalCustomerCount,
                displayText: String(totalCustomerCount),
                available: true,
                reason:
                  totalCustomerCount === 0
                    ? 'No guest loyalty profiles yet.'
                    : 'Registered/guest diners tracked for this restaurant.',
              }
            : {
                value: null,
                displayText: 'No data available',
                available: false,
                reason: 'Customer Management module is scheduled for a future phase.',
              },
        activeTables:
          activeTableCount !== null
            ? {
                value: activeTableCount,
                displayText: String(activeTableCount),
                available: true,
                reason:
                  activeTableCount === 0
                    ? 'No active tables created yet.'
                    : 'Active dining tables with QR codes.',
              }
            : {
                value: null,
                displayText: 'No data available',
                available: false,
                reason: 'Table Management module is scheduled for a future phase.',
              },
      } satisfies Record<string, OverviewMetric>,
      recentActivity: [] as Array<{ id: string; summary: string; timestamp: string }>,
      popularItems: [] as Array<{ id: string; name: string; count: number }>,
      dailyTrends: [] as Array<{ date: string; orders: number; revenue: number }>,
    };
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  sevenDaysAgo.setUTCHours(0, 0, 0, 0);

  const [totalOrders, todayOrders, totalRevAgg, todayRevAgg, recentOrders, itemGroups, weekOrders] =
    await Promise.all([
      db.order.count({
        where: { restaurantId, status: { not: 'CANCELLED' } },
      }),
      db.order.count({
        where: {
          restaurantId,
          status: { not: 'CANCELLED' },
          createdAt: { gte: startOfToday },
        },
      }),
      db.order.aggregate({
        where: { restaurantId, status: { not: 'CANCELLED' } },
        _sum: { totalAmount: true },
      }),
      db.order.aggregate({
        where: {
          restaurantId,
          status: { not: 'CANCELLED' },
          createdAt: { gte: startOfToday },
        },
        _sum: { totalAmount: true },
      }),
      db.order.findMany({
        where: { restaurantId },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      db.orderItem.groupBy({
        by: ['itemNameSnapshot'],
        where: {
          restaurantId,
          order: { status: { not: 'CANCELLED' } },
        },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
      db.order.findMany({
        where: {
          restaurantId,
          status: { not: 'CANCELLED' },
          createdAt: { gte: sevenDaysAgo },
        },
        select: { createdAt: true, totalAmount: true },
      }),
    ]);

  const trendMap = new Map<string, { orders: number; revenue: number }>();
  for (let i = 6; i >= 0; i -= 1) {
    const key = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    trendMap.set(key, { orders: 0, revenue: 0 });
  }
  for (const ord of weekOrders) {
    const key = ord.createdAt.toISOString().slice(0, 10);
    const entry = trendMap.get(key);
    if (entry) {
      entry.orders += 1;
      entry.revenue = Number((entry.revenue + Number(ord.totalAmount)).toFixed(2));
    }
  }

  const totalRevenueVal = Number(totalRevAgg._sum.totalAmount ?? 0);
  const todayRevenueVal = Number(todayRevAgg._sum.totalAmount ?? 0);

  return {
    restaurant,
    pendingWaiterCalls,
    metrics: {
      totalOrders: {
        value: totalOrders,
        displayText: String(totalOrders),
        available: true,
        reason: 'Confirmed digital orders.',
      },
      todayOrders: {
        value: todayOrders,
        displayText: String(todayOrders),
        available: true,
        reason: 'Digital orders placed today.',
      },
      totalRevenue: {
        value: `₹${totalRevenueVal.toFixed(2)}`,
        displayText: `₹${totalRevenueVal.toFixed(2)}`,
        available: true,
        reason: 'Recorded from digital orders.',
      },
      todayRevenue: {
        value: `₹${todayRevenueVal.toFixed(2)}`,
        displayText: `₹${todayRevenueVal.toFixed(2)}`,
        available: true,
        reason: 'Recorded today.',
      },
      totalCustomers:
        totalCustomerCount !== null
          ? {
              value: totalCustomerCount,
              displayText: String(totalCustomerCount),
              available: true,
              reason:
                totalCustomerCount === 0
                  ? 'No guest loyalty profiles yet.'
                  : 'Registered/guest diners tracked for this restaurant.',
            }
          : {
              value: null,
              displayText: 'No data available',
              available: false,
              reason: 'Customer Management module is scheduled for a future phase.',
            },
      activeTables:
        activeTableCount !== null
          ? {
              value: activeTableCount,
              displayText: String(activeTableCount),
              available: true,
              reason:
                activeTableCount === 0
                  ? 'No active tables created yet.'
                  : 'Active dining tables with QR codes.',
            }
          : {
              value: null,
              displayText: 'No data available',
              available: false,
              reason: 'Table Management module is scheduled for a future phase.',
            },
    } satisfies Record<string, OverviewMetric>,
    recentActivity: recentOrders.map((o) => ({
      id: o.id,
      summary: `${o.orderRef} (${o.tableNameSnapshot || 'General QR'}) · ₹${Number(
        o.totalAmount
      ).toFixed(2)} · ${o.status}`,
      timestamp: o.createdAt.toISOString(),
    })),
    popularItems: itemGroups.map((g, idx) => ({
      id: `${idx}-${g.itemNameSnapshot}`,
      name: g.itemNameSnapshot,
      count: g._sum.quantity ?? 0,
    })),
    dailyTrends: Array.from(trendMap.entries()).map(([date, stats]) => ({
      date,
      orders: stats.orders,
      revenue: stats.revenue,
    })),
  };
}

export async function updateRestaurantProfile(
  restaurantId: string,
  input: UpdateProfileInput,
  db = defaultPrisma
) {
  await getRestaurantById(restaurantId, db);
  return db.restaurant.update({
    where: { id: restaurantId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.story !== undefined ? { story: input.story } : {}),
      ...(input.address !== undefined ? { address: input.address } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.openingHours !== undefined
        ? { openingHours: input.openingHours ?? undefined }
        : {}),
      ...(input.socialLinks !== undefined ? { socialLinks: input.socialLinks ?? undefined } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
  });
}

export async function updateRestaurantOrderingMode(
  restaurantId: string,
  input: UpdateOrderingModeInput,
  db = defaultPrisma
) {
  await getRestaurantById(restaurantId, db);
  return db.restaurant.update({
    where: { id: restaurantId },
    data: {
      orderingMode: input.orderingMode,
    },
  });
}

export async function updateOwnerAccount(
  ownerId: string,
  input: UpdateAccountInput,
  db = defaultPrisma
) {
  const owner = await db.owner.findUnique({ where: { id: ownerId } });
  if (!owner) {
    throw new HttpError(404, 'Owner account not found.');
  }

  let nextPasswordHash: string | undefined;
  if (input.newPassword) {
    const validCurrent = await bcrypt.compare(input.currentPassword || '', owner.passwordHash);
    if (!validCurrent) {
      throw new HttpError(400, 'Current password is incorrect.');
    }
    nextPasswordHash = await bcrypt.hash(input.newPassword, 12);
  }

  if (input.email && input.email !== owner.email) {
    const conflict = await db.owner.findFirst({
      where: { email: input.email, id: { not: ownerId } },
      select: { id: true },
    });
    if (conflict) {
      throw new HttpError(409, 'Email address is already in use.');
    }
  }

  if (input.mobile && input.mobile !== owner.mobile) {
    const conflict = await db.owner.findFirst({
      where: { mobile: input.mobile, id: { not: ownerId } },
      select: { id: true },
    });
    if (conflict) {
      throw new HttpError(409, 'Mobile number is already in use.');
    }
  }

  return db.owner.update({
    where: { id: ownerId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.mobile !== undefined ? { mobile: input.mobile } : {}),
      ...(nextPasswordHash ? { passwordHash: nextPasswordHash } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

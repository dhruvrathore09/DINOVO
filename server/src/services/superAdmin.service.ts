import { z } from 'zod';
import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import { resolvePlanTier } from '../lib/plan.js';
import { listProPaymentRequests } from './management.service.js';

export const superAdminSubscriptionSchema = z.object({
  action: z.enum(['GRANT_PRO', 'REMOVE_PRO']),
  billingCycle: z.enum(['MONTHLY', 'ANNUAL']).optional().default('MONTHLY'),
  durationDays: z.coerce.number().int().min(1).max(3650).optional(),
  note: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
});

export const superAdminSupportStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED']),
});

export type SuperAdminSubscriptionInput = z.infer<typeof superAdminSubscriptionSchema>;

export async function getSuperAdminOverview(db = defaultPrisma) {
  let dbStatus: 'OPERATIONAL' | 'DEGRADED' = 'OPERATIONAL';
  let dbLatencyMs = 0;

  const dbStart = performance.now();
  try {
    await db.$queryRaw`SELECT 1`;
    dbLatencyMs = Math.max(1, Math.round(performance.now() - dbStart));
  } catch {
    dbStatus = 'DEGRADED';
    dbLatencyMs = Math.round(performance.now() - dbStart);
  }

  const [restaurants, totalOwners, totalOrders, proRequests, supportTickets] = await Promise.all([
    db.restaurant.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        owner: {
          select: { id: true, name: true, email: true, mobile: true, createdAt: true },
        },
        settings: {
          select: {
            subscriptionPlan: true,
            subscriptionStatus: true,
            billingCycle: true,
            renewalDate: true,
            updatedAt: true,
          },
        },
        billingRecords: {
          orderBy: { recordedAt: 'desc' },
          take: 3,
        },
        _count: {
          select: {
            categories: true,
            menuItems: true,
            tables: true,
            orders: true,
            customers: true,
            reviews: true,
          },
        },
      },
    }),
    db.owner.count(),
    db.order.count(),
    listProPaymentRequests(db),
    db.supportTicket.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            slug: true,
            owner: { select: { name: true, email: true, mobile: true } },
          },
        },
      },
    }),
  ]);

  const mappedRestaurants = restaurants.map((r) => {
    const subscriptionPlan = r.settings?.subscriptionPlan ?? 'FREE_TRIAL';
    const planTier = resolvePlanTier(subscriptionPlan);
    return {
      id: r.id,
      name: r.name,
      slug: r.slug,
      status: r.status,
      orderingMode: r.orderingMode,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      owner: r.owner,
      subscription: {
        planTier,
        subscriptionPlan,
        subscriptionStatus: r.settings?.subscriptionStatus ?? 'TRIALING',
        billingCycle: r.settings?.billingCycle ?? 'MONTHLY',
        renewalDate: r.settings?.renewalDate ?? null,
        planUpdatedAt: r.settings?.updatedAt ?? r.createdAt,
      },
      counts: r._count,
      recentBilling: r.billingRecords,
    };
  });

  const proCount = mappedRestaurants.filter((r) => r.subscription.planTier === 'PRO').length;
  const freeCount = mappedRestaurants.length - proCount;
  const pendingApprovalsCount = proRequests.filter(
    (req) => req.status === 'PENDING_VERIFICATION'
  ).length;
  const openSupportTicketsCount = supportTickets.filter(
    (t) => t.status !== 'RESOLVED'
  ).length;

  const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));

  return {
    systemHealth: {
      backend: {
        status: 'OPERATIONAL' as const,
        uptimeSeconds: Math.floor(process.uptime()),
        nodeVersion: process.version,
        memoryMb: memMb,
        checkedAt: new Date().toISOString(),
      },
      database: {
        status: dbStatus,
        provider: 'PostgreSQL · Prisma',
        latencyMs: dbLatencyMs,
        totalOwners,
        totalRestaurants: mappedRestaurants.length,
        totalOrders,
      },
    },
    summary: {
      totalRestaurants: mappedRestaurants.length,
      proCount,
      freeCount,
      pendingApprovalsCount,
      openSupportTicketsCount,
    },
    restaurants: mappedRestaurants,
    proRequests,
    supportTickets,
  };
}

export async function updateRestaurantSubscriptionBySuperAdmin(
  restaurantId: string,
  input: SuperAdminSubscriptionInput,
  db = defaultPrisma
) {
  const restaurant = await db.restaurant.findUnique({
    where: { id: restaurantId },
    select: { id: true, name: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  return db.$transaction(async (tx) => {
    if (input.action === 'GRANT_PRO') {
      const cycle = input.billingCycle ?? 'MONTHLY';
      const days = input.durationDays ?? (cycle === 'ANNUAL' ? 365 : 30);
      const renewalDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

      const settings = await tx.restaurantSettings.upsert({
        where: { restaurantId },
        create: {
          restaurantId,
          subscriptionPlan: 'PREMIUM',
          subscriptionStatus: 'ACTIVE',
          billingCycle: cycle,
          renewalDate,
        },
        update: {
          subscriptionPlan: 'PREMIUM',
          subscriptionStatus: 'ACTIVE',
          billingCycle: cycle,
          renewalDate,
        },
      });

      await tx.billingRecord.updateMany({
        where: { restaurantId, plan: 'PREMIUM', status: 'PENDING_VERIFICATION' },
        data: { status: 'ACTIVE' },
      });

      const billingRecord = await tx.billingRecord.create({
        data: {
          restaurantId,
          plan: 'PREMIUM',
          description: `Super Admin granted Pro (${cycle} · ${days} days)${input.note ? ` · ${input.note}` : ''
            }`,
          amountLabel: cycle === 'ANNUAL' ? '₹4,790 / year' : '₹499 / month',
          status: 'ACTIVE',
        },
      });

      return { settings, billingRecord };
    }

    const settings = await tx.restaurantSettings.upsert({
      where: { restaurantId },
      create: {
        restaurantId,
        subscriptionPlan: 'FREE_TRIAL',
        subscriptionStatus: 'TRIALING',
        billingCycle: 'MONTHLY',
        renewalDate: null,
      },
      update: {
        subscriptionPlan: 'FREE_TRIAL',
        subscriptionStatus: 'TRIALING',
        billingCycle: 'MONTHLY',
        renewalDate: null,
      },
    });

    const billingRecord = await tx.billingRecord.create({
      data: {
        restaurantId,
        plan: 'FREE_TRIAL',
        description: `Super Admin switched to Free plan${input.note ? ` · ${input.note}` : ''}`,
        amountLabel: '₹0 · Free',
        status: 'RECORDED',
      },
    });

    return { settings, billingRecord };
  });
}

export async function updateSupportTicketStatusBySuperAdmin(
  ticketId: string,
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED',
  db = defaultPrisma
) {
  const existing = await db.supportTicket.findUnique({
    where: { id: ticketId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Support ticket not found.');
  }
  return db.supportTicket.update({
    where: { id: ticketId },
    data: { status },
  });
}

export async function pingFrontendTarget(targetUrl: string) {
  const start = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      signal: controller.signal,
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - start));
    return {
      url: targetUrl,
      status: res.ok ? ('OPERATIONAL' as const) : ('DEGRADED' as const),
      httpStatus: res.status,
      latencyMs,
      checkedAt: new Date().toISOString(),
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      url: targetUrl,
      status: 'OFFLINE' as const,
      httpStatus: null,
      latencyMs,
      error: err instanceof Error ? err.message : 'Unreachable',
      checkedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timer);
  }
}


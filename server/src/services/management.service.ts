import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import type { StaffPermissions } from '../validators/management.validator.js';

export const DEFAULT_ROLE_PERMISSIONS: Record<
  'MANAGER' | 'CASHIER' | 'RESTAURANT_STAFF',
  StaffPermissions
> = {
  MANAGER: {
    manageMenu: true,
    manageTables: true,
    verifyLoyalty: true,
    manageOrders: true,
    viewAnalytics: true,
    manageStaff: true,
    manageSettings: false,
  },
  CASHIER: {
    manageMenu: false,
    manageTables: false,
    verifyLoyalty: true,
    manageOrders: true,
    viewAnalytics: false,
    manageStaff: false,
    manageSettings: false,
  },
  RESTAURANT_STAFF: {
    manageMenu: false,
    manageTables: false,
    verifyLoyalty: true,
    manageOrders: false,
    viewAnalytics: false,
    manageStaff: false,
    manageSettings: false,
  },
};

function serializeOffer<T extends { discountValue: unknown; minOrderAmount: unknown; maxDiscount: unknown }>(
  offer: T
) {
  return {
    ...offer,
    discountValue: Number(offer.discountValue),
    minOrderAmount: Number(offer.minOrderAmount),
    maxDiscount: offer.maxDiscount !== null && offer.maxDiscount !== undefined ? Number(offer.maxDiscount) : null,
  };
}

function serializeSettings<T extends { taxRate: unknown }>(settings: T) {
  return {
    ...settings,
    taxRate: Number(settings.taxRate),
  };
}

// ---------- STAFF MANAGEMENT ----------

export async function listStaff(restaurantId: string, db = defaultPrisma) {
  return db.staffMember.findMany({
    where: { restaurantId },
    orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function createStaff(
  restaurantId: string,
  input: {
    name: string;
    email?: string | null;
    mobile?: string | null;
    role: 'MANAGER' | 'CASHIER' | 'RESTAURANT_STAFF';
    permissions?: StaffPermissions;
    isActive?: boolean;
    notes?: string | null;
  },
  db = defaultPrisma
) {
  const permissions = input.permissions ?? DEFAULT_ROLE_PERMISSIONS[input.role];
  return db.staffMember.create({
    data: {
      restaurantId,
      name: input.name,
      email: input.email ?? null,
      mobile: input.mobile ?? null,
      role: input.role,
      permissions,
      isActive: input.isActive ?? true,
      notes: input.notes ?? null,
    },
  });
}

export async function updateStaff(
  restaurantId: string,
  staffId: string,
  input: Partial<{
    name: string;
    email: string | null;
    mobile: string | null;
    role: 'MANAGER' | 'CASHIER' | 'RESTAURANT_STAFF';
    permissions: StaffPermissions;
    isActive: boolean;
    notes: string | null;
  }>,
  db = defaultPrisma
) {
  const existing = await db.staffMember.findFirst({
    where: { id: staffId, restaurantId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Staff member not found.');
  }

  return db.staffMember.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.mobile !== undefined ? { mobile: input.mobile } : {}),
      ...(input.role !== undefined ? { role: input.role } : {}),
      ...(input.permissions !== undefined ? { permissions: input.permissions } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
  });
}

export async function deleteStaff(restaurantId: string, staffId: string, db = defaultPrisma) {
  const existing = await db.staffMember.findFirst({
    where: { id: staffId, restaurantId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Staff member not found.');
  }
  await db.staffMember.delete({ where: { id: existing.id } });
}

// ---------- OFFERS & COUPONS ----------

export async function listOffers(restaurantId: string, db = defaultPrisma) {
  const offers = await db.offer.findMany({
    where: { restaurantId },
    orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
  });
  return offers.map(serializeOffer);
}

export async function createOffer(
  restaurantId: string,
  input: {
    title: string;
    description?: string | null;
    discountType: 'PERCENTAGE' | 'FIXED';
    discountValue: number;
    couponCode?: string | null;
    minOrderAmount?: number;
    maxDiscount?: number | null;
    startsAt?: Date | null;
    endsAt?: Date | null;
    isActive?: boolean;
  },
  db = defaultPrisma
) {
  if (input.couponCode) {
    const conflict = await db.offer.findFirst({
      where: { restaurantId, couponCode: { equals: input.couponCode, mode: 'insensitive' } },
      select: { id: true },
    });
    if (conflict) {
      throw new HttpError(409, `Coupon code "${input.couponCode}" already exists for your restaurant.`);
    }
  }

  const created = await db.offer.create({
    data: {
      restaurantId,
      title: input.title,
      description: input.description ?? null,
      discountType: input.discountType,
      discountValue: input.discountValue.toFixed(2),
      couponCode: input.couponCode ?? null,
      minOrderAmount: (input.minOrderAmount ?? 0).toFixed(2),
      maxDiscount:
        input.maxDiscount !== undefined && input.maxDiscount !== null
          ? input.maxDiscount.toFixed(2)
          : null,
      startsAt: input.startsAt ?? null,
      endsAt: input.endsAt ?? null,
      isActive: input.isActive ?? true,
    },
  });

  return serializeOffer(created);
}

export async function updateOffer(
  restaurantId: string,
  offerId: string,
  input: Partial<{
    title: string;
    description: string | null;
    discountType: 'PERCENTAGE' | 'FIXED';
    discountValue: number;
    couponCode: string | null;
    minOrderAmount: number;
    maxDiscount: number | null;
    startsAt: Date | null;
    endsAt: Date | null;
    isActive: boolean;
  }>,
  db = defaultPrisma
) {
  const existing = await db.offer.findFirst({
    where: { id: offerId, restaurantId },
  });
  if (!existing) {
    throw new HttpError(404, 'Offer not found.');
  }

  const nextType = input.discountType ?? existing.discountType;
  const nextVal = input.discountValue ?? Number(existing.discountValue);
  if (nextType === 'PERCENTAGE' && nextVal > 100) {
    throw new HttpError(400, 'Percentage discount cannot exceed 100%.');
  }

  if (input.couponCode) {
    const conflict = await db.offer.findFirst({
      where: {
        restaurantId,
        id: { not: offerId },
        couponCode: { equals: input.couponCode, mode: 'insensitive' },
      },
      select: { id: true },
    });
    if (conflict) {
      throw new HttpError(409, `Coupon code "${input.couponCode}" already exists.`);
    }
  }

  const updated = await db.offer.update({
    where: { id: existing.id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.discountType !== undefined ? { discountType: input.discountType } : {}),
      ...(input.discountValue !== undefined
        ? { discountValue: input.discountValue.toFixed(2) }
        : {}),
      ...(input.couponCode !== undefined ? { couponCode: input.couponCode } : {}),
      ...(input.minOrderAmount !== undefined
        ? { minOrderAmount: input.minOrderAmount.toFixed(2) }
        : {}),
      ...(input.maxDiscount !== undefined
        ? {
            maxDiscount:
              input.maxDiscount !== null ? input.maxDiscount.toFixed(2) : null,
          }
        : {}),
      ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
      ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });

  return serializeOffer(updated);
}

export async function deleteOffer(restaurantId: string, offerId: string, db = defaultPrisma) {
  const existing = await db.offer.findFirst({
    where: { id: offerId, restaurantId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Offer not found.');
  }
  await db.offer.delete({ where: { id: existing.id } });
}

export async function evaluateOfferForSubtotal(
  restaurantId: string,
  rawCouponCode: string,
  subtotalCents: number,
  db = defaultPrisma
) {
  const normalized = rawCouponCode.trim().toUpperCase();
  const offer = await db.offer.findFirst({
    where: {
      restaurantId,
      couponCode: { equals: normalized, mode: 'insensitive' },
    },
  });

  if (!offer || !offer.isActive) {
    throw new HttpError(400, 'Invalid or inactive coupon code.');
  }

  const now = new Date();
  if (offer.startsAt && offer.startsAt.getTime() > now.getTime()) {
    throw new HttpError(400, 'This coupon is not active yet.');
  }
  if (offer.endsAt && offer.endsAt.getTime() < now.getTime()) {
    throw new HttpError(400, 'This coupon has expired.');
  }

  const minCents = Math.round(Number(offer.minOrderAmount) * 100);
  if (subtotalCents < minCents) {
    throw new HttpError(
      400,
      `Minimum order amount of ₹${Number(offer.minOrderAmount).toFixed(2)} is required for ${normalized}.`
    );
  }

  let discountCents = 0;
  const rawVal = Number(offer.discountValue);
  if (offer.discountType === 'PERCENTAGE') {
    discountCents = Math.round((subtotalCents * rawVal) / 100);
    if (offer.maxDiscount !== null) {
      const maxCents = Math.round(Number(offer.maxDiscount) * 100);
      discountCents = Math.min(discountCents, maxCents);
    }
  } else {
    discountCents = Math.round(rawVal * 100);
  }

  discountCents = Math.max(0, Math.min(discountCents, subtotalCents));

  return {
    offerId: offer.id,
    couponCode: offer.couponCode || normalized,
    title: offer.title,
    discountCents,
  };
}

export function computeTaxAndTotalCents(
  subtotalCents: number,
  discountCents: number,
  settings: { taxEnabled: boolean; taxLabel: string; taxRate: unknown }
) {
  const netSubtotalCents = Math.max(0, subtotalCents - discountCents);
  const taxRate = Number(settings.taxRate);
  const taxCents = settings.taxEnabled && taxRate > 0 ? Math.round((netSubtotalCents * taxRate) / 100) : 0;
  const totalCents = netSubtotalCents + taxCents;
  return {
    netSubtotalCents,
    taxCents,
    totalCents,
  };
}

// ---------- SETTINGS SUBSECTIONS, BILLING & SUPPORT ----------

export async function ensureRestaurantSettings(restaurantId: string, db = defaultPrisma) {
  const existing = await db.restaurantSettings.findUnique({ where: { restaurantId } });
  if (existing) return serializeSettings(existing);

  const created = await db.restaurantSettings.create({
    data: { restaurantId },
  });
  return serializeSettings(created);
}

export async function getFullSettingsBundle(restaurantId: string, db = defaultPrisma) {
  const [settings, offers, billingRecords, supportTickets] = await Promise.all([
    ensureRestaurantSettings(restaurantId, db),
    listOffers(restaurantId, db),
    db.billingRecord.findMany({
      where: { restaurantId },
      orderBy: { recordedAt: 'desc' },
      take: 25,
    }),
    db.supportTicket.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'desc' },
      take: 25,
    }),
  ]);

  return {
    settings,
    offers,
    billingRecords,
    supportTickets,
  };
}

export async function updateThemeSettings(
  restaurantId: string,
  input: {
    themePreset: string;
    primaryColor: string;
    accentColor: string;
    fontPreference: string;
    showFoodImages: boolean;
  },
  db = defaultPrisma
) {
  await ensureRestaurantSettings(restaurantId, db);
  const updated = await db.restaurantSettings.update({
    where: { restaurantId },
    data: input,
  });
  return serializeSettings(updated);
}

export async function updatePaymentSettings(
  restaurantId: string,
  input: {
    allowPayAtCounter: boolean;
    allowOnlinePayment: boolean;
    upiId?: string | null;
    paymentNote?: string | null;
  },
  db = defaultPrisma
) {
  await ensureRestaurantSettings(restaurantId, db);
  const updated = await db.restaurantSettings.update({
    where: { restaurantId },
    data: {
      allowPayAtCounter: input.allowPayAtCounter,
      allowOnlinePayment: input.allowOnlinePayment,
      upiId: input.upiId ?? null,
      paymentNote: input.paymentNote ?? null,
    },
  });
  return serializeSettings(updated);
}

export async function updateNotificationSettings(
  restaurantId: string,
  input: {
    notifyOnOrder: boolean;
    notifyOnWaiterCall: boolean;
    notifyOnReview: boolean;
    notifyLowRatingAlert: boolean;
  },
  db = defaultPrisma
) {
  await ensureRestaurantSettings(restaurantId, db);
  const updated = await db.restaurantSettings.update({
    where: { restaurantId },
    data: input,
  });
  return serializeSettings(updated);
}

export async function updateTaxSettings(
  restaurantId: string,
  input: {
    taxEnabled: boolean;
    taxLabel: string;
    taxRate: number;
    gstNumber?: string | null;
    invoiceFooter?: string | null;
  },
  db = defaultPrisma
) {
  await ensureRestaurantSettings(restaurantId, db);
  const updated = await db.restaurantSettings.update({
    where: { restaurantId },
    data: {
      taxEnabled: input.taxEnabled,
      taxLabel: input.taxLabel,
      taxRate: input.taxRate.toFixed(2),
      gstNumber: input.gstNumber ?? null,
      invoiceFooter: input.invoiceFooter ?? null,
    },
  });
  return serializeSettings(updated);
}

export async function updateQrSettings(
  restaurantId: string,
  input: {
    qrShowRestaurantName: boolean;
    qrShowTableName: boolean;
    qrFooterText: string;
    qrPrintSize: string;
  },
  db = defaultPrisma
) {
  await ensureRestaurantSettings(restaurantId, db);
  const updated = await db.restaurantSettings.update({
    where: { restaurantId },
    data: input,
  });
  return serializeSettings(updated);
}

export async function changeSubscriptionPlan(
  restaurantId: string,
  input: {
    subscriptionPlan: 'FREE_TRIAL' | 'BASIC' | 'PREMIUM';
    billingCycle: 'MONTHLY' | 'ANNUAL';
  },
  db = defaultPrisma
) {
  await ensureRestaurantSettings(restaurantId, db);
  const nextStatus = input.subscriptionPlan === 'FREE_TRIAL' ? 'TRIALING' : 'ACTIVE';
  const nextRenewal = new Date(
    Date.now() + (input.billingCycle === 'ANNUAL' ? 365 : 30) * 24 * 60 * 60 * 1000
  );

  return db.$transaction(async (tx) => {
    const updated = await tx.restaurantSettings.update({
      where: { restaurantId },
      data: {
        subscriptionPlan: input.subscriptionPlan,
        subscriptionStatus: nextStatus,
        billingCycle: input.billingCycle,
        renewalDate: nextRenewal,
      },
    });

    const record = await tx.billingRecord.create({
      data: {
        restaurantId,
        plan: input.subscriptionPlan,
        description: `Plan changed to ${input.subscriptionPlan.replace('_', ' ')} (${input.billingCycle})`,
        amountLabel:
          input.subscriptionPlan === 'FREE_TRIAL'
            ? 'Free Trial'
            : 'Configurable plan rate',
        status: nextStatus,
      },
    });

    return {
      settings: serializeSettings(updated),
      billingRecord: record,
    };
  });
}

const FOUNDER_EMAIL = (process.env.FOUNDER_EMAIL || 'dhruv034@gmail.com').toLowerCase();

export async function requireFounderAccess(ownerId: string, db = defaultPrisma) {
  const owner = await db.owner.findUnique({
    where: { id: ownerId },
    select: { email: true },
  });
  if (!owner || owner.email.toLowerCase() !== FOUNDER_EMAIL) {
    throw new HttpError(403, 'Only the platform administrator can approve Pro payments.');
  }
}

export async function submitProPaymentRequest(
  restaurantId: string,
  input: {
    billingCycle: 'MONTHLY' | 'ANNUAL';
    utrNumber: string;
    payerUpiId?: string | null;
    billingName: string;
    gstin?: string | null;
  },
  db = defaultPrisma
) {
  const existingSettings = await ensureRestaurantSettings(restaurantId, db);
  if (existingSettings.subscriptionPlan === 'PREMIUM') {
    throw new HttpError(400, 'Your restaurant already has an active Dinovo Pro plan.');
  }

  const pendingForRestaurant = await db.billingRecord.findFirst({
    where: {
      restaurantId,
      plan: 'PREMIUM',
      status: 'PENDING_VERIFICATION',
    },
    select: { id: true },
  });
  if (pendingForRestaurant) {
    throw new HttpError(
      409,
      'A payment verification request is already pending for this restaurant. Pro will unlock once payment is accepted.'
    );
  }

  const duplicateUtr = await db.billingRecord.findFirst({
    where: {
      description: { contains: `UTR: ${input.utrNumber}` },
      status: { in: ['PENDING_VERIFICATION', 'ACTIVE'] },
    },
    select: { id: true },
  });
  if (duplicateUtr) {
    throw new HttpError(409, 'This UTR / Transaction Reference ID has already been submitted.');
  }

  const amountLabel = input.billingCycle === 'ANNUAL' ? '₹4,790 / year' : '₹499 / month';

  return db.$transaction(async (tx) => {
    const updatedSettings = input.gstin
      ? await tx.restaurantSettings.update({
          where: { restaurantId },
          data: { gstNumber: input.gstin },
        })
      : existingSettings;

    const record = await tx.billingRecord.create({
      data: {
        restaurantId,
        plan: 'PREMIUM',
        description: `[${input.billingCycle}] PhonePe QR · UTR: ${input.utrNumber}${
          input.payerUpiId ? ` · Payer UPI: ${input.payerUpiId}` : ''
        } · ${input.billingName}`,
        amountLabel,
        status: 'PENDING_VERIFICATION',
      },
    });

    return {
      pendingVerification: true,
      settings: serializeSettings(updatedSettings),
      billingRecord: record,
    };
  });
}

export async function listProPaymentRequests(db = defaultPrisma) {
  return db.billingRecord.findMany({
    where: {
      plan: 'PREMIUM',
      status: { in: ['PENDING_VERIFICATION', 'ACTIVE', 'REJECTED'] },
    },
    orderBy: { recordedAt: 'desc' },
    take: 50,
    include: {
      restaurant: {
        select: {
          id: true,
          name: true,
          slug: true,
          owner: { select: { name: true, email: true } },
          settings: { select: { subscriptionPlan: true, subscriptionStatus: true } },
        },
      },
    },
  });
}

export async function decideProPaymentRequest(
  recordId: string,
  input: { action: 'APPROVE' | 'REJECT'; note?: string | null },
  db = defaultPrisma
) {
  const record = await db.billingRecord.findUnique({ where: { id: recordId } });
  if (!record) {
    throw new HttpError(404, 'Payment verification request not found.');
  }
  if (record.status !== 'PENDING_VERIFICATION') {
    throw new HttpError(400, `Payment request has already been marked as ${record.status}.`);
  }

  const isAnnual =
    record.amountLabel.includes('4,790') || record.description.includes('[ANNUAL]');
  const billingCycle = isAnnual ? 'ANNUAL' : 'MONTHLY';
  const nextRenewal = new Date(
    Date.now() + (isAnnual ? 365 : 30) * 24 * 60 * 60 * 1000
  );

  return db.$transaction(async (tx) => {
    if (input.action === 'APPROVE') {
      await tx.restaurantSettings.upsert({
        where: { restaurantId: record.restaurantId },
        create: {
          restaurantId: record.restaurantId,
          subscriptionPlan: 'PREMIUM',
          subscriptionStatus: 'ACTIVE',
          billingCycle,
          renewalDate: nextRenewal,
        },
        update: {
          subscriptionPlan: 'PREMIUM',
          subscriptionStatus: 'ACTIVE',
          billingCycle,
          renewalDate: nextRenewal,
        },
      });
    }

    const updatedRecord = await tx.billingRecord.update({
      where: { id: recordId },
      data: {
        status: input.action === 'APPROVE' ? 'ACTIVE' : 'REJECTED',
        description: input.note
          ? `${record.description} · ${input.note}`
          : record.description,
      },
    });

    return updatedRecord;
  });
}

export async function createSupportTicket(
  restaurantId: string,
  input: { subject: string; category: string; message: string },
  db = defaultPrisma
) {
  return db.supportTicket.create({
    data: {
      restaurantId,
      subject: input.subject,
      category: input.category,
      message: input.message,
      status: 'OPEN',
    },
  });
}

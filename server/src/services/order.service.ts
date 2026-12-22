import crypto from 'node:crypto';
import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import { hashQrToken } from '../lib/qrCrypto.js';
import { awardQualifyingActivity, getOrCreateGuestCustomer } from './loyalty.service.js';
import {
  computeTaxAndTotalCents,
  ensureRestaurantSettings,
  evaluateOfferForSubtotal,
} from './management.service.js';
import type { CallWaiterInput, CreateOrderInput } from '../validators/order.validator.js';

async function computeValidatedCartItems(
  restaurantId: string,
  items: Array<{ menuItemId: string; quantity: number }>,
  db = defaultPrisma
) {
  const qtyByItem = new Map<string, number>();
  for (const line of items) {
    qtyByItem.set(line.menuItemId, (qtyByItem.get(line.menuItemId) || 0) + line.quantity);
  }
  const uniqueIds = Array.from(qtyByItem.keys());

  const dbItems = await db.menuItem.findMany({
    where: {
      restaurantId,
      id: { in: uniqueIds },
    },
    include: {
      category: { select: { isActive: true } },
    },
  });

  if (dbItems.length !== uniqueIds.length) {
    throw new HttpError(400, 'One or more items in your cart are no longer on this menu.');
  }

  let subtotalCents = 0;
  const orderItemCreates: Array<{
    restaurantId: string;
    menuItemId: string;
    itemNameSnapshot: string;
    unitPriceSnapshot: string;
    quantity: number;
    lineTotal: string;
    isVegSnapshot: boolean;
  }> = [];

  for (const dbItem of dbItems) {
    if (!dbItem.isAvailable || !dbItem.category.isActive) {
      throw new HttpError(400, `"${dbItem.name}" is currently unavailable.`);
    }
    const qty = qtyByItem.get(dbItem.id)!;
    const unitCents = Math.round(Number(dbItem.price) * 100);
    const lineCents = unitCents * qty;
    subtotalCents += lineCents;

    orderItemCreates.push({
      restaurantId,
      menuItemId: dbItem.id,
      itemNameSnapshot: dbItem.name,
      unitPriceSnapshot: (unitCents / 100).toFixed(2),
      quantity: qty,
      lineTotal: (lineCents / 100).toFixed(2),
      isVegSnapshot: dbItem.isVeg,
    });
  }

  return { subtotalCents, orderItemCreates };
}

async function resolveOptionalTableForRestaurant(
  restaurantId: string,
  rawTableToken: string | null | undefined,
  db = defaultPrisma
): Promise<{ tableId: string | null; tableNameSnapshot: string | null }> {
  if (!rawTableToken || rawTableToken.trim().length === 0) {
    return { tableId: null, tableNameSnapshot: null };
  }

  const tokenHash = hashQrToken(rawTableToken.trim());
  const qr = await db.qrToken.findUnique({
    where: { tokenHash },
    include: {
      table: { select: { id: true, tableName: true, isActive: true } },
    },
  });

  if (!qr || !qr.isActive || qr.restaurantId !== restaurantId || !qr.table || !qr.table.isActive) {
    throw new HttpError(400, 'Table QR code is inactive or invalid.');
  }

  return {
    tableId: qr.table.id,
    tableNameSnapshot: qr.table.tableName,
  };
}

export async function createWaiterCall(
  slug: string,
  input: CallWaiterInput,
  db = defaultPrisma
) {
  const restaurant = await db.restaurant.findUnique({
    where: { slug },
    select: { id: true, name: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  const { tableId, tableNameSnapshot } = await resolveOptionalTableForRestaurant(
    restaurant.id,
    input.tableToken,
    db
  );

  // Prevent accidental duplicate requests within 60 seconds for the same table.
  const cooldownCutoff = new Date(Date.now() - 60 * 1000);
  const recentPending = await db.waiterCall.findFirst({
    where: {
      restaurantId: restaurant.id,
      tableId,
      status: 'PENDING',
      createdAt: { gte: cooldownCutoff },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (recentPending) {
    return {
      duplicateCooldown: true,
      message: tableNameSnapshot
        ? `A waiter has already been notified for ${tableNameSnapshot}.`
        : 'A waiter request was already sent recently.',
      waiterCall: {
        id: recentPending.id,
        tableName: recentPending.tableNameSnapshot,
        status: recentPending.status,
        createdAt: recentPending.createdAt,
      },
    };
  }

  const created = await db.waiterCall.create({
    data: {
      restaurantId: restaurant.id,
      tableId,
      tableNameSnapshot,
      note: input.note ?? null,
      status: 'PENDING',
    },
  });

  return {
    duplicateCooldown: false,
    message: tableNameSnapshot
      ? `Waiter notified for ${tableNameSnapshot}.`
      : 'Waiter request sent to the restaurant.',
    waiterCall: {
      id: created.id,
      tableName: created.tableNameSnapshot,
      status: created.status,
      createdAt: created.createdAt,
    },
  };
}

export async function listWaiterCalls(restaurantId: string, db = defaultPrisma) {
  return db.waiterCall.findMany({
    where: { restaurantId },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    take: 50,
  });
}

export async function updateWaiterCallStatus(
  restaurantId: string,
  callId: string,
  status: 'ACKNOWLEDGED' | 'RESOLVED',
  db = defaultPrisma
) {
  const existing = await db.waiterCall.findFirst({
    where: { id: callId, restaurantId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Waiter call not found.');
  }

  return db.waiterCall.update({
    where: { id: callId },
    data: {
      status,
      resolvedAt: status === 'RESOLVED' ? new Date() : null,
    },
  });
}

export async function createPublicOrder(
  slug: string,
  input: Omit<CreateOrderInput, 'couponCode'> & { couponCode?: string | null },
  db = defaultPrisma
) {
  const restaurant = await db.restaurant.findUnique({
    where: { slug },
    select: { id: true, name: true, orderingMode: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }
  if (restaurant.orderingMode !== 'ONLINE') {
    throw new HttpError(400, 'Online ordering is currently disabled for this restaurant.');
  }

  const settings = await ensureRestaurantSettings(restaurant.id, db);
  if (input.paymentMethod === 'PAY_AT_COUNTER' && !settings.allowPayAtCounter) {
    throw new HttpError(400, 'Pay at Counter is currently disabled for this restaurant.');
  }
  if (input.paymentMethod === 'ONLINE' && !settings.allowOnlinePayment) {
    throw new HttpError(400, 'Online payment is currently disabled for this restaurant.');
  }

  const { tableId, tableNameSnapshot } = await resolveOptionalTableForRestaurant(
    restaurant.id,
    input.tableToken,
    db
  );

  const { subtotalCents, orderItemCreates } = await computeValidatedCartItems(
    restaurant.id,
    input.items,
    db
  );

  let discountCents = 0;
  let appliedOfferId: string | null = null;
  let appliedCouponCode: string | null = null;

  if (input.couponCode) {
    const offerResult = await evaluateOfferForSubtotal(
      restaurant.id,
      input.couponCode,
      subtotalCents,
      db
    );
    discountCents = offerResult.discountCents;
    appliedOfferId = offerResult.offerId;
    appliedCouponCode = offerResult.couponCode;
  }

  const { taxCents, totalCents } = computeTaxAndTotalCents(
    subtotalCents,
    discountCents,
    settings
  );

  const subtotalStr = (subtotalCents / 100).toFixed(2);
  const discountStr = (discountCents / 100).toFixed(2);
  const taxStr = (taxCents / 100).toFixed(2);
  const totalStr = (totalCents / 100).toFixed(2);
  const orderRef = `DNV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  let customerId: string | null = null;
  if (input.guestToken) {
    const customer = await getOrCreateGuestCustomer(restaurant.id, input.guestToken, db);
    customerId = customer.id;
  }

  const created = await db.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        restaurantId: restaurant.id,
        tableId,
        customerId,
        tableNameSnapshot,
        orderRef,
        status: 'CONFIRMED',
        paymentMethod: input.paymentMethod,
        subtotal: subtotalStr,
        discountAmount: discountStr,
        taxAmount: taxStr,
        totalAmount: totalStr,
        couponCodeSnapshot: appliedCouponCode,
        offerId: appliedOfferId,
        notes: input.notes ?? null,
        items: {
          create: orderItemCreates,
        },
      },
      include: { items: true },
    });

    if (appliedOfferId) {
      await tx.offer.update({
        where: { id: appliedOfferId },
        data: { usageCount: { increment: 1 } },
      });
    }

    return order;
  });

  return {
    orderRef: created.orderRef,
    status: created.status,
    paymentMethod: created.paymentMethod,
    tableName: created.tableNameSnapshot,
    subtotal: Number(created.subtotal),
    discountAmount: Number(created.discountAmount),
    taxAmount: Number(created.taxAmount),
    totalAmount: Number(created.totalAmount),
    couponCode: created.couponCodeSnapshot,
    createdAt: created.createdAt,
    items: created.items.map((item) => ({
      name: item.itemNameSnapshot,
      unitPrice: Number(item.unitPriceSnapshot),
      quantity: item.quantity,
      lineTotal: Number(item.lineTotal),
      isVeg: item.isVegSnapshot,
    })),
  };
}

export async function previewCartPricing(
  slug: string,
  input: { couponCode: string; items: Array<{ menuItemId: string; quantity: number }> },
  db = defaultPrisma
) {
  const restaurant = await db.restaurant.findUnique({
    where: { slug },
    select: { id: true, orderingMode: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }
  if (restaurant.orderingMode !== 'ONLINE') {
    throw new HttpError(400, 'Online ordering is currently disabled.');
  }

  const [settings, cartCalc] = await Promise.all([
    ensureRestaurantSettings(restaurant.id, db),
    computeValidatedCartItems(restaurant.id, input.items, db),
  ]);

  const offer = await evaluateOfferForSubtotal(
    restaurant.id,
    input.couponCode,
    cartCalc.subtotalCents,
    db
  );

  const { taxCents, totalCents } = computeTaxAndTotalCents(
    cartCalc.subtotalCents,
    offer.discountCents,
    settings
  );

  return {
    couponCode: offer.couponCode,
    offerTitle: offer.title,
    subtotal: Number((cartCalc.subtotalCents / 100).toFixed(2)),
    discountAmount: Number((offer.discountCents / 100).toFixed(2)),
    taxEnabled: settings.taxEnabled,
    taxLabel: settings.taxLabel,
    taxAmount: Number((taxCents / 100).toFixed(2)),
    totalAmount: Number((totalCents / 100).toFixed(2)),
  };
}

export async function getPublicOrderByRef(slug: string, orderRef: string, db = defaultPrisma) {
  const restaurant = await db.restaurant.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  const order = await db.order.findFirst({
    where: { restaurantId: restaurant.id, orderRef },
    include: { items: true },
  });
  if (!order) {
    throw new HttpError(404, 'Order reference not found.');
  }

  return {
    orderRef: order.orderRef,
    status: order.status,
    tableName: order.tableNameSnapshot,
    totalAmount: Number(order.totalAmount),
    createdAt: order.createdAt,
    items: order.items.map((i) => ({
      name: i.itemNameSnapshot,
      unitPrice: Number(i.unitPriceSnapshot),
      quantity: i.quantity,
      lineTotal: Number(i.lineTotal),
      isVeg: i.isVegSnapshot,
    })),
  };
}

export async function listRestaurantOrders(
  restaurantId: string,
  db = defaultPrisma,
  since?: Date
) {
  const orders = await db.order.findMany({
    where: {
      restaurantId,
      ...(since ? { createdAt: { gte: since } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { items: true },
  });

  return orders.map((order) => ({
    ...order,
    subtotal: Number(order.subtotal),
    discountAmount: Number(order.discountAmount),
    taxAmount: Number(order.taxAmount),
    totalAmount: Number(order.totalAmount),
    items: order.items.map((i) => ({
      ...i,
      unitPriceSnapshot: Number(i.unitPriceSnapshot),
      lineTotal: Number(i.lineTotal),
    })),
  }));
}

export async function updateRestaurantOrderStatus(
  restaurantId: string,
  orderId: string,
  status: 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED',
  db = defaultPrisma
) {
  if (!orderId) {
    throw new HttpError(400, 'Order ID is required.');
  }
  const existing = await db.order.findFirst({
    where: { id: orderId, restaurantId },
    select: {
      id: true,
      customerId: true,
      totalAmount: true,
      orderRef: true,
      loyaltyAwarded: true,
    },
  });
  if (!existing) {
    throw new HttpError(404, 'Order not found.');
  }

  const updated = await db.order.update({
    where: { id: orderId },
    data: { status },
  });

  if (status === 'COMPLETED' && !existing.loyaltyAwarded && existing.customerId) {
    const claimed = await db.order.updateMany({
      where: { id: orderId, restaurantId, loyaltyAwarded: false },
      data: { loyaltyAwarded: true },
    });
    if (claimed.count > 0) {
      await awardQualifyingActivity(
        {
          restaurantId,
          customerId: existing.customerId,
          spendAmount: Number(existing.totalAmount),
          orderId: existing.id,
          source: 'ORDER',
          description: `Completed order ${existing.orderRef}`,
        },
        db
      );
    }
  }

  return {
    ...updated,
    subtotal: Number(updated.subtotal),
    totalAmount: Number(updated.totalAmount),
  };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';
import { registerOwnerAndRestaurant } from '../src/services/auth.service.js';
import { registerSchema } from '../src/validators/auth.validator.js';
import { createCategory, createMenuItem, updateMenuItem } from '../src/services/menu.service.js';
import { createTableWithQr } from '../src/services/tableQr.service.js';
import {
  buildDashboardOverview,
  updateRestaurantOrderingMode,
} from '../src/services/restaurant.service.js';
import {
  createPublicOrder,
  createWaiterCall,
  getPublicOrderByRef,
  listRestaurantOrders,
  updateRestaurantOrderStatus,
  updateWaiterCallStatus,
} from '../src/services/order.service.js';
import { callWaiterSchema, createOrderSchema } from '../src/validators/order.validator.js';

test('Phase 4 Validation: rejects empty cart or invalid quantity', () => {
  assert.equal(createOrderSchema.safeParse({ items: [] }).success, false);
  assert.equal(
    createOrderSchema.safeParse({ items: [{ menuItemId: 'x', quantity: 0 }] }).success,
    false
  );
  assert.equal(callWaiterSchema.safeParse({ note: 'Water please' }).success, true);
});

test('Phase 4 Live Supabase Integration: Mode A Call Waiter, Mode B Orders, Snapshots & Overview', async (t) => {
  const suffix = Date.now();
  const email = `qa_p4_${suffix}@dinovo.test`;

  t.after(async () => {
    await prisma.owner.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  const { restaurant } = await registerOwnerAndRestaurant(
    registerSchema.parse({
      restaurantName: `Phase4 Bistro ${suffix}`,
      ownerName: 'Owner P4',
      email,
      mobile: '',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    })
  );

  const cat = await createCategory(restaurant.id, {
    name: 'Beverages',
    description: null,
    displayOrder: 1,
    isActive: true,
  });

  const chai = await createMenuItem(restaurant.id, {
    categoryId: cat.id,
    name: 'Masala Chai',
    description: 'Fresh ginger cardamom tea',
    price: 80,
    imageUrl: null,
    isVeg: true,
    isAvailable: true,
    isRecommended: true,
    displayOrder: 1,
  });

  const outDish = await createMenuItem(restaurant.id, {
    categoryId: cat.id,
    name: 'Sold Out Cake',
    description: null,
    price: 150,
    imageUrl: null,
    isVeg: true,
    isAvailable: false,
    isRecommended: false,
    displayOrder: 2,
  });

  const table1 = await createTableWithQr(
    restaurant.id,
    { tableName: 'Table 1', capacity: 4 },
    'http://127.0.0.1:5173'
  );
  const tableToken = new URL(table1.qrUrl!).searchParams.get('table')!;

  // 1. Mode A (MANUAL): online order rejected
  await assert.rejects(
    () =>
      createPublicOrder(restaurant.slug, {
        tableToken,
        paymentMethod: 'PAY_AT_COUNTER',
        notes: null,
        items: [{ menuItemId: chai.id, quantity: 1 }],
      }),
    (err: any) => err.status === 400
  );

  // 2. Mode A Call Waiter works + duplicate cooldown triggers on immediate repeat
  const call1 = await createWaiterCall(restaurant.slug, {
    tableToken,
    note: 'Menu check',
  });
  assert.equal(call1.duplicateCooldown, false);
  assert.equal(call1.waiterCall.tableName, 'Table 1');

  const callRepeat = await createWaiterCall(restaurant.slug, {
    tableToken,
    note: null,
  });
  assert.equal(callRepeat.duplicateCooldown, true);

  // Invalid table token rejected
  await assert.rejects(
    () =>
      createWaiterCall(restaurant.slug, {
        tableToken: 'invalid-token-value',
        note: null,
      }),
    (err: any) => err.status === 400
  );

  await updateWaiterCallStatus(restaurant.id, call1.waiterCall.id, 'RESOLVED');

  // 3. Switch to Mode B (ONLINE)
  await updateRestaurantOrderingMode(restaurant.id, { orderingMode: 'ONLINE' });

  // Unavailable item rejected
  await assert.rejects(
    () =>
      createPublicOrder(restaurant.slug, {
        tableToken,
        paymentMethod: 'PAY_AT_COUNTER',
        notes: null,
        items: [{ menuItemId: outDish.id, quantity: 1 }],
      }),
    (err: any) => err.status === 400
  );

  // Valid table order succeeds with server-calculated Decimal prices
  const order1 = await createPublicOrder(restaurant.slug, {
    tableToken,
    paymentMethod: 'PAY_AT_COUNTER',
    notes: 'Less sugar',
    items: [{ menuItemId: chai.id, quantity: 2 }],
  });
  assert.ok(order1.orderRef.startsWith('DNV-'));
  assert.equal(order1.tableName, 'Table 1');
  assert.equal(order1.totalAmount, 160);

  // General QR order (no tableToken) succeeds with null tableName
  const generalOrder = await createPublicOrder(restaurant.slug, {
    tableToken: null,
    paymentMethod: 'ONLINE',
    notes: null,
    items: [{ menuItemId: chai.id, quantity: 1 }],
  });
  assert.equal(generalOrder.tableName, null);
  assert.equal(generalOrder.totalAmount, 80);

  // 4. Price snapshot check: change Masala Chai price to 100 -> existing order remains 80/160
  await updateMenuItem(restaurant.id, chai.id, { price: 100 });
  const fetchedOrder1 = await getPublicOrderByRef(restaurant.slug, order1.orderRef);
  assert.equal(fetchedOrder1.totalAmount, 160);
  assert.equal(fetchedOrder1.items[0].unitPrice, 80);

  // 5. Dashboard order status update + real ONLINE overview metrics
  const allOrders = await listRestaurantOrders(restaurant.id);
  assert.equal(allOrders.length, 2);
  await updateRestaurantOrderStatus(restaurant.id, allOrders[0].id, 'PREPARING');

  const onlineOverview = await buildDashboardOverview(restaurant.id);
  assert.equal(onlineOverview.metrics.totalOrders.available, true);
  assert.equal(onlineOverview.metrics.totalOrders.value, 2);
  assert.equal(onlineOverview.metrics.totalRevenue.value, '₹240.00');
  assert.equal(onlineOverview.popularItems[0].name, 'Masala Chai');
  assert.equal(onlineOverview.popularItems[0].count, 3);
});

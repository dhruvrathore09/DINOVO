import test from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';
import { registerOwnerAndRestaurant } from '../src/services/auth.service.js';
import { registerSchema } from '../src/validators/auth.validator.js';
import { createCategory, createMenuItem } from '../src/services/menu.service.js';
import {
  buildDashboardOverview,
  updateRestaurantOrderingMode,
} from '../src/services/restaurant.service.js';
import { createPublicOrder } from '../src/services/order.service.js';
import { getCustomerLoyaltyPortal, verifyManualVisitByOwner } from '../src/services/loyalty.service.js';
import { createPublicReview } from '../src/services/review.service.js';
import {
  buildRestaurantAnalytics,
  generateAiBusinessSummary,
} from '../src/services/analytics.service.js';

test('Phase 7 Live Supabase Integration: Grounded Manual-Mode & Online-Mode Analytics + Combos + AI Brief', async (t) => {
  const suffix = Date.now();
  const email = `qa_p7_${suffix}@dinovo.test`;

  t.after(async () => {
    await prisma.owner.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  const { restaurant } = await registerOwnerAndRestaurant(
    registerSchema.parse({
      restaurantName: `Phase7 Cafe ${suffix}`,
      ownerName: 'Owner P7',
      email,
      mobile: '',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    })
  );

  const catSnacks = await createCategory(restaurant.id, {
    name: 'Snacks & Tea',
    description: null,
    displayOrder: 1,
    isActive: true,
  });

  const chai = await createMenuItem(restaurant.id, {
    categoryId: catSnacks.id,
    name: 'Masala Chai',
    description: null,
    price: 50,
    imageUrl: null,
    isVeg: true,
    isAvailable: true,
    isRecommended: true,
    displayOrder: 1,
  });

  const samosa = await createMenuItem(restaurant.id, {
    categoryId: catSnacks.id,
    name: 'Samosa',
    description: null,
    price: 40,
    imageUrl: null,
    isVeg: true,
    isAvailable: true,
    isRecommended: false,
    displayOrder: 2,
  });

  const lassi = await createMenuItem(restaurant.id, {
    categoryId: catSnacks.id,
    name: 'Mango Lassi',
    description: null,
    price: 90,
    imageUrl: null,
    isVeg: true,
    isAvailable: false,
    isRecommended: false,
    displayOrder: 3,
  });

  // Add 1 verified customer visit and 1 review while in MANUAL mode
  const portal = await getCustomerLoyaltyPortal(restaurant.slug);
  await verifyManualVisitByOwner(restaurant.id, {
    customerIdentifier: portal.customer.guestCode,
    spendAmount: 180,
  });
  await createPublicReview(restaurant.slug, {
    guestToken: portal.customer.guestToken,
    reviewerName: 'Kavya',
    rating: 5,
    comment: 'Loved the fresh snacks!',
  });

  // 1. MANUAL mode boundary: MUST NOT fabricate order or revenue stats
  const manualAnalytics = await buildRestaurantAnalytics(restaurant.id, 30);
  assert.equal(manualAnalytics.orderAnalytics.available, false);
  assert.equal(manualAnalytics.menuInsights.vegCount, 3);
  assert.equal(manualAnalytics.menuInsights.unavailableCount, 1);
  assert.equal(manualAnalytics.engagementInsights.totalReviews, 1);
  assert.equal(manualAnalytics.engagementInsights.averageRating, 5);
  assert.equal(manualAnalytics.engagementInsights.totalCustomers, 1);
  assert.ok(manualAnalytics.insights.some((i) => i.category === 'MODE_NOTICE'));

  const manualAi = await generateAiBusinessSummary(restaurant.id, 30);
  assert.ok(manualAi.summary.includes('Manual Waiter Ordering'));
  assert.ok(manualAi.recommendations.length > 0);

  // 2. ONLINE mode analytics: real orders, best/least sellers, dish pairings, overview dailyTrends
  await updateRestaurantOrderingMode(restaurant.id, { orderingMode: 'ONLINE' });

  await createPublicOrder(restaurant.slug, {
    paymentMethod: 'PAY_AT_COUNTER',
    notes: null,
    items: [
      { menuItemId: chai.id, quantity: 2 },
      { menuItemId: samosa.id, quantity: 1 },
    ],
  });

  await createPublicOrder(restaurant.slug, {
    paymentMethod: 'PAY_AT_COUNTER',
    notes: null,
    items: [
      { menuItemId: chai.id, quantity: 1 },
      { menuItemId: samosa.id, quantity: 1 },
    ],
  });

  const onlineAnalytics = await buildRestaurantAnalytics(restaurant.id, 30);
  assert.equal(onlineAnalytics.orderAnalytics.available, true);
  if (onlineAnalytics.orderAnalytics.available) {
    assert.equal(onlineAnalytics.orderAnalytics.totalOrders, 2);
    assert.equal(onlineAnalytics.orderAnalytics.totalRevenue, 230); // (100+40) + (50+40) = 230
    assert.equal(onlineAnalytics.orderAnalytics.bestSellingItems[0].name, 'Masala Chai');
    assert.equal(onlineAnalytics.orderAnalytics.bestSellingItems[0].quantity, 3);
    assert.ok(
      onlineAnalytics.orderAnalytics.leastSellingItems.some(
        (i) => i.name === lassi.name && i.quantity === 0
      )
    );
    assert.equal(onlineAnalytics.orderAnalytics.frequentCombos[0].pair, 'Masala Chai + Samosa');
    assert.equal(onlineAnalytics.orderAnalytics.frequentCombos[0].count, 2);
  }

  const onlineAi = await generateAiBusinessSummary(restaurant.id, 30);
  assert.ok(onlineAi.summary.includes('230.00'));
  assert.ok(onlineAi.recommendations.some((r) => r.includes('Masala Chai')));

  const overview = await buildDashboardOverview(restaurant.id);
  assert.ok(Array.isArray(overview.dailyTrends));
  assert.equal(overview.dailyTrends.length, 7);
});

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
import {
  createPublicOrder,
  listRestaurantOrders,
  updateRestaurantOrderStatus,
} from '../src/services/order.service.js';
import {
  getCustomerLoyaltyPortal,
  listRestaurantCustomers,
  recoverOrBindCustomerMobile,
  redeemRewardMilestone,
  verifyManualVisitByOwner,
} from '../src/services/loyalty.service.js';
import {
  createPublicReview,
  listDashboardReviews,
  listPublicReviews,
  replyToReview,
} from '../src/services/review.service.js';
import {
  createReviewSchema,
  recoverCustomerSchema,
  redeemMilestoneSchema,
  verifyManualVisitSchema,
} from '../src/validators/engagement.validator.js';

test('Phase 5 Validation: enforces ratings, mobile format, and redemption payloads', () => {
  assert.equal(createReviewSchema.safeParse({ rating: 6, comment: 'Too high' }).success, false);
  assert.equal(createReviewSchema.safeParse({ rating: 0 }).success, false);
  assert.equal(createReviewSchema.safeParse({ rating: 5, reviewerName: '' }).success, true);

  assert.equal(recoverCustomerSchema.safeParse({ mobile: '123' }).success, false);
  assert.equal(recoverCustomerSchema.safeParse({ mobile: '+91 98765 43210' }).success, true);

  assert.equal(
    redeemMilestoneSchema.safeParse({ guestToken: '', milestoneId: 'm1' }).success,
    false
  );
  assert.equal(verifyManualVisitSchema.safeParse({ customerIdentifier: 'A' }).success, false);
});

test('Phase 5 Live Supabase Integration: Loyalty, Anti-Abuse, Isolation, Orders & Reviews', async (t) => {
  const suffix = Date.now();
  const emailA = `qa_p5_a_${suffix}@dinovo.test`;
  const emailB = `qa_p5_b_${suffix}@dinovo.test`;

  t.after(async () => {
    await prisma.owner.deleteMany({ where: { email: { in: [emailA, emailB] } } });
    await prisma.$disconnect();
  });

  const regA = await registerOwnerAndRestaurant(
    registerSchema.parse({
      restaurantName: `Phase5 Cafe A ${suffix}`,
      ownerName: 'Owner A',
      email: emailA,
      mobile: '',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    })
  );

  const regB = await registerOwnerAndRestaurant(
    registerSchema.parse({
      restaurantName: `Phase5 Bistro B ${suffix}`,
      ownerName: 'Owner B',
      email: emailB,
      mobile: '',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    })
  );

  const restA = regA.restaurant;
  const restB = regB.restaurant;

  // 1. Repeated guest portal reads must NOT grant points or visits
  const portal1 = await getCustomerLoyaltyPortal(restA.slug);
  assert.equal(portal1.customer.loyaltyPoints, 0);
  assert.equal(portal1.customer.totalVisits, 0);
  const guestTokenA = portal1.customer.guestToken;
  const guestCodeA = portal1.customer.guestCode;

  const portal2 = await getCustomerLoyaltyPortal(restA.slug, guestTokenA);
  assert.equal(portal2.customer.guestCode, guestCodeA);
  assert.equal(portal2.customer.loyaltyPoints, 0);
  assert.equal(portal2.customer.totalVisits, 0);

  // 2. Mode A Manual Visit Verification awards visit + spend points; same-day repeat does NOT inflate visits
  const visit1 = await verifyManualVisitByOwner(restA.id, {
    customerIdentifier: guestCodeA,
    spendAmount: 350,
    note: 'Lunch table bill',
  });
  assert.equal(visit1.visitCounted, true);
  assert.equal(visit1.pointsAwarded, 25); // 10 visit + floor(350/100)*5

  const visit2SameDay = await verifyManualVisitByOwner(restA.id, {
    customerIdentifier: guestCodeA,
    spendAmount: 100,
    note: 'Evening coffee',
  });
  assert.equal(visit2SameDay.visitCounted, false);
  assert.equal(visit2SameDay.pointsAwarded, 5); // spend points only, no duplicate visit points

  const portalAfterVisits = await getCustomerLoyaltyPortal(restA.slug, guestTokenA);
  assert.equal(portalAfterVisits.customer.loyaltyPoints, 30);
  assert.equal(portalAfterVisits.customer.totalVisits, 1);
  assert.equal(portalAfterVisits.customer.currentStreak, 1);

  // 3. Mobile binding & identity recovery
  const bindRes = await recoverOrBindCustomerMobile(restA.slug, {
    guestToken: guestTokenA,
    mobile: '9876543210',
    name: 'Aarav',
  });
  assert.equal(bindRes.recovered, false);
  assert.equal(bindRes.guestToken, guestTokenA);

  const recoverRes = await recoverOrBindCustomerMobile(restA.slug, {
    mobile: '9876543210',
  });
  assert.equal(recoverRes.recovered, true);
  assert.equal(recoverRes.guestToken, guestTokenA);

  // 4. Atomic reward redemption & insufficient points guard
  const costlyReward = await prisma.rewardMilestone.create({
    data: {
      restaurantId: restA.id,
      title: 'VIP Dinner',
      pointsRequired: 100,
      rewardValue: 'Free Main Course',
      isActive: true,
    },
  });
  const chaiReward = await prisma.rewardMilestone.create({
    data: {
      restaurantId: restA.id,
      title: 'Free Cutting Chai',
      pointsRequired: 10,
      rewardValue: '1 Free Chai',
      isActive: true,
    },
  });

  await assert.rejects(
    () => redeemRewardMilestone(restA.slug, guestTokenA, costlyReward.id),
    (err: any) => err.status === 400
  );

  const redeemed = await redeemRewardMilestone(restA.slug, guestTokenA, chaiReward.id);
  assert.ok(redeemed.redemptionCode.startsWith('RWD-'));
  assert.equal(redeemed.status, 'ISSUED');

  const portalAfterRedeem = await getCustomerLoyaltyPortal(restA.slug, guestTokenA);
  assert.equal(portalAfterRedeem.customer.loyaltyPoints, 20);

  // 5. Strict restaurant-level loyalty isolation (Rest A guestCode cannot be verified in Rest B)
  await assert.rejects(
    () =>
      verifyManualVisitByOwner(restB.id, {
        customerIdentifier: guestCodeA,
        spendAmount: 200,
      }),
    (err: any) => err.status === 404
  );

  // 6. Mode B Online Ordering: loyalty awarded ONLY when order becomes COMPLETED, and never twice
  await updateRestaurantOrderingMode(restB.id, { orderingMode: 'ONLINE' });
  const catB = await createCategory(restB.id, {
    name: 'Mains',
    description: null,
    displayOrder: 1,
    isActive: true,
  });
  const dishB = await createMenuItem(restB.id, {
    categoryId: catB.id,
    name: 'Paneer Tikka',
    description: null,
    price: 250,
    imageUrl: null,
    isVeg: true,
    isAvailable: true,
    isRecommended: true,
    displayOrder: 1,
  });

  const portalB = await getCustomerLoyaltyPortal(restB.slug);
  await createPublicOrder(restB.slug, {
    guestToken: portalB.customer.guestToken,
    paymentMethod: 'PAY_AT_COUNTER',
    notes: null,
    items: [{ menuItemId: dishB.id, quantity: 1 }],
  });

  const beforeComplete = await getCustomerLoyaltyPortal(restB.slug, portalB.customer.guestToken);
  assert.equal(beforeComplete.customer.loyaltyPoints, 0);

  const ordersB = await listRestaurantOrders(restB.id);
  assert.equal(ordersB.length, 1);

  await updateRestaurantOrderStatus(restB.id, ordersB[0].id, 'COMPLETED');
  await updateRestaurantOrderStatus(restB.id, ordersB[0].id, 'COMPLETED'); // idempotency check

  const afterComplete = await getCustomerLoyaltyPortal(restB.slug, portalB.customer.guestToken);
  assert.equal(afterComplete.customer.loyaltyPoints, 20); // 10 visit + floor(250/100)*5 = 20
  assert.equal(afterComplete.customer.totalVisits, 1);

  const customersB = await listRestaurantCustomers(restB.id);
  assert.equal(customersB.customers.length, 1);
  assert.equal(customersB.customers[0].orders.length, 1);

  const overviewA = await buildDashboardOverview(restA.id);
  assert.equal(overviewA.metrics.totalCustomers.value, 1);

  // 7. Reviews & owner reply + tenant isolation
  const createdReview = await createPublicReview(restA.slug, {
    guestToken: guestTokenA,
    reviewerName: 'Aarav',
    rating: 5,
    comment: 'Great chai and fast service!',
  });

  await assert.rejects(
    () => replyToReview(restB.id, createdReview.id, 'Unauthorized reply'),
    (err: any) => err.status === 404
  );

  const replied = await replyToReview(restA.id, createdReview.id, 'Thank you Aarav!');
  assert.equal(replied.ownerReply, 'Thank you Aarav!');

  const pubReviewsA = await listPublicReviews(restA.slug);
  assert.equal(pubReviewsA.averageRating, 5);
  assert.equal(pubReviewsA.totalReviews, 1);
  assert.equal(pubReviewsA.reviews[0].ownerReply, 'Thank you Aarav!');

  const dashReviewsA = await listDashboardReviews(restA.id);
  assert.equal(dashReviewsA.reviews.length, 1);
});

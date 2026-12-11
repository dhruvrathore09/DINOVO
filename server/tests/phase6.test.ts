import test from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';
import { registerOwnerAndRestaurant } from '../src/services/auth.service.js';
import { registerSchema } from '../src/validators/auth.validator.js';
import { createCategory, createMenuItem } from '../src/services/menu.service.js';
import { updateRestaurantOrderingMode } from '../src/services/restaurant.service.js';
import { createPublicOrder, previewCartPricing } from '../src/services/order.service.js';
import {
  changeSubscriptionPlan,
  createOffer,
  createStaff,
  createSupportTicket,
  deleteStaff,
  getFullSettingsBundle,
  listStaff,
  updateNotificationSettings,
  updateOffer,
  updatePaymentSettings,
  updateQrSettings,
  updateStaff,
  updateTaxSettings,
  updateThemeSettings,
} from '../src/services/management.service.js';
import {
  createOfferSchema,
  createStaffSchema,
  createSupportTicketSchema,
  updatePaymentSettingsSchema,
  updateTaxSettingsSchema,
  updateThemeSchema,
} from '../src/validators/management.validator.js';

test('Phase 6 Validation: enforces staff, offer, theme, payment, tax, and support rules', () => {
  assert.equal(createStaffSchema.safeParse({ name: 'A', role: 'MANAGER' }).success, false);
  assert.equal(createStaffSchema.safeParse({ name: 'Rohan', role: 'CASHIER' }).success, true);

  assert.equal(
    createOfferSchema.safeParse({
      title: 'Over 100%',
      discountType: 'PERCENTAGE',
      discountValue: 120,
    }).success,
    false
  );
  assert.equal(
    createOfferSchema.safeParse({
      title: 'Invalid code chars',
      discountType: 'FIXED',
      discountValue: 50,
      couponCode: 'A B!',
    }).success,
    false
  );

  assert.equal(
    updateThemeSchema.safeParse({
      themePreset: 'dinovo-navy',
      primaryColor: 'not-a-hex',
      accentColor: '#87A7D0',
      fontPreference: 'modern',
      showFoodImages: true,
    }).success,
    false
  );

  assert.equal(
    updatePaymentSettingsSchema.safeParse({
      allowPayAtCounter: false,
      allowOnlinePayment: false,
    }).success,
    false
  );

  assert.equal(
    updateTaxSettingsSchema.safeParse({
      taxEnabled: true,
      taxLabel: 'GST',
      taxRate: 75,
    }).success,
    false
  );

  assert.equal(
    createSupportTicketSchema.safeParse({
      subject: 'Hi',
      category: 'MENU_QR',
      message: 'short',
    }).success,
    false
  );
});

test('Phase 6 Live Supabase Integration: Staff, Offers/Coupons, Tax Checkout, Settings & Support', async (t) => {
  const suffix = Date.now();
  const emailA = `qa_p6_a_${suffix}@dinovo.test`;
  const emailB = `qa_p6_b_${suffix}@dinovo.test`;

  t.after(async () => {
    await prisma.owner.deleteMany({ where: { email: { in: [emailA, emailB] } } });
    await prisma.$disconnect();
  });

  const regA = await registerOwnerAndRestaurant(
    registerSchema.parse({
      restaurantName: `Phase6 Kitchen A ${suffix}`,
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
      restaurantName: `Phase6 Kitchen B ${suffix}`,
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

  // 1. Staff Management CRUD + Cross-tenant isolation
  const cashier = await createStaff(restA.id, {
    name: 'Meera Nair',
    role: 'CASHIER',
    mobile: '9876543210',
    email: 'meera@kitchen.test',
  });
  assert.equal(cashier.isActive, true);

  const updatedStaff = await updateStaff(restA.id, cashier.id, { isActive: false });
  assert.equal(updatedStaff.isActive, false);

  await assert.rejects(
    () => deleteStaff(restB.id, cashier.id),
    (err: any) => err.status === 404
  );

  const listA = await listStaff(restA.id);
  assert.equal(listA.length, 1);
  await deleteStaff(restA.id, cashier.id);
  assert.equal((await listStaff(restA.id)).length, 0);

  // 2. Offers, Duplicate Coupon Guard, Payment Method Enforcement & Tax Calculation in Checkout
  const offer = await createOffer(restA.id, {
    title: 'Festival 20% Off',
    discountType: 'PERCENTAGE',
    discountValue: 20,
    couponCode: 'FEST20',
    minOrderAmount: 100,
    maxDiscount: 60,
    isActive: true,
  });

  await assert.rejects(
    () =>
      createOffer(restA.id, {
        title: 'Duplicate Code',
        discountType: 'FIXED',
        discountValue: 25,
        couponCode: 'fest20',
      }),
    (err: any) => err.status === 409
  );

  const expiredOffer = await createOffer(restA.id, {
    title: 'Expired Promo',
    discountType: 'FIXED',
    discountValue: 50,
    couponCode: 'EXPIRED50',
    endsAt: new Date('2020-01-01T00:00:00Z'),
    isActive: true,
  });

  await updateRestaurantOrderingMode(restA.id, { orderingMode: 'ONLINE' });
  const cat = await createCategory(restA.id, {
    name: 'Main Course',
    description: null,
    displayOrder: 1,
    isActive: true,
  });
  const paneer = await createMenuItem(restA.id, {
    categoryId: cat.id,
    name: 'Paneer Makhani',
    description: null,
    price: 200,
    imageUrl: null,
    isVeg: true,
    isAvailable: true,
    isRecommended: true,
    displayOrder: 1,
  });

  // Enable 5% GST and explicitly disable Online Payment
  await updateTaxSettings(restA.id, {
    taxEnabled: true,
    taxLabel: 'GST',
    taxRate: 5,
    gstNumber: '27AAAAA0000A1Z5',
    invoiceFooter: 'Thank you!',
  });
  await updatePaymentSettings(restA.id, {
    allowPayAtCounter: true,
    allowOnlinePayment: false,
    upiId: null,
    paymentNote: null,
  });

  // Disabled payment method rejected
  await assert.rejects(
    () =>
      createPublicOrder(restA.slug, {
        paymentMethod: 'ONLINE',
        notes: null,
        items: [{ menuItemId: paneer.id, quantity: 1 }],
      }),
    (err: any) => err.status === 400
  );

  // Expired coupon rejected
  await assert.rejects(
    () =>
      previewCartPricing(restA.slug, {
        couponCode: expiredOffer.couponCode!,
        items: [{ menuItemId: paneer.id, quantity: 1 }],
      }),
    (err: any) => err.status === 400
  );

  // Valid coupon preview & checkout: subtotal=200, 20% off=40, net=160, 5% GST=8, total=168
  const preview = await previewCartPricing(restA.slug, {
    couponCode: 'FEST20',
    items: [{ menuItemId: paneer.id, quantity: 1 }],
  });
  assert.equal(preview.subtotal, 200);
  assert.equal(preview.discountAmount, 40);
  assert.equal(preview.taxAmount, 8);
  assert.equal(preview.totalAmount, 168);

  const createdOrder = await createPublicOrder(restA.slug, {
    couponCode: 'FEST20',
    paymentMethod: 'PAY_AT_COUNTER',
    notes: null,
    items: [{ menuItemId: paneer.id, quantity: 1 }],
  });
  assert.equal(createdOrder.subtotal, 200);
  assert.equal(createdOrder.discountAmount, 40);
  assert.equal(createdOrder.taxAmount, 8);
  assert.equal(createdOrder.totalAmount, 168);
  assert.equal(createdOrder.couponCode, 'FEST20');

  // Toggle offer inactive and ensure further use fails
  await updateOffer(restA.id, offer.id, { isActive: false });
  await assert.rejects(
    () =>
      previewCartPricing(restA.slug, {
        couponCode: 'FEST20',
        items: [{ menuItemId: paneer.id, quantity: 1 }],
      }),
    (err: any) => err.status === 400
  );

  // 3. Remaining Settings Subsections + Subscription + Support Ticket
  await updateThemeSettings(restA.id, {
    themePreset: 'warm-espresso',
    primaryColor: '#2D1E17',
    accentColor: '#D4A373',
    fontPreference: 'classic',
    showFoodImages: false,
  });
  await updatePaymentSettings(restA.id, {
    allowPayAtCounter: true,
    allowOnlinePayment: true,
    upiId: 'kitchen@upi',
    paymentNote: 'UPI accepted',
  });
  await updateNotificationSettings(restA.id, {
    notifyOnOrder: true,
    notifyOnWaiterCall: true,
    notifyOnReview: false,
    notifyLowRatingAlert: true,
  });
  await updateQrSettings(restA.id, {
    qrShowRestaurantName: true,
    qrShowTableName: true,
    qrFooterText: 'Scan for fresh menu',
    qrPrintSize: 'LARGE',
  });

  const subRes = await changeSubscriptionPlan(restA.id, {
    subscriptionPlan: 'BASIC',
    billingCycle: 'MONTHLY',
  });
  assert.equal(subRes.settings.subscriptionPlan, 'BASIC');
  assert.equal(subRes.settings.subscriptionStatus, 'ACTIVE');

  await createSupportTicket(restA.id, {
    subject: 'Printer setup question',
    category: 'MENU_QR',
    message: 'How do we configure large standee QR prints?',
  });

  const bundle = await getFullSettingsBundle(restA.id);
  assert.equal(bundle.settings.themePreset, 'warm-espresso');
  assert.equal(bundle.settings.allowOnlinePayment, true);
  assert.equal(bundle.settings.subscriptionPlan, 'BASIC');
  assert.equal(bundle.billingRecords.length, 1);
  assert.equal(bundle.supportTickets.length, 1);
  assert.equal(bundle.offers.find((o) => o.id === offer.id)?.usageCount, 1);
});

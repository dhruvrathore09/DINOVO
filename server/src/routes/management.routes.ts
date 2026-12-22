import { Router } from 'express';
import { HttpError } from '../lib/httpError.js';
import { getRestaurantPlan, requireProPlan } from '../lib/plan.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import {
  changeSubscriptionPlan,
  createOffer,
  createStaff,
  createSupportTicket,
  decideProPaymentRequest,
  DEFAULT_ROLE_PERMISSIONS,
  deleteOffer,
  deleteStaff,
  getFullSettingsBundle,
  listOffers,
  listProPaymentRequests,
  listStaff,
  requireFounderAccess,
  submitProPaymentRequest,
  updateNotificationSettings,
  updateOffer,
  updatePaymentSettings,
  updateQrSettings,
  updateStaff,
  updateTaxSettings,
  updateThemeSettings,
} from '../services/management.service.js';
import {
  createOfferSchema,
  createStaffSchema,
  createSupportTicketSchema,
  proApprovalDecisionSchema,
  proCheckoutSchema,
  updateNotificationSettingsSchema,
  updateOfferSchema,
  updatePaymentSettingsSchema,
  updateQrSettingsSchema,
  updateStaffSchema,
  updateSubscriptionSchema,
  updateTaxSettingsSchema,
  updateThemeSchema,
} from '../validators/management.validator.js';

export const managementRouter = Router();

managementRouter.use(requireAuth);

// ---------- STAFF MANAGEMENT ----------

managementRouter.get('/staff', async (req, res, next) => {
  try {
    const staff = await listStaff(req.auth!.restaurantId);
    res.json({ staff, defaultPermissionsByRole: DEFAULT_ROLE_PERMISSIONS });
  } catch (err) {
    next(err);
  }
});

managementRouter.post('/staff', async (req, res, next) => {
  try {
    const input = createStaffSchema.parse(req.body);
    const member = await createStaff(req.auth!.restaurantId, input);
    res.status(201).json({ message: 'Staff member added.', member });
  } catch (err) {
    next(err);
  }
});

managementRouter.patch('/staff/:id', async (req, res, next) => {
  try {
    const input = updateStaffSchema.parse(req.body);
    const member = await updateStaff(req.auth!.restaurantId, req.params.id, input);
    res.json({ message: 'Staff member updated.', member });
  } catch (err) {
    next(err);
  }
});

managementRouter.delete('/staff/:id', async (req, res, next) => {
  try {
    await deleteStaff(req.auth!.restaurantId, req.params.id);
    res.json({ message: 'Staff member removed.' });
  } catch (err) {
    next(err);
  }
});

// ---------- OFFERS & DISCOUNTS ----------

managementRouter.get('/offers', async (req, res, next) => {
  try {
    const offers = await listOffers(req.auth!.restaurantId);
    res.json({ offers });
  } catch (err) {
    next(err);
  }
});

managementRouter.post('/offers', async (req, res, next) => {
  try {
    const input = createOfferSchema.parse(req.body);
    const offer = await createOffer(req.auth!.restaurantId, input);
    res.status(201).json({ message: 'Offer created.', offer });
  } catch (err) {
    next(err);
  }
});

managementRouter.patch('/offers/:id', async (req, res, next) => {
  try {
    const input = updateOfferSchema.parse(req.body);
    const offer = await updateOffer(req.auth!.restaurantId, req.params.id, input);
    res.json({ message: 'Offer updated.', offer });
  } catch (err) {
    next(err);
  }
});

managementRouter.delete('/offers/:id', async (req, res, next) => {
  try {
    await deleteOffer(req.auth!.restaurantId, req.params.id);
    res.json({ message: 'Offer deleted.' });
  } catch (err) {
    next(err);
  }
});

// ---------- SETTINGS BUNDLE & SUBSECTIONS ----------

managementRouter.get('/settings/bundle', async (req, res, next) => {
  try {
    const bundle = await getFullSettingsBundle(req.auth!.restaurantId);
    res.json(bundle);
  } catch (err) {
    next(err);
  }
});

managementRouter.patch('/settings/theme', async (req, res, next) => {
  try {
    const input = updateThemeSchema.parse(req.body);
    const settings = await updateThemeSettings(req.auth!.restaurantId, input);
    res.json({ message: 'Theme & appearance updated.', settings });
  } catch (err) {
    next(err);
  }
});

managementRouter.patch('/settings/payments', async (req, res, next) => {
  try {
    await requireProPlan(req.auth!.restaurantId, 'Payment & UPI Settings');
    const input = updatePaymentSettingsSchema.parse(req.body);
    const settings = await updatePaymentSettings(req.auth!.restaurantId, input);
    res.json({ message: 'Payment settings updated.', settings });
  } catch (err) {
    next(err);
  }
});

managementRouter.patch('/settings/notifications', async (req, res, next) => {
  try {
    await requireProPlan(req.auth!.restaurantId, 'Notification Controls');
    const input = updateNotificationSettingsSchema.parse(req.body);
    const settings = await updateNotificationSettings(req.auth!.restaurantId, input);
    res.json({ message: 'Notification preferences saved.', settings });
  } catch (err) {
    next(err);
  }
});

managementRouter.patch('/settings/tax', async (req, res, next) => {
  try {
    await requireProPlan(req.auth!.restaurantId, 'Tax & GST Settings');
    const input = updateTaxSettingsSchema.parse(req.body);
    const settings = await updateTaxSettings(req.auth!.restaurantId, input);
    res.json({ message: 'Tax & invoice settings updated.', settings });
  } catch (err) {
    next(err);
  }
});

managementRouter.patch('/settings/qr', async (req, res, next) => {
  try {
    const input = updateQrSettingsSchema.parse(req.body);
    const settings = await updateQrSettings(req.auth!.restaurantId, input);
    res.json({ message: 'QR Code preferences updated.', settings });
  } catch (err) {
    next(err);
  }
});

managementRouter.patch('/settings/subscription', async (req, res, next) => {
  try {
    const input = updateSubscriptionSchema.parse(req.body);
    if (input.subscriptionPlan === 'PREMIUM') {
      const currentPlan = await getRestaurantPlan(req.auth!.restaurantId);
      if (currentPlan.planTier !== 'PRO') {
        throw new HttpError(
          402,
          'Complete payment on the Pro Upgrade page to activate Dinovo Pro.'
        );
      }
    }
    const result = await changeSubscriptionPlan(req.auth!.restaurantId, input);
    res.json({
      message: `Subscription updated to ${result.settings.subscriptionPlan === 'PREMIUM' ? 'Dinovo Pro' : 'Dinovo Free'}.`,
      ...result,
    });
  } catch (err) {
    next(err);
  }
});

managementRouter.get('/billing/pro-status', async (req, res, next) => {
  try {
    const latestRequest = await prisma.billingRecord.findFirst({
      where: {
        restaurantId: req.auth!.restaurantId,
        plan: 'PREMIUM',
      },
      orderBy: { recordedAt: 'desc' },
    });
    res.json({ latestRequest });
  } catch (err) {
    next(err);
  }
});

managementRouter.post('/billing/pro-checkout', async (req, res, next) => {
  try {
    const input = proCheckoutSchema.parse(req.body);
    const result = await submitProPaymentRequest(req.auth!.restaurantId, input);
    res.status(202).json({
      message:
        'Payment details submitted! Your account stays on Free until payment is verified and accepted.',
      ...result,
    });
  } catch (err) {
    next(err);
  }
});

managementRouter.get('/admin/pro-requests', async (req, res, next) => {
  try {
    await requireFounderAccess(req.auth!.ownerId);
    const requests = await listProPaymentRequests();
    res.json({ requests });
  } catch (err) {
    next(err);
  }
});

managementRouter.post('/admin/pro-requests/:id/decision', async (req, res, next) => {
  try {
    await requireFounderAccess(req.auth!.ownerId);
    const input = proApprovalDecisionSchema.parse(req.body);
    const billingRecord = await decideProPaymentRequest(req.params.id, input);
    res.json({
      message:
        input.action === 'APPROVE'
          ? 'Payment accepted and Dinovo Pro activated for this restaurant.'
          : 'Payment verification request rejected.',
      billingRecord,
    });
  } catch (err) {
    next(err);
  }
});

managementRouter.post('/support/tickets', async (req, res, next) => {
  try {
    await requireProPlan(req.auth!.restaurantId, 'Priority Support Tickets');
    const input = createSupportTicketSchema.parse(req.body);
    const ticket = await createSupportTicket(req.auth!.restaurantId, input);
    res.status(201).json({
      message: 'Support ticket submitted. Our team has recorded your request.',
      ticket,
    });
  } catch (err) {
    next(err);
  }
});

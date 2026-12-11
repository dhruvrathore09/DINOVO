import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  changeSubscriptionPlan,
  createOffer,
  createStaff,
  createSupportTicket,
  DEFAULT_ROLE_PERMISSIONS,
  deleteOffer,
  deleteStaff,
  getFullSettingsBundle,
  listOffers,
  listStaff,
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
    const input = updatePaymentSettingsSchema.parse(req.body);
    const settings = await updatePaymentSettings(req.auth!.restaurantId, input);
    res.json({ message: 'Payment settings updated.', settings });
  } catch (err) {
    next(err);
  }
});

managementRouter.patch('/settings/notifications', async (req, res, next) => {
  try {
    const input = updateNotificationSettingsSchema.parse(req.body);
    const settings = await updateNotificationSettings(req.auth!.restaurantId, input);
    res.json({ message: 'Notification preferences saved.', settings });
  } catch (err) {
    next(err);
  }
});

managementRouter.patch('/settings/tax', async (req, res, next) => {
  try {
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
    const result = await changeSubscriptionPlan(req.auth!.restaurantId, input);
    res.json({
      message: `Subscription updated to ${result.settings.subscriptionPlan.replace('_', ' ')}.`,
      ...result,
    });
  } catch (err) {
    next(err);
  }
});

managementRouter.post('/support/tickets', async (req, res, next) => {
  try {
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

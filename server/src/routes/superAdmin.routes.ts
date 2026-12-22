import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { HttpError } from '../lib/httpError.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { proApprovalDecisionSchema } from '../validators/management.validator.js';
import { decideProPaymentRequest, requireFounderAccess } from '../services/management.service.js';
import {
  getSuperAdminOverview,
  pingFrontendTarget,
  superAdminSubscriptionSchema,
  superAdminSupportStatusSchema,
  updateRestaurantSubscriptionBySuperAdmin,
  updateSupportTicketStatusBySuperAdmin,
} from '../services/superAdmin.service.js';

export const superAdminRouter = Router();

superAdminRouter.use(requireAuth);

superAdminRouter.use(async (req, _res, next) => {
  try {
    await requireFounderAccess(req.auth!.ownerId);
    next();
  } catch (err) {
    next(err);
  }
});

superAdminRouter.get('/super-admin/overview', async (_req, res, next) => {
  try {
    const overview = await getSuperAdminOverview();
    res.json(overview);
  } catch (err) {
    next(err);
  }
});

const pingFrontendSchema = z.object({
  url: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || env.clientUrl.split(',')[0].trim()),
});

superAdminRouter.get('/super-admin/ping-frontend', async (req, res, next) => {
  try {
    const { url } = pingFrontendSchema.parse({ url: req.query.url });
    if (!/^https?:\/\//i.test(url)) {
      throw new HttpError(400, 'Frontend URL must start with http:// or https://');
    }
    const result = await pingFrontendTarget(url);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

superAdminRouter.patch('/super-admin/restaurants/:restaurantId/subscription', async (req, res, next) => {
  try {
    const input = superAdminSubscriptionSchema.parse(req.body);
    const result = await updateRestaurantSubscriptionBySuperAdmin(req.params.restaurantId, input);
    res.json({
      message:
        input.action === 'GRANT_PRO'
          ? 'Dinovo Pro plan activated for this hotel/café.'
          : 'Hotel/café switched back to Free plan.',
      ...result,
    });
  } catch (err) {
    next(err);
  }
});

superAdminRouter.post('/super-admin/pro-requests/:id/decision', async (req, res, next) => {
  try {
    const input = proApprovalDecisionSchema.parse(req.body);
    const billingRecord = await decideProPaymentRequest(req.params.id, input);
    res.json({
      message:
        input.action === 'APPROVE'
          ? 'Payment accepted and Dinovo Pro activated.'
          : 'Payment verification request rejected.',
      billingRecord,
    });
  } catch (err) {
    next(err);
  }
});

superAdminRouter.patch('/super-admin/support-tickets/:id', async (req, res, next) => {
  try {
    const { status } = superAdminSupportStatusSchema.parse(req.body);
    const ticket = await updateSupportTicketStatusBySuperAdmin(req.params.id, status);
    res.json({
      message: `Ticket marked as ${status.replace('_', ' ')}.`,
      ticket,
    });
  } catch (err) {
    next(err);
  }
});

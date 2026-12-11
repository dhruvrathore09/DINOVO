import { Router } from 'express';
import { getPublicMenuBySlug } from '../services/publicMenu.service.js';
import {
  createPublicOrder,
  createWaiterCall,
  getPublicOrderByRef,
  previewCartPricing,
} from '../services/order.service.js';
import {
  getCustomerLoyaltyPortal,
  recoverOrBindCustomerMobile,
  redeemRewardMilestone,
} from '../services/loyalty.service.js';
import { createPublicReview, listPublicReviews } from '../services/review.service.js';
import { callWaiterSchema, createOrderSchema } from '../validators/order.validator.js';
import { validateCouponSchema } from '../validators/management.validator.js';
import {
  createReviewSchema,
  loyaltySessionQuerySchema,
  recoverCustomerSchema,
  redeemMilestoneSchema,
} from '../validators/engagement.validator.js';

export const publicRouter = Router();

publicRouter.get('/menu/:slug', async (req, res, next) => {
  try {
    const tableToken = typeof req.query.table === 'string' ? req.query.table : undefined;
    const menu = await getPublicMenuBySlug(req.params.slug, tableToken);
    res.json(menu);
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/menu/:slug/call-waiter', async (req, res, next) => {
  try {
    const input = callWaiterSchema.parse(req.body);
    const result = await createWaiterCall(req.params.slug, input);
    res.status(result.duplicateCooldown ? 200 : 201).json(result);
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/menu/:slug/orders', async (req, res, next) => {
  try {
    const input = createOrderSchema.parse(req.body);
    const order = await createPublicOrder(req.params.slug, input);
    res.status(201).json({
      message: 'Order confirmed.',
      order,
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/menu/:slug/validate-coupon', async (req, res, next) => {
  try {
    const input = validateCouponSchema.parse(req.body);
    const preview = await previewCartPricing(req.params.slug, input);
    res.json({
      message: `Coupon ${preview.couponCode} applied (${preview.offerTitle}).`,
      preview,
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/menu/:slug/orders/:orderRef', async (req, res, next) => {
  try {
    const order = await getPublicOrderByRef(req.params.slug, req.params.orderRef);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/menu/:slug/reviews', async (req, res, next) => {
  try {
    const data = await listPublicReviews(req.params.slug);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/menu/:slug/reviews', async (req, res, next) => {
  try {
    const input = createReviewSchema.parse(req.body);
    const review = await createPublicReview(req.params.slug, input);
    res.status(201).json({ message: 'Thank you for your feedback!', review });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/menu/:slug/loyalty', async (req, res, next) => {
  try {
    const { guestToken } = loyaltySessionQuerySchema.parse(req.query);
    const portal = await getCustomerLoyaltyPortal(req.params.slug, guestToken);
    res.json(portal);
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/menu/:slug/loyalty/recover', async (req, res, next) => {
  try {
    const input = recoverCustomerSchema.parse(req.body);
    const result = await recoverOrBindCustomerMobile(req.params.slug, input);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/menu/:slug/loyalty/redeem', async (req, res, next) => {
  try {
    const input = redeemMilestoneSchema.parse(req.body);
    const redemption = await redeemRewardMilestone(
      req.params.slug,
      input.guestToken,
      input.milestoneId
    );
    res.status(201).json({
      message: `Reward claimed! Show code ${redemption.redemptionCode} to staff.`,
      redemption,
    });
  } catch (err) {
    next(err);
  }
});

import { Router } from 'express';
import { z } from 'zod';
import { requireProPlan } from '../lib/plan.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  buildRestaurantAnalytics,
  generateAiBusinessSummary,
  type AnalyticsPeriodDays,
} from '../services/analytics.service.js';

export const analyticsRouter = Router();

analyticsRouter.use(requireAuth);

const periodSchema = z
  .coerce
  .number()
  .int()
  .refine((v) => v === 7 || v === 30 || v === 90, {
    message: 'Period must be 7, 30, or 90 days',
  })
  .default(30);

analyticsRouter.get('/analytics', async (req, res, next) => {
  try {
    await requireProPlan(req.auth!.restaurantId, 'AI Business Analytics');
    const days = periodSchema.parse(req.query.days) as AnalyticsPeriodDays;
    const data = await buildRestaurantAnalytics(req.auth!.restaurantId, days);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

analyticsRouter.post('/analytics/ai-summary', async (req, res, next) => {
  try {
    await requireProPlan(req.auth!.restaurantId, 'AI Performance Brief');
    const days = periodSchema.parse(req.body?.days) as AnalyticsPeriodDays;
    const data = await generateAiBusinessSummary(req.auth!.restaurantId, days);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

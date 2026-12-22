import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import { getRestaurantPlan } from '../lib/plan.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  listRestaurantCustomers,
  verifyManualVisitByOwner,
} from '../services/loyalty.service.js';
import { listDashboardReviews, replyToReview } from '../services/review.service.js';
import {
  createMilestoneSchema,
  replyReviewSchema,
  updateLoyaltyConfigSchema,
  updateMilestoneSchema,
  verifyManualVisitSchema,
} from '../validators/engagement.validator.js';

export const engagementRouter = Router();

engagementRouter.use(requireAuth);

engagementRouter.get('/customers', async (req, res, next) => {
  try {
    const [data, plan] = await Promise.all([
      listRestaurantCustomers(req.auth!.restaurantId),
      getRestaurantPlan(req.auth!.restaurantId),
    ]);
    const isPro = plan.planTier === 'PRO';
    res.json({
      ...data,
      customers: isPro ? data.customers : [],
      customerDirectoryLocked: !isPro,
      totalTrackedCustomers: data.customers.length,
    });
  } catch (err) {
    next(err);
  }
});

engagementRouter.patch('/loyalty/config', async (req, res, next) => {
  try {
    const input = updateLoyaltyConfigSchema.parse(req.body);
    const config = await prisma.loyaltyConfig.upsert({
      where: { restaurantId: req.auth!.restaurantId },
      update: {
        isEnabled: input.isEnabled,
        pointsPerVisit: input.pointsPerVisit,
        pointsPerHundred: input.pointsPerHundred,
        minQualifyingSpend: input.minQualifyingSpend.toFixed(2),
        streakBonusPoints: input.streakBonusPoints,
      },
      create: {
        restaurantId: req.auth!.restaurantId,
        isEnabled: input.isEnabled,
        pointsPerVisit: input.pointsPerVisit,
        pointsPerHundred: input.pointsPerHundred,
        minQualifyingSpend: input.minQualifyingSpend.toFixed(2),
        streakBonusPoints: input.streakBonusPoints,
      },
    });
    res.json({
      message: 'Loyalty configuration saved.',
      config: { ...config, minQualifyingSpend: Number(config.minQualifyingSpend) },
    });
  } catch (err) {
    next(err);
  }
});

engagementRouter.post('/loyalty/milestones', async (req, res, next) => {
  try {
    const input = createMilestoneSchema.parse(req.body);
    const milestone = await prisma.rewardMilestone.create({
      data: {
        restaurantId: req.auth!.restaurantId,
        title: input.title,
        description: input.description ?? null,
        pointsRequired: input.pointsRequired,
        rewardValue: input.rewardValue,
        isActive: input.isActive,
      },
    });
    res.status(201).json({ message: 'Reward milestone created.', milestone });
  } catch (err) {
    next(err);
  }
});

engagementRouter.patch('/loyalty/milestones/:id', async (req, res, next) => {
  try {
    const input = updateMilestoneSchema.parse(req.body);
    const existing = await prisma.rewardMilestone.findFirst({
      where: { id: req.params.id, restaurantId: req.auth!.restaurantId },
      select: { id: true },
    });
    if (!existing) {
      throw new HttpError(404, 'Reward milestone not found.');
    }

    const milestone = await prisma.rewardMilestone.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.pointsRequired !== undefined ? { pointsRequired: input.pointsRequired } : {}),
        ...(input.rewardValue !== undefined ? { rewardValue: input.rewardValue } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    res.json({ message: 'Reward milestone updated.', milestone });
  } catch (err) {
    next(err);
  }
});

engagementRouter.delete('/loyalty/milestones/:id', async (req, res, next) => {
  try {
    const existing = await prisma.rewardMilestone.findFirst({
      where: { id: req.params.id, restaurantId: req.auth!.restaurantId },
      select: { id: true },
    });
    if (!existing) {
      throw new HttpError(404, 'Reward milestone not found.');
    }

    await prisma.rewardMilestone.delete({ where: { id: existing.id } });
    res.json({ message: 'Reward milestone deleted.' });
  } catch (err) {
    next(err);
  }
});

engagementRouter.post('/loyalty/verify-visit', async (req, res, next) => {
  try {
    const input = verifyManualVisitSchema.parse(req.body);
    const result = await verifyManualVisitByOwner(req.auth!.restaurantId, input);
    res.json({
      message: result.visitCounted
        ? `Visit verified for ${result.customerCode}: +${result.pointsAwarded} points awarded.`
        : `Same-day purchase verified for ${result.customerCode}: +${result.pointsAwarded} spend points awarded (visit count capped at 1 per day).`,
      result,
    });
  } catch (err) {
    next(err);
  }
});

engagementRouter.patch('/loyalty/redemptions/:id/redeem', async (req, res, next) => {
  try {
    const existing = await prisma.rewardRedemption.findFirst({
      where: { id: req.params.id, restaurantId: req.auth!.restaurantId },
    });
    if (!existing) {
      throw new HttpError(404, 'Redemption record not found.');
    }

    const updated = await prisma.rewardRedemption.update({
      where: { id: existing.id },
      data: { status: 'REDEEMED', redeemedAt: new Date() },
    });
    res.json({ message: 'Reward marked as redeemed.', redemption: updated });
  } catch (err) {
    next(err);
  }
});

engagementRouter.get('/reviews', async (req, res, next) => {
  try {
    const data = await listDashboardReviews(req.auth!.restaurantId);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

engagementRouter.patch('/reviews/:id/reply', async (req, res, next) => {
  try {
    const { ownerReply } = replyReviewSchema.parse(req.body);
    const review = await replyToReview(req.auth!.restaurantId, req.params.id, ownerReply);
    res.json({ message: 'Reply saved.', review });
  } catch (err) {
    next(err);
  }
});

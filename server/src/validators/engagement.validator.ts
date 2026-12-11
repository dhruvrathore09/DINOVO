import { z } from 'zod';

export const loyaltySessionQuerySchema = z.object({
  guestToken: z.string().trim().optional(),
});

export const recoverCustomerSchema = z.object({
  guestToken: z.string().trim().optional(),
  mobile: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, ''))
    .refine((v) => /^[0-9+\-]{8,15}$/.test(v), {
      message: 'Valid mobile number (8–15 digits) is required.',
    }),
  name: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
});

export const redeemMilestoneSchema = z.object({
  guestToken: z.string().trim().min(1, 'Guest token is required'),
  milestoneId: z.string().trim().min(1, 'Reward milestone is required'),
});

export const createReviewSchema = z.object({
  guestToken: z.string().trim().optional().nullable(),
  reviewerName: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : 'Guest')),
  rating: z.coerce.number().int().min(1, 'Rating must be 1–5').max(5, 'Rating must be 1–5'),
  comment: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
});

export const replyReviewSchema = z.object({
  ownerReply: z.string().trim().min(1, 'Reply cannot be empty').max(1000),
});

export const updateLoyaltyConfigSchema = z.object({
  isEnabled: z.boolean(),
  pointsPerVisit: z.coerce.number().int().min(0).max(1000),
  pointsPerHundred: z.coerce.number().int().min(0).max(500),
  minQualifyingSpend: z.coerce.number().min(0).max(100000),
  streakBonusPoints: z.coerce.number().int().min(0).max(1000),
});

export const createMilestoneSchema = z.object({
  title: z.string().trim().min(2, 'Reward title is required').max(100),
  description: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  pointsRequired: z.coerce.number().int().min(1).max(100000),
  rewardValue: z.string().trim().min(1, 'Reward value is required').max(120),
  isActive: z.boolean().optional().default(true),
});

export const updateMilestoneSchema = createMilestoneSchema.partial();

export const verifyManualVisitSchema = z.object({
  customerIdentifier: z.string().trim().min(2, 'Guest code or mobile number is required'),
  spendAmount: z.coerce.number().min(0).max(999999.99).optional().default(0),
  note: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
});

import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Restaurant name must be at least 2 characters')
    .max(120)
    .optional(),
  description: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  story: z
    .string()
    .trim()
    .max(3000)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  address: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  email: z
    .string()
    .trim()
    .email('Valid restaurant contact email is required')
    .optional()
    .nullable()
    .or(z.literal(''))
    .transform((v) => (v === '' ? null : v)),
  openingHours: z.record(z.string().trim().max(120)).optional().nullable(),
  socialLinks: z.record(z.string().trim().max(300)).optional().nullable(),
  status: z.enum(['DRAFT', 'ACTIVE']).optional(),
});

export const updateOrderingModeSchema = z.object({
  orderingMode: z.enum(['MANUAL', 'ONLINE']),
});

export const updateAccountSchema = z
  .object({
    name: z.string().trim().min(2, 'Owner name must be at least 2 characters').max(100).optional(),
    email: z.string().trim().email('Valid email address is required').toLowerCase().optional(),
    mobile: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((val) => (val && val.length > 0 ? val.replace(/\s+/g, '') : null))
      .refine((val) => val === null || /^[0-9+\-]{8,15}$/.test(val), {
        message: 'Mobile number must be 8–15 digits',
      }),
    currentPassword: z.string().optional(),
    newPassword: z.string().min(8, 'New password must be at least 8 characters').optional(),
  })
  .refine(
    (data) => {
      if (data.newPassword && !data.currentPassword) return false;
      return true;
    },
    {
      message: 'Current password is required to set a new password',
      path: ['currentPassword'],
    }
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdateOrderingModeInput = z.infer<typeof updateOrderingModeSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;

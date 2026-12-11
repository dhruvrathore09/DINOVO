import { z } from 'zod';

export const registerSchema = z
  .object({
    restaurantName: z
      .string()
      .trim()
      .min(2, 'Restaurant name must be at least 2 characters')
      .max(120, 'Restaurant name must be under 120 characters'),
    ownerName: z
      .string()
      .trim()
      .min(2, 'Owner name must be at least 2 characters')
      .max(100, 'Owner name must be under 100 characters'),
    email: z.string().trim().email('Valid email address is required').toLowerCase(),
    mobile: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val && val.length > 0 ? val.replace(/\s+/g, '') : null))
      .refine((val) => val === null || /^[0-9+\-]{8,15}$/.test(val), {
        message: 'Mobile number must be 8–15 digits',
      }),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Terms and Conditions' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Email or mobile number is required'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(true),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

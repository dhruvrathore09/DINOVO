import { z } from 'zod';

export const callWaiterSchema = z.object({
  tableToken: z.string().trim().optional().nullable(),
  note: z
    .string()
    .trim()
    .max(240)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
});

export const updateWaiterCallStatusSchema = z.object({
  status: z.enum(['ACKNOWLEDGED', 'RESOLVED']),
});

export const createOrderSchema = z.object({
  tableToken: z.string().trim().optional().nullable(),
  guestToken: z.string().trim().optional().nullable(),
  couponCode: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase() : null)),
  paymentMethod: z.enum(['PAY_AT_COUNTER', 'ONLINE']).optional().default('PAY_AT_COUNTER'),
  notes: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  items: z
    .array(
      z.object({
        menuItemId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(50),
      })
    )
    .min(1, 'Cart cannot be empty')
    .max(50),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED']),
});

export type CallWaiterInput = z.infer<typeof callWaiterSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

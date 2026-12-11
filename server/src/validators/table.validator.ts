import { z } from 'zod';

export const createTableSchema = z.object({
  tableName: z.string().trim().min(1, 'Table name or number is required').max(60),
  capacity: z.coerce.number().int().min(1).max(50).optional().default(4),
});

export const updateTableSchema = z.object({
  tableName: z.string().trim().min(1, 'Table name or number is required').max(60).optional(),
  capacity: z.coerce.number().int().min(1).max(50).optional(),
  status: z.enum(['AVAILABLE', 'OCCUPIED']).optional(),
});

export const updateGeneralQrSchema = z.object({
  generalQrEnabled: z.boolean(),
});

export type CreateTableInput = z.infer<typeof createTableSchema>;
export type UpdateTableInput = z.infer<typeof updateTableSchema>;

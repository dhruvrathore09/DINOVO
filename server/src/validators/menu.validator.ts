import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(80),
  description: z
    .string()
    .trim()
    .max(400)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  displayOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createMenuItemSchema = z.object({
  categoryId: z.string().trim().min(1, 'Category is required'),
  name: z.string().trim().min(1, 'Dish name is required').max(120),
  description: z
    .string()
    .trim()
    .max(600)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  price: z.coerce
    .number()
    .min(0, 'Price cannot be negative')
    .max(999999.99, 'Price exceeds maximum limit'),
  imageUrl: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v))
    .refine(
      (v) =>
        v === null ||
        v === undefined ||
        v.startsWith('http://') ||
        v.startsWith('https://') ||
        v.startsWith('/uploads/'),
      { message: 'Image URL must start with http://, https://, or /uploads/' }
    ),
  isVeg: z.boolean().optional().default(true),
  isAvailable: z.boolean().optional().default(true),
  isRecommended: z.boolean().optional().default(false),
  displayOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
});

export const updateMenuItemSchema = createMenuItemSchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;

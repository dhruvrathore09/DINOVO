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

export const extractMenuSchema = z
  .object({
    imageBase64: z.string().trim().min(20).max(12_000_000).optional(),
    mimeType: z
      .enum(['image/jpeg', 'image/png', 'image/webp'])
      .optional()
      .default('image/jpeg'),
    rawText: z.string().trim().max(25_000).optional(),
  })
  .refine((d) => Boolean(d.imageBase64) || Boolean(d.rawText && d.rawText.length >= 3), {
    message: 'Upload a paper menu photo or paste menu text to extract.',
  });

export const importExtractedMenuSchema = z.object({
  categories: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        items: z
          .array(
            z.object({
              name: z.string().trim().min(1).max(120),
              description: z
                .string()
                .trim()
                .max(600)
                .optional()
                .nullable()
                .transform((v) => (v === '' ? null : v)),
              price: z.coerce.number().min(0).max(999999.99),
              isVeg: z.boolean().optional().default(true),
            })
          )
          .min(1),
      })
    )
    .min(1, 'Select at least one category with items to import'),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;
export type ExtractMenuInput = z.infer<typeof extractMenuSchema>;
export type ImportExtractedMenuInput = z.infer<typeof importExtractedMenuSchema>;

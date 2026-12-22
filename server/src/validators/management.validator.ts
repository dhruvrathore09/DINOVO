import { z } from 'zod';

export const staffPermissionsSchema = z.object({
  manageMenu: z.boolean().default(false),
  manageTables: z.boolean().default(false),
  verifyLoyalty: z.boolean().default(false),
  manageOrders: z.boolean().default(false),
  viewAnalytics: z.boolean().default(false),
  manageStaff: z.boolean().default(false),
  manageSettings: z.boolean().default(false),
});

export type StaffPermissions = z.infer<typeof staffPermissionsSchema>;

export const createStaffSchema = z.object({
  name: z.string().trim().min(2, 'Staff name must be at least 2 characters').max(100),
  email: z
    .string()
    .trim()
    .email('Valid email address is required')
    .toLowerCase()
    .optional()
    .nullable()
    .or(z.literal(''))
    .transform((v) => (v === '' ? null : v)),
  mobile: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v.replace(/\s+/g, '') : null))
    .refine((v) => v === null || /^[0-9+\-]{8,15}$/.test(v), {
      message: 'Mobile number must be 8–15 digits',
    }),
  role: z.enum(['MANAGER', 'CASHIER', 'RESTAURANT_STAFF']),
  permissions: staffPermissionsSchema.optional(),
  isActive: z.boolean().optional().default(true),
  notes: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
});

export const updateStaffSchema = createStaffSchema.partial();

const baseOfferSchema = z.object({
  title: z.string().trim().min(2, 'Offer title is required').max(100),
  description: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.coerce.number().positive('Discount value must be greater than 0').max(100000),
  couponCode: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v.toUpperCase().replace(/\s+/g, '') : null))
    .refine((v) => v === null || /^[A-Z0-9_-]{3,30}$/.test(v), {
      message: 'Coupon code must be 3–30 uppercase letters, digits, hyphens or underscores',
    }),
  minOrderAmount: z.coerce.number().min(0).max(500000).optional().default(0),
  maxDiscount: z.coerce
    .number()
    .positive()
    .max(100000)
    .optional()
    .nullable()
    .or(z.literal(''))
    .transform((v) => (v === '' || v === undefined ? null : v)),
  startsAt: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? new Date(v) : null)),
  endsAt: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? new Date(v) : null)),
  isActive: z.boolean().optional().default(true),
});

export const createOfferSchema = baseOfferSchema
  .refine(
    (data) => !(data.discountType === 'PERCENTAGE' && data.discountValue > 100),
    {
      message: 'Percentage discount cannot exceed 100%',
      path: ['discountValue'],
    }
  )
  .refine(
    (data) => {
      if (data.startsAt && data.endsAt) {
        return data.endsAt.getTime() >= data.startsAt.getTime();
      }
      return true;
    },
    {
      message: 'End date must be after start date',
      path: ['endsAt'],
    }
  );

export const updateOfferSchema = baseOfferSchema.partial();

export const validateCouponSchema = z.object({
  couponCode: z.string().trim().min(1, 'Enter a coupon code').max(30),
  items: z
    .array(
      z.object({
        menuItemId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(50),
      })
    )
    .min(1, 'Cart cannot be empty'),
});

const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;

export const updateThemeSchema = z.object({
  themePreset: z.enum(['dinovo-navy', 'warm-espresso', 'fresh-herbs', 'royal-plum']),
  primaryColor: z.string().trim().regex(hexColorRegex, 'Use 6-digit hex colour (#0E1B48)'),
  accentColor: z.string().trim().regex(hexColorRegex, 'Use 6-digit hex colour (#87A7D0)'),
  fontPreference: z.enum(['modern', 'classic', 'compact']),
  showFoodImages: z.boolean(),
});

export const updatePaymentSettingsSchema = z
  .object({
    allowPayAtCounter: z.boolean(),
    allowOnlinePayment: z.boolean(),
    upiId: z
      .string()
      .trim()
      .max(100)
      .optional()
      .nullable()
      .transform((v) => (v === '' ? null : v)),
    paymentNote: z
      .string()
      .trim()
      .max(200)
      .optional()
      .nullable()
      .transform((v) => (v === '' ? null : v)),
  })
  .refine((d) => d.allowPayAtCounter || d.allowOnlinePayment, {
    message: 'Enable at least one payment option',
    path: ['allowPayAtCounter'],
  });

export const updateNotificationSettingsSchema = z.object({
  notifyOnOrder: z.boolean(),
  notifyOnWaiterCall: z.boolean(),
  notifyOnReview: z.boolean(),
  notifyLowRatingAlert: z.boolean(),
});

export const updateTaxSettingsSchema = z.object({
  taxEnabled: z.boolean(),
  taxLabel: z.string().trim().min(1, 'Tax label is required').max(30),
  taxRate: z.coerce.number().min(0).max(50),
  gstNumber: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  invoiceFooter: z
    .string()
    .trim()
    .max(300)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
});

export const updateQrSettingsSchema = z.object({
  qrShowRestaurantName: z.boolean(),
  qrShowTableName: z.boolean(),
  qrFooterText: z.string().trim().min(1).max(80),
  qrPrintSize: z.enum(['SMALL', 'MEDIUM', 'LARGE']),
});

export const updateSubscriptionSchema = z.object({
  subscriptionPlan: z.enum(['FREE_TRIAL', 'BASIC', 'PREMIUM']),
  billingCycle: z.enum(['MONTHLY', 'ANNUAL']),
});

export const proCheckoutSchema = z.object({
  billingCycle: z.enum(['MONTHLY', 'ANNUAL']),
  paymentMethod: z.enum(['UPI_QR']).optional().default('UPI_QR'),
  utrNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, '').toUpperCase())
    .refine((v) => /^[A-Z0-9]{8,30}$/.test(v), {
      message: 'Enter a valid UPI UTR / Transaction Reference ID (8–30 letters or digits).',
    }),
  payerUpiId: z
    .string()
    .trim()
    .max(100)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
  billingName: z.string().trim().min(2, 'Enter billing name or restaurant entity').max(100),
  gstin: z
    .string()
    .trim()
    .max(30)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
});

export const proApprovalDecisionSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  note: z
    .string()
    .trim()
    .max(200)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : v)),
});

export const createSupportTicketSchema = z.object({
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(120),
  category: z.enum(['MENU_QR', 'ORDERING', 'OFFLINE', 'LOYALTY', 'BILLING', 'OTHER']),
  message: z.string().trim().min(10, 'Describe your issue in at least 10 characters').max(1500),
});

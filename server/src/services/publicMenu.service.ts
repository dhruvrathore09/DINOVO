import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import { hashQrToken } from '../lib/qrCrypto.js';

export async function getPublicMenuBySlug(
  slug: string,
  rawTableToken?: string,
  db = defaultPrisma
) {
  const restaurant = await db.restaurant.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      story: true,
      address: true,
      phone: true,
      email: true,
      openingHours: true,
      socialLinks: true,
      orderingMode: true,
      generalQrEnabled: true,
      menuVersion: true,
      lastMenuUpdatedAt: true,
      categories: {
        where: { isActive: true },
        orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          name: true,
          description: true,
          displayOrder: true,
          items: {
            orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
            select: {
              id: true,
              name: true,
              description: true,
              price: true,
              imageUrl: true,
              isVeg: true,
              isAvailable: true,
              isRecommended: true,
            },
          },
        },
      },
    },
  });

  if (!restaurant) {
    throw new HttpError(404, 'Restaurant menu not found.');
  }

  const now = new Date();
  const [reviewAgg, settings, rawOffers] = await Promise.all([
    db.review
      ? db.review.aggregate({
          where: { restaurantId: restaurant.id },
          _avg: { rating: true },
          _count: { rating: true },
        })
      : Promise.resolve({ _avg: { rating: null }, _count: { rating: 0 } }),
    db.restaurantSettings
      ? db.restaurantSettings.findUnique({ where: { restaurantId: restaurant.id } })
      : Promise.resolve(null),
    db.offer
      ? db.offer.findMany({
          where: {
            restaurantId: restaurant.id,
            isActive: true,
            AND: [
              { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
              { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
            ],
          },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            title: true,
            description: true,
            discountType: true,
            discountValue: true,
            couponCode: true,
            minOrderAmount: true,
            maxDiscount: true,
            endsAt: true,
          },
        })
      : Promise.resolve([]),
  ]);

  let tableSession:
    | { identified: true; tableName: string }
    | { identified: false; reason: string }
    | null = null;

  if (rawTableToken && rawTableToken.trim().length > 0) {
    const tokenHash = hashQrToken(rawTableToken.trim());
    const qrRecord = await db.qrToken.findUnique({
      where: { tokenHash },
      select: {
        restaurantId: true,
        isActive: true,
        table: {
          select: {
            tableName: true,
            isActive: true,
          },
        },
      },
    });

    if (
      !qrRecord ||
      !qrRecord.isActive ||
      qrRecord.restaurantId !== restaurant.id ||
      !qrRecord.table ||
      !qrRecord.table.isActive
    ) {
      tableSession = {
        identified: false,
        reason: 'This table QR code is inactive or invalid. Please ask staff for assistance.',
      };
    } else {
      tableSession = {
        identified: true,
        tableName: qrRecord.table.tableName,
      };
    }
  }

  // Never expose internal restaurant DB ID or private owner info in public responses.
  return {
    restaurant: {
      name: restaurant.name,
      slug: restaurant.slug,
      description: restaurant.description,
      story: restaurant.story,
      address: restaurant.address,
      phone: restaurant.phone,
      email: restaurant.email,
      openingHours: restaurant.openingHours as Record<string, string> | null,
      socialLinks: restaurant.socialLinks as Record<string, string> | null,
      orderingMode: restaurant.orderingMode,
      generalQrEnabled: restaurant.generalQrEnabled,
      menuVersion: restaurant.menuVersion,
      lastMenuUpdatedAt: restaurant.lastMenuUpdatedAt,
      averageRating: reviewAgg._avg.rating ? Number(reviewAgg._avg.rating.toFixed(1)) : null,
      reviewCount: reviewAgg._count.rating,
      theme: {
        themePreset: settings?.themePreset ?? 'dinovo-navy',
        primaryColor: settings?.primaryColor ?? '#0E1B48',
        accentColor: settings?.accentColor ?? '#87A7D0',
        fontPreference: settings?.fontPreference ?? 'modern',
        showFoodImages: settings?.showFoodImages ?? true,
      },
      paymentOptions: {
        allowPayAtCounter: settings?.allowPayAtCounter ?? true,
        allowOnlinePayment: settings?.allowOnlinePayment ?? false,
        upiId: settings?.upiId ?? null,
        paymentNote: settings?.paymentNote ?? null,
      },
      taxConfig: {
        taxEnabled: settings?.taxEnabled ?? false,
        taxLabel: settings?.taxLabel ?? 'GST',
        taxRate: settings ? Number(settings.taxRate) : 5,
      },
      qrPreferences: {
        showRestaurantName: settings?.qrShowRestaurantName ?? true,
        showTableName: settings?.qrShowTableName ?? true,
        footerText: settings?.qrFooterText ?? 'Scan to view menu',
      },
    },
    activeOffers: rawOffers.map((o) => ({
      ...o,
      discountValue: Number(o.discountValue),
      minOrderAmount: Number(o.minOrderAmount),
      maxDiscount: o.maxDiscount !== null ? Number(o.maxDiscount) : null,
    })),
    tableSession,
    categories: restaurant.categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      description: cat.description,
      items: cat.items.map((item) => ({
        ...item,
        price: Number(item.price),
      })),
    })),
  };
}

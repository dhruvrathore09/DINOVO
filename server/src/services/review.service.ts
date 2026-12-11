import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';

export async function listPublicReviews(slug: string, db = defaultPrisma) {
  const restaurant = await db.restaurant.findUnique({
    where: { slug },
    select: { id: true, name: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  const [agg, reviews] = await Promise.all([
    db.review.aggregate({
      where: { restaurantId: restaurant.id },
      _avg: { rating: true },
      _count: { rating: true },
    }),
    db.review.findMany({
      where: { restaurantId: restaurant.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true,
        reviewerName: true,
        rating: true,
        comment: true,
        ownerReply: true,
        repliedAt: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    averageRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : null,
    totalReviews: agg._count.rating,
    reviews,
  };
}

export async function createPublicReview(
  slug: string,
  input: {
    guestToken?: string | null;
    reviewerName: string;
    rating: number;
    comment?: string | null;
  },
  db = defaultPrisma
) {
  const restaurant = await db.restaurant.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  let customerId: string | null = null;
  if (input.guestToken) {
    const customer = await db.customer.findFirst({
      where: { restaurantId: restaurant.id, guestToken: input.guestToken },
      select: { id: true },
    });
    customerId = customer?.id ?? null;
  }

  return db.review.create({
    data: {
      restaurantId: restaurant.id,
      customerId,
      reviewerName: input.reviewerName,
      rating: input.rating,
      comment: input.comment ?? null,
    },
    select: {
      id: true,
      reviewerName: true,
      rating: true,
      comment: true,
      ownerReply: true,
      repliedAt: true,
      createdAt: true,
    },
  });
}

export async function listDashboardReviews(restaurantId: string, db = defaultPrisma) {
  const [agg, reviews] = await Promise.all([
    db.review.aggregate({
      where: { restaurantId },
      _avg: { rating: true },
      _count: { rating: true },
    }),
    db.review.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        customer: { select: { guestCode: true, totalVisits: true } },
      },
    }),
  ]);

  return {
    averageRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : null,
    totalReviews: agg._count.rating,
    reviews,
  };
}

export async function replyToReview(
  restaurantId: string,
  reviewId: string,
  ownerReply: string,
  db = defaultPrisma
) {
  const existing = await db.review.findFirst({
    where: { id: reviewId, restaurantId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Review not found.');
  }

  return db.review.update({
    where: { id: reviewId },
    data: {
      ownerReply,
      repliedAt: new Date(),
    },
  });
}

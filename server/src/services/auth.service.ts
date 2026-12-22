import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import { attachRestaurantPlan } from '../lib/plan.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validator.js';

export function slugifyRestaurantName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'restaurant';
}

export async function generateUniqueSlug(
  name: string,
  db: Pick<typeof defaultPrisma, 'restaurant'>
): Promise<string> {
  const base = slugifyRestaurantName(name);
  const existing = await db.restaurant.findUnique({ where: { slug: base }, select: { id: true } });
  if (!existing) return base;
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
}

export async function registerOwnerAndRestaurant(
  input: RegisterInput,
  db = defaultPrisma
) {
  const existing = await db.owner.findFirst({
    where: {
      OR: [
        { email: input.email },
        ...(input.mobile ? [{ mobile: input.mobile }] : []),
      ],
    },
    select: { id: true },
  });

  if (existing) {
    throw new HttpError(409, 'An account with this email or mobile number already exists.');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const slug = await generateUniqueSlug(input.restaurantName, db);

  const created = await db.$transaction(async (tx) => {
    const owner = await tx.owner.create({
      data: {
        name: input.ownerName,
        email: input.email,
        mobile: input.mobile,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        mobile: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const restaurant = await tx.restaurant.create({
      data: {
        ownerId: owner.id,
        name: input.restaurantName,
        slug,
        status: 'DRAFT',
        orderingMode: 'MANUAL',
      },
    });

    const settings = tx.restaurantSettings?.create
      ? await tx.restaurantSettings.create({
          data: {
            restaurantId: restaurant.id,
            subscriptionPlan: 'FREE_TRIAL',
            subscriptionStatus: 'TRIALING',
            billingCycle: 'MONTHLY',
          },
          select: {
            subscriptionPlan: true,
            subscriptionStatus: true,
          },
        })
      : { subscriptionPlan: 'FREE_TRIAL', subscriptionStatus: 'TRIALING' };

    return { owner, restaurant: attachRestaurantPlan({ ...restaurant, settings }) };
  });

  return created;
}

export async function authenticateOwner(input: LoginInput, db = defaultPrisma) {
  const normalized = input.identifier.trim().toLowerCase().replace(/\s+/g, '');

  const owner = await db.owner.findFirst({
    where: {
      OR: [{ email: normalized }, { mobile: normalized }],
    },
    include: {
      restaurants: {
        orderBy: { createdAt: 'asc' },
        include: {
          settings: {
            select: {
              subscriptionPlan: true,
              subscriptionStatus: true,
            },
          },
        },
      },
    },
  });

  if (!owner) {
    throw new HttpError(401, 'Invalid email/mobile or password.');
  }

  const passwordValid = await bcrypt.compare(input.password, owner.passwordHash);
  if (!passwordValid) {
    throw new HttpError(401, 'Invalid email/mobile or password.');
  }

  const primaryRestaurant = owner.restaurants[0];
  if (!primaryRestaurant) {
    throw new HttpError(403, 'No restaurant is associated with this owner account.');
  }

  const restaurantsWithPlan = owner.restaurants.map((r) => attachRestaurantPlan(r));

  return {
    owner: {
      id: owner.id,
      name: owner.name,
      email: owner.email,
      mobile: owner.mobile,
      createdAt: owner.createdAt,
      updatedAt: owner.updatedAt,
    },
    restaurant: restaurantsWithPlan[0],
    restaurants: restaurantsWithPlan,
  };
}

export async function getOwnerSessionContext(
  ownerId: string,
  restaurantId: string,
  db = defaultPrisma
) {
  const owner = await db.owner.findUnique({
    where: { id: ownerId },
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      createdAt: true,
      updatedAt: true,
      restaurants: {
        orderBy: { createdAt: 'asc' },
        include: {
          settings: {
            select: {
              subscriptionPlan: true,
              subscriptionStatus: true,
            },
          },
        },
      },
    },
  });

  if (!owner) {
    throw new HttpError(401, 'Owner account not found.');
  }

  const restaurantsWithPlan = owner.restaurants.map((r) => attachRestaurantPlan(r));
  const restaurant = restaurantsWithPlan.find((r) => r.id === restaurantId);
  if (!restaurant) {
    throw new HttpError(403, 'Access denied for this restaurant.');
  }

  return {
    owner: {
      id: owner.id,
      name: owner.name,
      email: owner.email,
      mobile: owner.mobile,
      createdAt: owner.createdAt,
      updatedAt: owner.updatedAt,
    },
    restaurant,
    restaurants: restaurantsWithPlan,
  };
}

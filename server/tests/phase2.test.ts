import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import cookieParser from 'cookie-parser';
import { registerSchema, loginSchema } from '../src/validators/auth.validator.js';
import {
  updateOrderingModeSchema,
  updateProfileSchema,
} from '../src/validators/restaurant.validator.js';
import {
  authenticateOwner,
  registerOwnerAndRestaurant,
  slugifyRestaurantName,
} from '../src/services/auth.service.js';
import {
  buildDashboardOverview,
  updateRestaurantOrderingMode,
  updateRestaurantProfile,
} from '../src/services/restaurant.service.js';
import { createRequireAuth, signSessionToken } from '../src/middleware/auth.middleware.js';
import { errorHandler } from '../src/middleware/error.middleware.js';
import { createApp } from '../src/app.js';

interface MockOwner {
  id: string;
  name: string;
  email: string;
  mobile: string | null;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

interface MockRestaurant {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  status: 'DRAFT' | 'ACTIVE' | 'SUSPENDED';
  orderingMode: 'MANUAL' | 'ONLINE';
  createdAt: Date;
  updatedAt: Date;
}

function createInMemoryDb() {
  const owners: MockOwner[] = [];
  const restaurants: MockRestaurant[] = [];
  let seq = 1;

  const db = {
    owner: {
      findFirst: async ({ where, include }: any) => {
        const found =
          owners.find((o) => {
            if (where?.id?.not && o.id === where.id.not) return false;
            if (where?.OR) {
              return where.OR.some(
                (cond: any) =>
                  (cond.email && o.email === cond.email) ||
                  (cond.mobile && o.mobile === cond.mobile)
              );
            }
            if (where?.email && o.email === where.email) return true;
            if (where?.mobile && o.mobile === where.mobile) return true;
            return false;
          }) ?? null;
        if (!found) return null;
        if (include?.restaurants) {
          return {
            ...found,
            restaurants: restaurants.filter((r) => r.ownerId === found.id),
          };
        }
        return found;
      },
      findUnique: async ({ where }: any) => {
        const found = owners.find((o) => o.id === where.id) ?? null;
        if (!found) return null;
        return {
          ...found,
          restaurants: restaurants.filter((r) => r.ownerId === found.id),
        };
      },
      create: async ({ data }: any) => {
        const now = new Date();
        const created: MockOwner = {
          id: `own_${seq++}`,
          name: data.name,
          email: data.email,
          mobile: data.mobile ?? null,
          passwordHash: data.passwordHash,
          createdAt: now,
          updatedAt: now,
        };
        owners.push(created);
        return created;
      },
      update: async ({ where, data }: any) => {
        const idx = owners.findIndex((o) => o.id === where.id);
        if (idx === -1) throw new Error('Not found');
        owners[idx] = { ...owners[idx], ...data, updatedAt: new Date() };
        return owners[idx];
      },
    },
    restaurant: {
      findUnique: async ({ where }: any) => {
        if (where.id) return restaurants.find((r) => r.id === where.id) ?? null;
        if (where.slug) return restaurants.find((r) => r.slug === where.slug) ?? null;
        return null;
      },
      findFirst: async ({ where }: any) => {
        return (
          restaurants.find(
            (r) =>
              (!where.id || r.id === where.id) &&
              (!where.ownerId || r.ownerId === where.ownerId)
          ) ?? null
        );
      },
      create: async ({ data }: any) => {
        const now = new Date();
        const created: MockRestaurant = {
          id: `rest_${seq++}`,
          ownerId: data.ownerId,
          name: data.name,
          slug: data.slug,
          description: null,
          address: null,
          phone: null,
          email: null,
          status: data.status ?? 'DRAFT',
          orderingMode: data.orderingMode ?? 'MANUAL',
          createdAt: now,
          updatedAt: now,
        };
        restaurants.push(created);
        return created;
      },
      update: async ({ where, data }: any) => {
        const idx = restaurants.findIndex((r) => r.id === where.id);
        if (idx === -1) throw new Error('Not found');
        restaurants[idx] = { ...restaurants[idx], ...data, updatedAt: new Date() };
        return restaurants[idx];
      },
    },
    $transaction: async (fn: (tx: any) => Promise<any>) => fn(db),
  };

  return { db, owners, restaurants };
}

test('Validation: rejects invalid registration, login, and ordering mode payloads', () => {
  const badReg = registerSchema.safeParse({
    restaurantName: 'A',
    ownerName: 'O',
    email: 'not-an-email',
    mobile: '12',
    password: 'short',
    confirmPassword: 'other',
    acceptTerms: false,
  });
  assert.equal(badReg.success, false);

  const badMode = updateOrderingModeSchema.safeParse({ orderingMode: 'POS_ONLY' });
  assert.equal(badMode.success, false);

  const badLogin = loginSchema.safeParse({ identifier: '', password: '' });
  assert.equal(badLogin.success, false);

  const validProfile = updateProfileSchema.parse({
    name: 'Spice Bistro',
    description: '',
    email: '',
  });
  assert.equal(validProfile.description, null);
  assert.equal(validProfile.email, null);
});

test('Auth, Restaurant Association, Ordering Mode Persistence & Honest Overview', async () => {
  const { db, owners } = createInMemoryDb();

  assert.equal(slugifyRestaurantName('Chai & Spice Café!'), 'chai-spice-caf');

  const inputA = registerSchema.parse({
    restaurantName: 'Saffron Courtyard',
    ownerName: 'Aarav',
    email: 'aarav@saffron.in',
    mobile: '+919876543210',
    password: 'StrongPassword123',
    confirmPassword: 'StrongPassword123',
    acceptTerms: true,
  });

  const regA = await registerOwnerAndRestaurant(inputA, db as any);
  assert.equal(regA.restaurant.orderingMode, 'MANUAL');
  assert.equal(regA.restaurant.status, 'DRAFT');
  assert.equal(regA.restaurant.ownerId, regA.owner.id);
  assert.notEqual(owners[0].passwordHash, 'StrongPassword123');

  // Duplicate email fails cleanly
  await assert.rejects(
    () => registerOwnerAndRestaurant(inputA, db as any),
    (err: any) => err.status === 409
  );

  // Login works with mobile number
  const loggedIn = await authenticateOwner(
    { identifier: '+919876543210', password: 'StrongPassword123', rememberMe: true },
    db as any
  );
  assert.equal(loggedIn.restaurant.id, regA.restaurant.id);

  // Wrong password fails with 401
  await assert.rejects(
    () =>
      authenticateOwner(
        { identifier: 'aarav@saffron.in', password: 'WrongPassword', rememberMe: false },
        db as any
      ),
    (err: any) => err.status === 401
  );

  // Honest dashboard overview never fabricates numbers
  const overviewManual = await buildDashboardOverview(regA.restaurant.id, db as any);
  assert.equal(overviewManual.metrics.totalOrders.available, false);
  assert.equal(overviewManual.metrics.totalOrders.displayText, 'No data available');
  assert.equal(overviewManual.metrics.totalRevenue.value, null);

  // Update ordering mode to ONLINE and verify persistence
  const updatedMode = await updateRestaurantOrderingMode(
    regA.restaurant.id,
    { orderingMode: 'ONLINE' },
    db as any
  );
  assert.equal(updatedMode.orderingMode, 'ONLINE');

  const updatedProfile = await updateRestaurantProfile(
    regA.restaurant.id,
    { address: '14 MG Road', status: 'ACTIVE' },
    db as any
  );
  assert.equal(updatedProfile.status, 'ACTIVE');
  assert.equal(updatedProfile.address, '14 MG Road');
});

test('Tenant Isolation Middleware: ignores client-supplied restaurantId and enforces JWT + DB ownership', async (t) => {
  const { db } = createInMemoryDb();
  const secret = 'test-only-signing-secret-with-32-plus-chars';

  const ownerA = await registerOwnerAndRestaurant(
    registerSchema.parse({
      restaurantName: 'Alpha Diner',
      ownerName: 'Alpha',
      email: 'alpha@dinovo.test',
      mobile: '',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    }),
    db as any
  );

  const ownerB = await registerOwnerAndRestaurant(
    registerSchema.parse({
      restaurantName: 'Beta Cafe',
      ownerName: 'Beta',
      email: 'beta@dinovo.test',
      mobile: '',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    }),
    db as any
  );

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  const requireAuth = createRequireAuth(db as any, secret);

  app.get('/protected/overview', requireAuth, async (req, res, next) => {
    try {
      const overview = await buildDashboardOverview(req.auth!.restaurantId, db as any);
      res.json(overview);
    } catch (err) {
      next(err);
    }
  });
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());

  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  // 1. Unauthenticated access rejected (401)
  const unauth = await fetch(`${baseUrl}/protected/overview`);
  assert.equal(unauth.status, 401);

  // 2. Owner A trying to spoof Restaurant B via header/query still only accesses Restaurant A
  const tokenA = signSessionToken(
    { ownerId: ownerA.owner.id, restaurantId: ownerA.restaurant.id },
    false,
    secret
  );
  const spoofAttempt = await fetch(
    `${baseUrl}/protected/overview?restaurantId=${ownerB.restaurant.id}`,
    {
      headers: {
        Authorization: `Bearer ${tokenA}`,
        'x-restaurant-id': ownerB.restaurant.id,
      },
    }
  );
  assert.equal(spoofAttempt.status, 200);
  const spoofBody = (await spoofAttempt.json()) as { restaurant: { id: string } };
  assert.equal(spoofBody.restaurant.id, ownerA.restaurant.id);

  // 3. Forged JWT pairing Owner A with Restaurant B rejected (403)
  const crossToken = signSessionToken(
    { ownerId: ownerA.owner.id, restaurantId: ownerB.restaurant.id },
    false,
    secret
  );
  const forbidden = await fetch(`${baseUrl}/protected/overview`, {
    headers: { Authorization: `Bearer ${crossToken}` },
  });
  assert.equal(forbidden.status, 403);
});

test('Express Routes: health check, validation error handling, logout, and protected routes', async (t) => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());

  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  const healthJson = (await health.json()) as { status: string };
  assert.equal(healthJson.status, 'ok');

  const invalidRegister = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'bad' }),
  });
  assert.equal(invalidRegister.status, 400);
  const regErr = (await invalidRegister.json()) as { error: string; details: unknown[] };
  assert.equal(regErr.error, 'Validation failed');
  assert.ok(Array.isArray(regErr.details) && regErr.details.length > 0);

  const logout = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
  assert.equal(logout.status, 200);

  const unauthOverview = await fetch(`${baseUrl}/api/dashboard/overview`);
  assert.equal(unauthOverview.status, 401);

  const unauthMode = await fetch(`${baseUrl}/api/dashboard/restaurant/ordering-mode`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderingMode: 'ONLINE' }),
  });
  assert.equal(unauthMode.status, 401);
});

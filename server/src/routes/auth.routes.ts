import { Router } from 'express';
import { env } from '../config/env.js';
import { loginSchema, registerSchema } from '../validators/auth.validator.js';
import {
  authenticateOwner,
  getOwnerSessionContext,
  registerOwnerAndRestaurant,
} from '../services/auth.service.js';
import { requireAuth, signSessionToken } from '../middleware/auth.middleware.js';

export const authRouter = Router();

function cookieOptions(rememberMe?: boolean) {
  return {
    httpOnly: true,
    sameSite: (env.crossOriginCookies ? 'none' : 'lax') as 'none' | 'lax',
    secure: env.nodeEnv === 'production' || env.crossOriginCookies,
    ...(rememberMe !== undefined
      ? { maxAge: rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000 }
      : {}),
  };
}

function setSessionCookie(res: import('express').Response, token: string, rememberMe: boolean) {
  res.cookie('dinovo_token', token, cookieOptions(rememberMe));
}

authRouter.post('/register', async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const { owner, restaurant } = await registerOwnerAndRestaurant(input);

    const token = signSessionToken({
      ownerId: owner.id,
      restaurantId: restaurant.id,
    });
    setSessionCookie(res, token, true);

    res.status(201).json({
      message: 'Restaurant account created successfully.',
      token,
      owner,
      restaurant,
      restaurants: [restaurant],
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const { owner, restaurant, restaurants } = await authenticateOwner(input);

    const token = signSessionToken(
      {
        ownerId: owner.id,
        restaurantId: restaurant.id,
      },
      input.rememberMe
    );
    setSessionCookie(res, token, input.rememberMe);

    res.json({
      message: 'Signed in successfully.',
      token,
      owner,
      restaurant,
      restaurants,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('dinovo_token', cookieOptions());
  res.json({ message: 'Signed out successfully.' });
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const session = await getOwnerSessionContext(
      req.auth!.ownerId,
      req.auth!.restaurantId
    );
    res.json(session);
  } catch (err) {
    next(err);
  }
});

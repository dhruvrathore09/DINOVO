import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma as defaultPrisma } from '../lib/prisma.js';

export interface AuthTokenPayload {
  ownerId: string;
  restaurantId: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: {
        ownerId: string;
        restaurantId: string;
      };
    }
  }
}

export function signSessionToken(
  payload: AuthTokenPayload,
  rememberMe = true,
  secret = env.jwtSecret
): string {
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.sign(payload, secret, {
    expiresIn: rememberMe ? '30d' : (env.jwtExpiresIn as jwt.SignOptions['expiresIn']),
  });
}

export function extractSessionToken(req: Request): string | null {
  const cookieToken = req.cookies?.dinovo_token;
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return null;
}

export function createRequireAuth(
  db: Pick<typeof defaultPrisma, 'restaurant'> = defaultPrisma,
  secret = env.jwtSecret
) {
  return async function requireAuth(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const token = extractSessionToken(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    if (!secret) {
      res.status(500).json({ error: 'Server authentication configuration is incomplete.' });
      return;
    }

    try {
      const decoded = jwt.verify(token, secret) as AuthTokenPayload;
      if (!decoded?.ownerId || !decoded?.restaurantId) {
        res.status(401).json({ error: 'Invalid session payload.' });
        return;
      }

      // Derive restaurant access strictly from verified JWT + DB ownership check.
      // Never trust restaurant IDs supplied by frontend headers, query params, or body.
      const restaurant = await db.restaurant.findFirst({
        where: {
          id: decoded.restaurantId,
          ownerId: decoded.ownerId,
        },
        select: { id: true, ownerId: true },
      });

      if (!restaurant) {
        res.status(403).json({ error: 'Access denied for this restaurant.' });
        return;
      }

      req.auth = {
        ownerId: restaurant.ownerId,
        restaurantId: restaurant.id,
      };
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired session.' });
    }
  };
}

export const requireAuth = createRequireAuth();

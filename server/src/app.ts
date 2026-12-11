import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { authRouter } from './routes/auth.routes.js';
import { dashboardRouter } from './routes/dashboard.routes.js';
import { menuRouter } from './routes/menu.routes.js';
import { tableRouter } from './routes/table.routes.js';
import { orderRouter } from './routes/order.routes.js';
import { engagementRouter } from './routes/engagement.routes.js';
import { managementRouter } from './routes/management.routes.js';
import { analyticsRouter } from './routes/analytics.routes.js';
import { publicRouter } from './routes/public.routes.js';
import { errorHandler } from './middleware/error.middleware.js';

export function createApp() {
  const app = express();

  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'dinovo-api' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/dashboard', menuRouter);
  app.use('/api/dashboard', tableRouter);
  app.use('/api/dashboard', orderRouter);
  app.use('/api/dashboard', engagementRouter);
  app.use('/api/dashboard', managementRouter);
  app.use('/api/dashboard', analyticsRouter);
  app.use('/api/public', publicRouter);

  app.use(errorHandler);
  return app;
}

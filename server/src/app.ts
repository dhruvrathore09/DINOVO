import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

function resolveClientDistDir(): string | null {
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(moduleDir, '../../client/dist'),
    path.resolve(process.cwd(), 'client/dist'),
    path.resolve(process.cwd(), '../client/dist'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return null;
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  app.use(
    cors({
      origin: allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));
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

  if (env.nodeEnv === 'production' || process.env.SERVE_CLIENT === 'true') {
    const clientDistDir = resolveClientDistDir();
    if (clientDistDir) {
      const indexHtml = path.join(clientDistDir, 'index.html');
      app.use(express.static(clientDistDir));
      app.use((req, res, next) => {
        if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api')) {
          return next();
        }
        return res.sendFile(indexHtml);
      });
    }
  }

  app.use(errorHandler);
  return app;
}

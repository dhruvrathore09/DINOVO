import { Router } from 'express';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { getRestaurantById } from '../services/restaurant.service.js';
import {
  buildGeneralMenuUrl,
  createTableWithQr,
  deactivateTableAndQr,
  getTableQrUrlForDownload,
  listTablesWithQr,
  regenerateTableQr,
  renderQrPdfSheet,
  renderQrPngBuffer,
  toggleGeneralQr,
  updateTableDetails,
} from '../services/tableQr.service.js';
import {
  createTableSchema,
  updateGeneralQrSchema,
  updateTableSchema,
} from '../validators/table.validator.js';

export const tableRouter = Router();

tableRouter.use(requireAuth);

function resolveClientBaseUrl(req: import('express').Request): string {
  const configured = env.clientUrl
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const origin = req.headers.origin;
  if (typeof origin === 'string' && configured.includes(origin)) {
    return origin;
  }
  const referer = req.headers.referer;
  if (typeof referer === 'string') {
    try {
      const refOrigin = new URL(referer).origin;
      if (configured.includes(refOrigin)) {
        return refOrigin;
      }
    } catch {
      // ignore malformed referer
    }
  }
  const host = req.get('host');
  if (host && env.nodeEnv === 'production' && (!process.env.CLIENT_URL || configured.includes(host))) {
    return `${req.protocol}://${host}`;
  }
  return configured[0] || (host ? `${req.protocol}://${host}` : 'http://localhost:5173');
}

tableRouter.get('/tables', async (req, res, next) => {
  try {
    const data = await listTablesWithQr(req.auth!.restaurantId, resolveClientBaseUrl(req));
    res.json(data);
  } catch (err) {
    next(err);
  }
});

tableRouter.post('/tables', async (req, res, next) => {
  try {
    const input = createTableSchema.parse(req.body);
    const table = await createTableWithQr(
      req.auth!.restaurantId,
      input,
      resolveClientBaseUrl(req)
    );
    res.status(201).json({ message: 'Table and unique QR code created.', table });
  } catch (err) {
    next(err);
  }
});

tableRouter.patch('/tables/general-qr', async (req, res, next) => {
  try {
    const { generalQrEnabled } = updateGeneralQrSchema.parse(req.body);
    const updated = await toggleGeneralQr(req.auth!.restaurantId, generalQrEnabled);
    res.json({
      message: generalQrEnabled
        ? 'General Restaurant QR enabled.'
        : 'General Restaurant QR disabled.',
      restaurant: updated,
    });
  } catch (err) {
    next(err);
  }
});

tableRouter.get('/tables/general-qr.png', async (req, res, next) => {
  try {
    const restaurant = await getRestaurantById(req.auth!.restaurantId);
    const url = buildGeneralMenuUrl(resolveClientBaseUrl(req), restaurant.slug);
    const png = await renderQrPngBuffer(url);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${restaurant.slug}-general-qr.png"`
    );
    res.send(png);
  } catch (err) {
    next(err);
  }
});

tableRouter.get('/tables/qr-pdf', async (req, res, next) => {
  try {
    const { restaurant, tables } = await listTablesWithQr(
      req.auth!.restaurantId,
      resolveClientBaseUrl(req)
    );

    const activeTables = tables.filter((t) => t.isActive && t.qrStatus === 'ACTIVE' && t.qrUrl);
    const entries: Array<{ label: string; subtitle: string; url: string }> = activeTables.map(
      (t) => ({
        label: t.tableName,
        subtitle: 'Table QR — Scan to view menu',
        url: t.qrUrl!,
      })
    );

    if (restaurant.generalQrEnabled) {
      entries.push({
        label: 'General Restaurant QR',
        subtitle: 'Entrance / Reception / Promotional Menu',
        url: restaurant.generalQrUrl,
      });
    }

    const pdf = await renderQrPdfSheet(restaurant.name, entries);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${restaurant.slug}-qr-codes.pdf"`
    );
    res.send(pdf);
  } catch (err) {
    next(err);
  }
});

tableRouter.patch('/tables/:id', async (req, res, next) => {
  try {
    const input = updateTableSchema.parse(req.body);
    const table = await updateTableDetails(
      req.auth!.restaurantId,
      req.params.id,
      input,
      resolveClientBaseUrl(req)
    );
    res.json({ message: 'Table updated (existing QR preserved).', table });
  } catch (err) {
    next(err);
  }
});

tableRouter.delete('/tables/:id', async (req, res, next) => {
  try {
    await deactivateTableAndQr(req.auth!.restaurantId, req.params.id);
    res.json({ message: 'Table deactivated and its QR code revoked.' });
  } catch (err) {
    next(err);
  }
});

tableRouter.post('/tables/:id/regenerate-qr', async (req, res, next) => {
  try {
    const table = await regenerateTableQr(
      req.auth!.restaurantId,
      req.params.id,
      resolveClientBaseUrl(req)
    );
    res.json({
      message: 'New QR code generated. Previous QR token is now invalid.',
      table,
    });
  } catch (err) {
    next(err);
  }
});

tableRouter.get('/tables/:id/qr.png', async (req, res, next) => {
  try {
    const info = await getTableQrUrlForDownload(
      req.auth!.restaurantId,
      req.params.id,
      resolveClientBaseUrl(req)
    );
    const png = await renderQrPngBuffer(info.url);
    const safeName = info.tableName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}-qr.png"`);
    res.send(png);
  } catch (err) {
    next(err);
  }
});

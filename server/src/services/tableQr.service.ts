import QRCode from 'qrcode';
import PDFDocument from 'pdfkit';
import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import { FREE_MAX_TABLES, getRestaurantPlan } from '../lib/plan.js';
import { decryptQrToken, encryptQrToken, generateRawQrToken, hashQrToken } from '../lib/qrCrypto.js';
import type { CreateTableInput, UpdateTableInput } from '../validators/table.validator.js';

export interface TableQrView {
  id: string;
  tableName: string;
  capacity: number;
  status: 'AVAILABLE' | 'OCCUPIED';
  isActive: boolean;
  createdAt: Date;
  qrStatus: 'ACTIVE' | 'INACTIVE';
  qrCreatedAt: Date | null;
  qrUrl: string | null;
}

export function buildGeneralMenuUrl(clientBaseUrl: string, restaurantSlug: string): string {
  const base = clientBaseUrl.replace(/\/$/, '');
  return `${base}/menu/${restaurantSlug}`;
}

export function buildTableMenuUrl(
  clientBaseUrl: string,
  restaurantSlug: string,
  rawToken: string
): string {
  return `${buildGeneralMenuUrl(clientBaseUrl, restaurantSlug)}?table=${encodeURIComponent(rawToken)}`;
}

function mapTableView(
  table: {
    id: string;
    tableName: string;
    capacity: number;
    status: 'AVAILABLE' | 'OCCUPIED';
    isActive: boolean;
    createdAt: Date;
    qrTokens: Array<{
      isActive: boolean;
      createdAt: Date;
      encryptedToken: string;
    }>;
  },
  restaurantSlug: string,
  clientBaseUrl: string,
  encryptionKey?: string
): TableQrView {
  const activeToken = table.isActive ? table.qrTokens.find((t) => t.isActive) : undefined;
  let qrUrl: string | null = null;
  let qrReadable = false;
  if (activeToken) {
    try {
      const raw = decryptQrToken(activeToken.encryptedToken, encryptionKey);
      qrUrl = buildTableMenuUrl(clientBaseUrl, restaurantSlug, raw);
      qrReadable = true;
    } catch (err) {
      console.warn(`[Dinovo] Unable to decrypt QR token for table ${table.id}:`, err);
    }
  }

  return {
    id: table.id,
    tableName: table.tableName,
    capacity: table.capacity,
    status: table.status,
    isActive: table.isActive,
    createdAt: table.createdAt,
    qrStatus: qrReadable ? 'ACTIVE' : 'INACTIVE',
    qrCreatedAt: activeToken?.createdAt ?? table.qrTokens[0]?.createdAt ?? null,
    qrUrl,
  };
}

export async function listTablesWithQr(
  restaurantId: string,
  clientBaseUrl: string,
  db = defaultPrisma,
  encryptionKey?: string
) {
  const restaurant = await db.restaurant.findUnique({
    where: { id: restaurantId },
    select: { id: true, name: true, slug: true, generalQrEnabled: true, orderingMode: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  const [tables, plan] = await Promise.all([
    db.restaurantTable.findMany({
      where: { restaurantId },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
      include: {
        qrTokens: {
          orderBy: { createdAt: 'desc' },
          take: 2,
        },
      },
    }),
    getRestaurantPlan(restaurantId, db),
  ]);

  return {
    restaurant: {
      name: restaurant.name,
      slug: restaurant.slug,
      generalQrEnabled: restaurant.generalQrEnabled,
      orderingMode: restaurant.orderingMode,
      generalQrUrl: buildGeneralMenuUrl(clientBaseUrl, restaurant.slug),
    },
    planTier: plan.planTier,
    maxTables: plan.planTier === 'PRO' ? null : FREE_MAX_TABLES,
    tables: tables.map((t) => mapTableView(t, restaurant.slug, clientBaseUrl, encryptionKey)),
  };
}

export async function createTableWithQr(
  restaurantId: string,
  input: CreateTableInput,
  clientBaseUrl: string,
  db = defaultPrisma,
  encryptionKey?: string
) {
  const restaurant = await db.restaurant.findUnique({
    where: { id: restaurantId },
    select: { id: true, slug: true },
  });
  if (!restaurant) {
    throw new HttpError(404, 'Restaurant not found.');
  }

  const [plan, currentCount] = await Promise.all([
    getRestaurantPlan(restaurantId, db),
    db.restaurantTable.count({ where: { restaurantId } }),
  ]);

  if (plan.planTier !== 'PRO' && currentCount >= FREE_MAX_TABLES) {
    throw new HttpError(
      403,
      `Free plan includes up to ${FREE_MAX_TABLES} table QRs. Upgrade to Dinovo Pro for unlimited tables.`
    );
  }

  const rawToken = generateRawQrToken();
  const tokenHash = hashQrToken(rawToken);
  const encryptedToken = encryptQrToken(rawToken, encryptionKey);

  const created = await db.$transaction(async (tx) => {
    const table = await tx.restaurantTable.create({
      data: {
        restaurantId,
        tableName: input.tableName,
        capacity: input.capacity,
      },
    });

    const qr = await tx.qrToken.create({
      data: {
        restaurantId,
        tableId: table.id,
        tokenHash,
        encryptedToken,
        isActive: true,
      },
    });

    return { ...table, qrTokens: [qr] };
  });

  return mapTableView(created, restaurant.slug, clientBaseUrl, encryptionKey);
}

export async function updateTableDetails(
  restaurantId: string,
  tableId: string,
  input: UpdateTableInput,
  clientBaseUrl: string,
  db = defaultPrisma,
  encryptionKey?: string
) {
  const [restaurant, existing] = await Promise.all([
    db.restaurant.findUnique({ where: { id: restaurantId }, select: { slug: true } }),
    db.restaurantTable.findFirst({ where: { id: tableId, restaurantId } }),
  ]);
  if (!restaurant || !existing) {
    throw new HttpError(404, 'Table not found.');
  }

  // Editing table name/capacity/status preserves existing active QR token.
  const updated = await db.restaurantTable.update({
    where: { id: tableId },
    data: {
      ...(input.tableName !== undefined ? { tableName: input.tableName } : {}),
      ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    include: {
      qrTokens: {
        orderBy: { createdAt: 'desc' },
        take: 2,
      },
    },
  });

  return mapTableView(updated, restaurant.slug, clientBaseUrl, encryptionKey);
}

export async function deactivateTableAndQr(
  restaurantId: string,
  tableId: string,
  db = defaultPrisma
) {
  const existing = await db.restaurantTable.findFirst({
    where: { id: tableId, restaurantId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Table not found.');
  }

  await db.$transaction(async (tx) => {
    await tx.restaurantTable.update({
      where: { id: tableId },
      data: { isActive: false },
    });
    await tx.qrToken.updateMany({
      where: { restaurantId, tableId, isActive: true },
      data: { isActive: false, revokedAt: new Date() },
    });
  });
}

export async function regenerateTableQr(
  restaurantId: string,
  tableId: string,
  clientBaseUrl: string,
  db = defaultPrisma,
  encryptionKey?: string
) {
  const [restaurant, table] = await Promise.all([
    db.restaurant.findUnique({ where: { id: restaurantId }, select: { slug: true } }),
    db.restaurantTable.findFirst({ where: { id: tableId, restaurantId } }),
  ]);

  if (!restaurant || !table) {
    throw new HttpError(404, 'Table not found.');
  }
  if (!table.isActive) {
    throw new HttpError(400, 'Cannot regenerate QR for an inactive table.');
  }

  const rawToken = generateRawQrToken();
  const tokenHash = hashQrToken(rawToken);
  const encryptedToken = encryptQrToken(rawToken, encryptionKey);

  const updated = await db.$transaction(async (tx) => {
    await tx.qrToken.updateMany({
      where: { restaurantId, tableId, isActive: true },
      data: { isActive: false, revokedAt: new Date() },
    });

    const freshToken = await tx.qrToken.create({
      data: {
        restaurantId,
        tableId,
        tokenHash,
        encryptedToken,
        isActive: true,
      },
    });

    return { ...table, qrTokens: [freshToken] };
  });

  return mapTableView(updated, restaurant.slug, clientBaseUrl, encryptionKey);
}

export async function toggleGeneralQr(
  restaurantId: string,
  generalQrEnabled: boolean,
  db = defaultPrisma
) {
  return db.restaurant.update({
    where: { id: restaurantId },
    data: { generalQrEnabled },
    select: { id: true, slug: true, generalQrEnabled: true },
  });
}

export async function getTableQrUrlForDownload(
  restaurantId: string,
  tableId: string,
  clientBaseUrl: string,
  db = defaultPrisma,
  encryptionKey?: string
) {
  const [restaurant, table] = await Promise.all([
    db.restaurant.findUnique({ where: { id: restaurantId }, select: { slug: true } }),
    db.restaurantTable.findFirst({
      where: { id: tableId, restaurantId, isActive: true },
      include: { qrTokens: { where: { isActive: true }, take: 1 } },
    }),
  ]);

  if (!restaurant || !table || table.qrTokens.length === 0) {
    throw new HttpError(404, 'Active table QR code not found.');
  }

  const rawToken = decryptQrToken(table.qrTokens[0].encryptedToken, encryptionKey);
  return {
    tableName: table.tableName,
    url: buildTableMenuUrl(clientBaseUrl, restaurant.slug, rawToken),
  };
}

export async function renderQrPngBuffer(url: string): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: 'png',
    width: 600,
    margin: 2,
    color: {
      dark: '#3A3D3A',
      light: '#FBF8EC',
    },
  });
}

export async function renderQrPdfSheet(
  restaurantName: string,
  entries: Array<{ label: string; subtitle: string; url: string }>
): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  const chunks: Buffer[] = [];
  doc.on('data', (c: Buffer) => chunks.push(c));

  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  doc.fontSize(20).fillColor('#3A3D3A').text(`${restaurantName} — Dinovo QR Codes`, {
    align: 'center',
  });
  doc.moveDown(0.3);
  doc
    .fontSize(10)
    .fillColor('#27425D')
    .text('Scan with your phone camera to open the digital menu.', { align: 'center' });
  doc.moveDown(1.2);

  const cols = 2;
  const cardWidth = 240;
  const cardHeight = 220;
  const startX = 48;
  let col = 0;
  let y = doc.y;

  for (const entry of entries) {
    if (y + cardHeight > doc.page.height - 40) {
      doc.addPage();
      y = 48;
      col = 0;
    }

    const x = startX + col * (cardWidth + 32);
    doc.roundedRect(x, y, cardWidth, cardHeight, 10).strokeColor('#CBD5E1').stroke();

    const qrPng = await renderQrPngBuffer(entry.url);
    doc.image(qrPng, x + 55, y + 16, { width: 130, height: 130 });

    doc
      .fontSize(13)
      .fillColor('#3A3D3A')
      .text(entry.label, x + 12, y + 156, { width: cardWidth - 24, align: 'center' });
    doc
      .fontSize(9)
      .fillColor('#27425D')
      .text(entry.subtitle, x + 12, y + 176, { width: cardWidth - 24, align: 'center' });

    col++;
    if (col >= cols) {
      col = 0;
      y += cardHeight + 22;
    }
  }

  doc.end();
  return done;
}

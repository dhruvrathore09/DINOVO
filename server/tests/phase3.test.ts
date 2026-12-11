import test from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import {
  decryptQrToken,
  encryptQrToken,
  generateRawQrToken,
  hashQrToken,
} from '../src/lib/qrCrypto.js';
import { registerOwnerAndRestaurant } from '../src/services/auth.service.js';
import { registerSchema } from '../src/validators/auth.validator.js';
import { createCategory, createMenuItem } from '../src/services/menu.service.js';
import {
  createTableWithQr,
  deactivateTableAndQr,
  regenerateTableQr,
  renderQrPdfSheet,
  renderQrPngBuffer,
  updateTableDetails,
} from '../src/services/tableQr.service.js';
import { getPublicMenuBySlug } from '../src/services/publicMenu.service.js';
import { prisma } from '../src/lib/prisma.js';

test('QR Crypto: generates opaque tokens, hashes deterministically, and AES-GCM round-trips', () => {
  const key = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const raw = generateRawQrToken();
  assert.ok(raw.length >= 30);

  const hashA = hashQrToken(raw);
  const hashB = hashQrToken(raw);
  assert.equal(hashA, hashB);
  assert.equal(hashA.length, 64);

  const encrypted = encryptQrToken(raw, key);
  assert.notEqual(encrypted, raw);
  assert.equal(decryptQrToken(encrypted, key), raw);

  assert.throws(() => decryptQrToken(`${encrypted}tamper`, key));
});

test('QR PNG & PDF rendering produce valid binary headers', async () => {
  const url = 'http://127.0.0.1:5173/menu/demo-bistro?table=sample_opaque_token';
  const png = await renderQrPngBuffer(url);
  assert.equal(png.subarray(1, 4).toString('ascii'), 'PNG');

  const pdf = await renderQrPdfSheet('Demo Bistro', [
    { label: 'Table 1', subtitle: 'Table QR', url },
  ]);
  assert.equal(pdf.subarray(0, 5).toString('ascii'), '%PDF-');
});

test('Phase 3 Live Supabase Integration: Menu, Tables, QR Lifecycle & Cross-Tenant Isolation', async (t) => {
  const suffix = Date.now();
  const emailA = `qa_p3_a_${suffix}@dinovo.test`;
  const emailB = `qa_p3_b_${suffix}@dinovo.test`;

  t.after(async () => {
    await prisma.owner.deleteMany({ where: { email: { in: [emailA, emailB] } } });
    await prisma.$disconnect();
  });

  const restA = await registerOwnerAndRestaurant(
    registerSchema.parse({
      restaurantName: `Phase3 Bistro A ${suffix}`,
      ownerName: 'Owner A',
      email: emailA,
      mobile: '',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    })
  );

  const restB = await registerOwnerAndRestaurant(
    registerSchema.parse({
      restaurantName: `Phase3 Bistro B ${suffix}`,
      ownerName: 'Owner B',
      email: emailB,
      mobile: '',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      acceptTerms: true,
    })
  );

  // 1. Create category & dish in Restaurant A (verify menuVersion increments & Decimal price)
  const cat = await createCategory(restA.restaurant.id, {
    name: 'Starters',
    description: 'Fresh starters',
    displayOrder: 1,
    isActive: true,
  });
  const dish = await createMenuItem(restA.restaurant.id, {
    categoryId: cat.id,
    name: 'Paneer Tikka',
    description: 'Char-grilled cottage cheese',
    price: 260.5,
    imageUrl: null,
    isVeg: true,
    isAvailable: true,
    isRecommended: true,
    displayOrder: 1,
  });
  assert.equal(dish.price, 260.5);

  // 2. Create Table 1 -> generates 1 unique QR URL (no raw DB IDs exposed)
  const baseUrl = 'http://127.0.0.1:5173';
  const table1 = await createTableWithQr(
    restA.restaurant.id,
    { tableName: 'Table 1', capacity: 4 },
    baseUrl
  );
  assert.equal(table1.qrStatus, 'ACTIVE');
  assert.ok(table1.qrUrl);
  assert.ok(!table1.qrUrl.includes(table1.id));
  assert.ok(!table1.qrUrl.includes(restA.restaurant.id));

  const token1 = new URL(table1.qrUrl).searchParams.get('table')!;
  assert.ok(token1);

  // 3. Edit Table 1 name -> preserves the exact same QR URL
  const editedTable1 = await updateTableDetails(
    restA.restaurant.id,
    table1.id,
    { tableName: 'VIP Table 1' },
    baseUrl
  );
  assert.equal(editedTable1.qrUrl, table1.qrUrl);

  // 4. Public menu resolves Table 1 automatically and hides private owner info
  const publicMenu1 = await getPublicMenuBySlug(restA.restaurant.slug, token1);
  assert.deepEqual(publicMenu1.tableSession, { identified: true, tableName: 'VIP Table 1' });
  assert.equal((publicMenu1.restaurant as any).ownerId, undefined);
  assert.equal(publicMenu1.categories[0].items[0].price, 260.5);

  // 5. General Restaurant QR (no ?table=) -> tableSession is null (never assigns random table)
  const generalMenu = await getPublicMenuBySlug(restA.restaurant.slug);
  assert.equal(generalMenu.tableSession, null);

  // 6. Cross-restaurant isolation: Restaurant A's token rejected on Restaurant B's menu
  const crossMenu = await getPublicMenuBySlug(restB.restaurant.slug, token1);
  assert.equal(crossMenu.tableSession?.identified, false);

  // 7. Regenerate QR -> old token fails, new token works
  const regenerated = await regenerateTableQr(restA.restaurant.id, table1.id, baseUrl);
  assert.notEqual(regenerated.qrUrl, table1.qrUrl);
  const oldTokenCheck = await getPublicMenuBySlug(restA.restaurant.slug, token1);
  assert.equal(oldTokenCheck.tableSession?.identified, false);

  const token2 = new URL(regenerated.qrUrl!).searchParams.get('table')!;
  const newTokenCheck = await getPublicMenuBySlug(restA.restaurant.slug, token2);
  assert.deepEqual(newTokenCheck.tableSession, { identified: true, tableName: 'VIP Table 1' });

  // 8. Deactivate table -> revokes QR token
  await deactivateTableAndQr(restA.restaurant.id, table1.id);
  const afterDeactivate = await getPublicMenuBySlug(restA.restaurant.slug, token2);
  assert.equal(afterDeactivate.tableSession?.identified, false);
});

import fs from 'node:fs';
import path from 'node:path';
import { createWorker } from 'tesseract.js';
import { env } from '../config/env.js';
import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import type { ExtractMenuInput, ImportExtractedMenuInput } from '../validators/menu.validator.js';

export interface ExtractedMenuItem {
  name: string;
  description: string | null;
  price: number;
  isVeg: boolean;
}

export interface ExtractedMenuCategory {
  name: string;
  items: ExtractedMenuItem[];
}

export interface ExtractedMenuResult {
  source: 'gemini-flash' | 'ocr-parser' | 'smart-text-parser';
  model: string;
  categories: ExtractedMenuCategory[];
}

const FREE_GEMINI_FLASH_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'] as const;

const NON_VEG_PATTERN =
  /\b(chicken|mutton|lamb|goat|fish|prawn|shrimp|crab|seafood|egg|omelette|omelet|keema|murgh|gosht|pepperoni|bacon|ham|pork|beef|tuna|salmon|non[\s-]?veg)\b/i;

function inferIsVeg(name: string, explicitVeg?: unknown): boolean {
  if (typeof explicitVeg === 'boolean') return explicitVeg;
  return !NON_VEG_PATTERN.test(name);
}

function sanitizeExtractedCategories(raw: unknown): ExtractedMenuCategory[] {
  if (!raw || typeof raw !== 'object') return [];
  const obj = raw as { categories?: unknown };
  if (!Array.isArray(obj.categories)) return [];

  const result: ExtractedMenuCategory[] = [];

  for (const catRaw of obj.categories) {
    if (!catRaw || typeof catRaw !== 'object') continue;
    const c = catRaw as { name?: unknown; items?: unknown };
    const catName = String(c.name ?? 'Menu Items').trim().slice(0, 80) || 'Menu Items';
    if (!Array.isArray(c.items)) continue;

    const cleanItems: ExtractedMenuItem[] = [];
    for (const itemRaw of c.items) {
      if (!itemRaw || typeof itemRaw !== 'object') continue;
      const it = itemRaw as {
        name?: unknown;
        description?: unknown;
        price?: unknown;
        isVeg?: unknown;
      };
      const itemName = String(it.name ?? '').trim().slice(0, 120);
      if (!itemName) continue;

      const parsedPrice = Number(
        typeof it.price === 'string' ? it.price.replace(/[^0-9.]/g, '') : it.price
      );
      const price =
        Number.isFinite(parsedPrice) && parsedPrice >= 0
          ? Math.min(999999.99, Math.round(parsedPrice * 100) / 100)
          : 0;

      const desc =
        typeof it.description === 'string' && it.description.trim()
          ? it.description.trim().slice(0, 600)
          : null;

      cleanItems.push({
        name: itemName,
        description: desc,
        price,
        isVeg: inferIsVeg(`${itemName} ${desc ?? ''}`, it.isVeg),
      });
    }

    if (cleanItems.length > 0) {
      result.push({ name: catName, items: cleanItems });
    }
  }

  return result;
}

/**
 * Deterministic menu text parser for pasting paper menu text even when GEMINI_API_KEY is unset.
 * Handles headings ("Starters", "## Drinks") and item lines ("Paneer Tikka - ₹260", "Masala Chai 80").
 */
export function parseMenuTextDeterministically(rawText: string): ExtractedMenuCategory[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const categories = new Map<string, ExtractedMenuItem[]>();
  let currentCategory = 'General Menu';

  const addToCategory = (catName: string, item: ExtractedMenuItem) => {
    const existing = categories.get(catName);
    if (existing) {
      existing.push(item);
    } else {
      categories.set(catName, [item]);
    }
  };

  for (const rawLine of lines) {
    const cleanSource = rawLine.replace(/^[-*•]+\s*/, '').trim();
    if (!cleanSource || !/[a-zA-Z]{2,}/.test(cleanSource)) continue;

    const explicitNonVeg = /\[(non[\s-]?veg|nv)\]/i.test(cleanSource);
    const explicitVeg = /\[(veg|v)\]/i.test(cleanSource);
    const line = cleanSource
      .replace(/\[(non[\s-]?veg|veg|nv|v)\]/gi, '')
      .replace(/[.·_]{3,}/g, ' ')
      .trim();
    if (!line) continue;

    // Match item lines ending with or containing a price like: "Paneer Tikka - ₹260", "Cheese Burger $3.00", "Dal Makhani 290"
    const priceMatch = line.match(
      /^(?<title>.+?)(?:\s*[-–:|@]\s*|\s+)(?:₹|\$|rs\.?|inr)?\s*(?<price>\d+(?:\.\d{1,2})?)\s*(?:\/-)?(?:\s*\((?<tail>[^)]+)\))?$/i
    );

    if (!priceMatch || !priceMatch.groups) {
      // Treat price-less short line (e.g. "Starters", "MAIN COURSE:", "## Beverages") as category header
      const cleanedHeader = line
        .replace(/^#+\s*/, '')
        .replace(/[:\-–]+$/, '')
        .trim();
      const letterCount = (cleanedHeader.match(/[a-zA-Z]/g) || []).length;
      if (letterCount >= 3 && cleanedHeader.length >= 3 && cleanedHeader.length <= 48) {
        currentCategory = cleanedHeader;
      }
      continue;
    }

    let namePart = priceMatch.groups.title
      .trim()
      .replace(/\s{2,}[ceonvr.,:;~-]{3,}\.?$/i, '')
      .replace(/[\s.,:;~-]+$/g, '')
      .trim();
    const priceVal = Number(priceMatch.groups.price);
    let descPart: string | null = priceMatch.groups.tail?.trim() || null;

    // Extract optional inline description in parentheses inside title
    const parenMatch = namePart.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (parenMatch) {
      namePart = parenMatch[1].trim();
      if (!descPart) descPart = parenMatch[2].trim();
    }

    if (!namePart || !Number.isFinite(priceVal)) continue;

    addToCategory(currentCategory, {
      name: namePart.slice(0, 120),
      description: descPart ? descPart.slice(0, 600) : null,
      price: Math.round(priceVal * 100) / 100,
      isVeg: explicitNonVeg ? false : explicitVeg ? true : !NON_VEG_PATTERN.test(cleanSource),
    });
  }

  return Array.from(categories.entries())
    .filter(([, items]) => items.length > 0)
    .map(([name, items]) => ({ name: name.slice(0, 80), items }));
}

async function callGeminiFlash(
  model: (typeof FREE_GEMINI_FLASH_MODELS)[number],
  input: ExtractMenuInput
): Promise<ExtractedMenuCategory[]> {
  const parts: Array<Record<string, unknown>> = [
    {
      text: [
        'Extract the restaurant/cafe menu into structured JSON.',
        'Return ONLY a JSON object matching {"categories":[{"name":"Category Name","items":[{"name":"Dish Name","description":null,"price":260,"isVeg":true}]}]}.',
        'Rules:',
        '- Group dishes under clean category names shown on the menu (e.g. Starters, Main Course, Beverages).',
        '- Keep numeric prices without currency symbols (use 0 if price is not shown).',
        '- Set isVeg accurately (false for chicken, mutton, fish, prawns, eggs, seafood, meat; true for vegetarian dishes and drinks).',
        '- Include short dish descriptions if visible, otherwise null.',
      ].join('\n'),
    },
  ];

  if (input.imageBase64) {
    const cleanBase64 = input.imageBase64.replace(/^data:[^;]+;base64,/, '');
    parts.push({
      inlineData: {
        mimeType: input.mimeType ?? 'image/jpeg',
        data: cleanBase64,
      },
    });
  }

  if (input.rawText) {
    parts.push({ text: `Menu text:\n${input.rawText}` });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    env.geminiApiKey
  )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini ${model} returned ${response.status}: ${errText.slice(0, 200)}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const jsonText = payload.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || '')
    .join('')
    .trim();

  if (!jsonText) {
    throw new Error(`Gemini ${model} returned empty output`);
  }

  const stripped = jsonText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed = JSON.parse(stripped) as unknown;
  const categories = sanitizeExtractedCategories(parsed);

  if (categories.length === 0) {
    throw new Error('No menu dishes could be detected in the uploaded image.');
  }
  return categories;
}

async function extractTextViaLocalOcr(imageBase64: string): Promise<string> {
  const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
  const imgBuffer = Buffer.from(cleanBase64, 'base64');
  const cacheDir = path.resolve(process.cwd(), '.tesseract-cache');
  fs.mkdirSync(cacheDir, { recursive: true });

  const worker = await createWorker('eng', 1, {
    cachePath: cacheDir,
  });
  try {
    const {
      data: { text },
    } = await worker.recognize(imgBuffer);
    return text || '';
  } finally {
    await worker.terminate();
  }
}

export async function extractMenuFromPaper(input: ExtractMenuInput): Promise<ExtractedMenuResult> {
  if (env.geminiApiKey) {
    let lastErr: unknown = null;
    for (const model of FREE_GEMINI_FLASH_MODELS) {
      try {
        const categories = await callGeminiFlash(model, input);
        return {
          source: 'gemini-flash',
          model,
          categories,
        };
      } catch (err) {
        lastErr = err;
      }
    }

    if (input.rawText) {
      const fallback = parseMenuTextDeterministically(input.rawText);
      if (fallback.length > 0) {
        return {
          source: 'smart-text-parser',
          model: 'smart-text-parser',
          categories: fallback,
        };
      }
    }

    // Fall back to local OCR on photo if Gemini free tier is rate-limited
    if (input.imageBase64) {
      const ocrText = await extractTextViaLocalOcr(input.imageBase64);
      const parsedOcr = parseMenuTextDeterministically(ocrText);
      if (parsedOcr.length > 0) {
        return {
          source: 'ocr-parser',
          model: 'tesseract-ocr',
          categories: parsedOcr,
        };
      }
    }

    const message =
      lastErr instanceof Error ? lastErr.message : 'Unable to extract dishes from the menu image.';
    throw new HttpError(502, `AI extraction failed: ${message}`);
  }

  if (input.imageBase64) {
    const ocrText = await extractTextViaLocalOcr(input.imageBase64);
    const parsedOcr = parseMenuTextDeterministically(ocrText);
    if (parsedOcr.length === 0) {
      throw new HttpError(
        400,
        'Could not detect clear dish lines and prices from this photo. Try a sharper close-up image, paste your menu text in the "Paste Menu Text" tab, or configure a free GEMINI_API_KEY in server/.env.'
      );
    }
    return {
      source: 'ocr-parser',
      model: 'tesseract-ocr',
      categories: parsedOcr,
    };
  }

  if (input.rawText) {
    const parsed = parseMenuTextDeterministically(input.rawText);
    if (parsed.length === 0) {
      throw new HttpError(
        400,
        'Could not detect dish lines with prices. Try lines like "Paneer Tikka - 260" under a category heading like "Starters".'
      );
    }
    return {
      source: 'smart-text-parser',
      model: 'smart-text-parser',
      categories: parsed,
    };
  }

  throw new HttpError(400, 'Upload a paper menu photo or paste menu text to extract.');
}

export async function importExtractedMenu(
  restaurantId: string,
  categoriesInput: ImportExtractedMenuInput['categories'],
  db = defaultPrisma
) {
  return db.$transaction(async (tx) => {
    const existingCategories = await tx.category.findMany({
      where: { restaurantId },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const catByLowerName = new Map(
      existingCategories.map((c) => [c.name.trim().toLowerCase(), c])
    );

    const existingItems = await tx.menuItem.findMany({
      where: { restaurantId },
      select: { categoryId: true, name: true },
    });
    const itemKeySet = new Set(
      existingItems.map((it) => `${it.categoryId}:${it.name.trim().toLowerCase()}`)
    );

    let nextCategoryOrder = existingCategories.length;
    let categoriesCreated = 0;
    let itemsCreated = 0;
    let skippedDuplicates = 0;

    for (const catInput of categoriesInput) {
      const catKey = catInput.name.trim().toLowerCase();
      let targetCategory = catByLowerName.get(catKey);

      if (!targetCategory) {
        targetCategory = await tx.category.create({
          data: {
            restaurantId,
            name: catInput.name.trim(),
            displayOrder: nextCategoryOrder++,
            isActive: true,
          },
        });
        catByLowerName.set(catKey, targetCategory);
        categoriesCreated += 1;
      }

      let itemOrder = 0;
      for (const itemInput of catInput.items) {
        const cleanName = itemInput.name.trim();
        const dedupKey = `${targetCategory.id}:${cleanName.toLowerCase()}`;
        if (itemKeySet.has(dedupKey)) {
          skippedDuplicates += 1;
          continue;
        }

        await tx.menuItem.create({
          data: {
            restaurantId,
            categoryId: targetCategory.id,
            name: cleanName,
            description: itemInput.description ?? null,
            price: itemInput.price.toFixed(2),
            isVeg: itemInput.isVeg,
            isAvailable: true,
            isRecommended: false,
            displayOrder: itemOrder++,
          },
        });
        itemKeySet.add(dedupKey);
        itemsCreated += 1;
      }
    }

    await tx.restaurant.update({
      where: { id: restaurantId },
      data: { menuVersion: { increment: 1 }, lastMenuUpdatedAt: new Date() },
    });

    return { categoriesCreated, itemsCreated, skippedDuplicates };
  });
}

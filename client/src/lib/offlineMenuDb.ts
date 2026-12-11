import { openDB, type DBSchema } from 'idb';
import type { PublicMenuResponse } from '../services/publicMenuService';

export interface CachedRestaurantMenu {
  slug: string;
  data: PublicMenuResponse;
  menuVersion: number;
  lastSyncedAt: string;
}

interface DinovoOfflineSchema extends DBSchema {
  menus: {
    key: string;
    value: CachedRestaurantMenu;
  };
}

const DB_NAME = 'dinovo-offline-menus';
const STORE_NAME = 'menus';

async function getDb() {
  return openDB<DinovoOfflineSchema>(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slug' });
      }
    },
  });
}

export async function saveCachedRestaurantMenu(
  slug: string,
  data: PublicMenuResponse
): Promise<CachedRestaurantMenu> {
  const record: CachedRestaurantMenu = {
    slug,
    data,
    menuVersion: data.restaurant.menuVersion,
    lastSyncedAt: new Date().toISOString(),
  };

  try {
    const db = await getDb();
    await db.put(STORE_NAME, record);
  } catch {
    // Ignore storage quota or private-mode IndexedDB errors cleanly
  }

  return record;
}

export async function getCachedRestaurantMenu(
  slug: string
): Promise<CachedRestaurantMenu | null> {
  try {
    const db = await getDb();
    const record = await db.get(STORE_NAME, slug);
    return record ?? null;
  } catch {
    return null;
  }
}

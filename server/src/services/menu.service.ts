import { prisma as defaultPrisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';
import type {
  CreateCategoryInput,
  CreateMenuItemInput,
  UpdateCategoryInput,
  UpdateMenuItemInput,
} from '../validators/menu.validator.js';

export async function listCategories(restaurantId: string, db = defaultPrisma) {
  return db.category.findMany({
    where: { restaurantId },
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    include: {
      _count: { select: { items: true } },
    },
  });
}

export async function createCategory(
  restaurantId: string,
  input: CreateCategoryInput,
  db = defaultPrisma
) {
  return db.$transaction(async (tx) => {
    const category = await tx.category.create({
      data: {
        restaurantId,
        name: input.name,
        description: input.description ?? null,
        displayOrder: input.displayOrder,
        isActive: input.isActive,
      },
    });
    await tx.restaurant.update({
      where: { id: restaurantId },
      data: { menuVersion: { increment: 1 }, lastMenuUpdatedAt: new Date() },
    });
    return category;
  });
}

export async function updateCategory(
  restaurantId: string,
  categoryId: string,
  input: UpdateCategoryInput,
  db = defaultPrisma
) {
  const existing = await db.category.findFirst({
    where: { id: categoryId, restaurantId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Category not found.');
  }

  return db.$transaction(async (tx) => {
    const updated = await tx.category.update({
      where: { id: categoryId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    await tx.restaurant.update({
      where: { id: restaurantId },
      data: { menuVersion: { increment: 1 }, lastMenuUpdatedAt: new Date() },
    });
    return updated;
  });
}

export async function deleteCategory(
  restaurantId: string,
  categoryId: string,
  db = defaultPrisma
) {
  const existing = await db.category.findFirst({
    where: { id: categoryId, restaurantId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Category not found.');
  }

  await db.$transaction(async (tx) => {
    const categoryItems = await tx.menuItem.findMany({
      where: { restaurantId, categoryId },
      select: { id: true },
    });
    const itemIds = categoryItems.map((item) => item.id);
    if (itemIds.length > 0) {
      await tx.orderItem.updateMany({
        where: { restaurantId, menuItemId: { in: itemIds } },
        data: { menuItemId: null },
      });
      await tx.menuItem.deleteMany({
        where: { restaurantId, categoryId },
      });
    }
    await tx.category.delete({ where: { id: categoryId } });
    await tx.restaurant.update({
      where: { id: restaurantId },
      data: { menuVersion: { increment: 1 }, lastMenuUpdatedAt: new Date() },
    });
  });
}

export async function listMenuItems(restaurantId: string, db = defaultPrisma) {
  const items = await db.menuItem.findMany({
    where: { restaurantId },
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    include: {
      category: { select: { id: true, name: true } },
    },
  });
  return items.map((item) => ({
    ...item,
    price: Number(item.price),
  }));
}

export async function createMenuItem(
  restaurantId: string,
  input: CreateMenuItemInput,
  db = defaultPrisma
) {
  const category = await db.category.findFirst({
    where: { id: input.categoryId, restaurantId },
    select: { id: true },
  });
  if (!category) {
    throw new HttpError(400, 'Selected category does not belong to this restaurant.');
  }

  const created = await db.$transaction(async (tx) => {
    const item = await tx.menuItem.create({
      data: {
        restaurantId,
        categoryId: input.categoryId,
        name: input.name,
        description: input.description ?? null,
        price: input.price.toFixed(2),
        imageUrl: input.imageUrl ?? null,
        isVeg: input.isVeg,
        isAvailable: input.isAvailable,
        isRecommended: input.isRecommended,
        displayOrder: input.displayOrder,
      },
      include: { category: { select: { id: true, name: true } } },
    });
    await tx.restaurant.update({
      where: { id: restaurantId },
      data: { menuVersion: { increment: 1 }, lastMenuUpdatedAt: new Date() },
    });
    return item;
  });

  return { ...created, price: Number(created.price) };
}

export async function updateMenuItem(
  restaurantId: string,
  itemId: string,
  input: UpdateMenuItemInput,
  db = defaultPrisma
) {
  const existing = await db.menuItem.findFirst({
    where: { id: itemId, restaurantId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Menu item not found.');
  }

  if (input.categoryId) {
    const category = await db.category.findFirst({
      where: { id: input.categoryId, restaurantId },
      select: { id: true },
    });
    if (!category) {
      throw new HttpError(400, 'Selected category does not belong to this restaurant.');
    }
  }

  const updated = await db.$transaction(async (tx) => {
    const item = await tx.menuItem.update({
      where: { id: itemId },
      data: {
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.price !== undefined ? { price: input.price.toFixed(2) } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.isVeg !== undefined ? { isVeg: input.isVeg } : {}),
        ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
        ...(input.isRecommended !== undefined ? { isRecommended: input.isRecommended } : {}),
        ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
      },
      include: { category: { select: { id: true, name: true } } },
    });
    await tx.restaurant.update({
      where: { id: restaurantId },
      data: { menuVersion: { increment: 1 }, lastMenuUpdatedAt: new Date() },
    });
    return item;
  });

  return { ...updated, price: Number(updated.price) };
}

export async function deleteMenuItem(
  restaurantId: string,
  itemId: string,
  db = defaultPrisma
) {
  const existing = await db.menuItem.findFirst({
    where: { id: itemId, restaurantId },
    select: { id: true },
  });
  if (!existing) {
    throw new HttpError(404, 'Menu item not found.');
  }

  await db.$transaction(async (tx) => {
    await tx.orderItem.updateMany({
      where: { restaurantId, menuItemId: itemId },
      data: { menuItemId: null },
    });
    await tx.menuItem.delete({ where: { id: itemId } });
    await tx.restaurant.update({
      where: { id: restaurantId },
      data: { menuVersion: { increment: 1 }, lastMenuUpdatedAt: new Date() },
    });
  });
}

export async function clearRestaurantMenu(restaurantId: string, db = defaultPrisma) {
  return db.$transaction(async (tx) => {
    await tx.orderItem.updateMany({
      where: { restaurantId, menuItemId: { not: null } },
      data: { menuItemId: null },
    });
    const deletedItems = await tx.menuItem.deleteMany({
      where: { restaurantId },
    });
    const deletedCategories = await tx.category.deleteMany({
      where: { restaurantId },
    });
    await tx.restaurant.update({
      where: { id: restaurantId },
      data: { menuVersion: { increment: 1 }, lastMenuUpdatedAt: new Date() },
    });
    return {
      deletedCategories: deletedCategories.count,
      deletedItems: deletedItems.count,
    };
  });
}

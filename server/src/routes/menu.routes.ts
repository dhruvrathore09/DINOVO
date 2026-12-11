import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  listCategories,
  listMenuItems,
  updateCategory,
  updateMenuItem,
} from '../services/menu.service.js';
import {
  createCategorySchema,
  createMenuItemSchema,
  updateCategorySchema,
  updateMenuItemSchema,
} from '../validators/menu.validator.js';

export const menuRouter = Router();

menuRouter.use(requireAuth);

menuRouter.get('/categories', async (req, res, next) => {
  try {
    const categories = await listCategories(req.auth!.restaurantId);
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

menuRouter.post('/categories', async (req, res, next) => {
  try {
    const input = createCategorySchema.parse(req.body);
    const category = await createCategory(req.auth!.restaurantId, input);
    res.status(201).json({ message: 'Category created.', category });
  } catch (err) {
    next(err);
  }
});

menuRouter.patch('/categories/:id', async (req, res, next) => {
  try {
    const input = updateCategorySchema.parse(req.body);
    const category = await updateCategory(req.auth!.restaurantId, req.params.id, input);
    res.json({ message: 'Category updated.', category });
  } catch (err) {
    next(err);
  }
});

menuRouter.delete('/categories/:id', async (req, res, next) => {
  try {
    await deleteCategory(req.auth!.restaurantId, req.params.id);
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
});

menuRouter.get('/menu-items', async (req, res, next) => {
  try {
    const items = await listMenuItems(req.auth!.restaurantId);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

menuRouter.post('/menu-items', async (req, res, next) => {
  try {
    const input = createMenuItemSchema.parse(req.body);
    const item = await createMenuItem(req.auth!.restaurantId, input);
    res.status(201).json({ message: 'Food item created.', item });
  } catch (err) {
    next(err);
  }
});

menuRouter.patch('/menu-items/:id', async (req, res, next) => {
  try {
    const input = updateMenuItemSchema.parse(req.body);
    const item = await updateMenuItem(req.auth!.restaurantId, req.params.id, input);
    res.json({ message: 'Food item updated.', item });
  } catch (err) {
    next(err);
  }
});

menuRouter.delete('/menu-items/:id', async (req, res, next) => {
  try {
    await deleteMenuItem(req.auth!.restaurantId, req.params.id);
    res.json({ message: 'Food item deleted.' });
  } catch (err) {
    next(err);
  }
});

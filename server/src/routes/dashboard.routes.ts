import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  buildDashboardOverview,
  getRestaurantById,
  updateOwnerAccount,
  updateRestaurantOrderingMode,
  updateRestaurantProfile,
} from '../services/restaurant.service.js';
import {
  updateAccountSchema,
  updateOrderingModeSchema,
  updateProfileSchema,
} from '../validators/restaurant.validator.js';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

dashboardRouter.get('/overview', async (req, res, next) => {
  try {
    const overview = await buildDashboardOverview(req.auth!.restaurantId);
    res.json(overview);
  } catch (err) {
    next(err);
  }
});

dashboardRouter.get('/restaurant', async (req, res, next) => {
  try {
    const restaurant = await getRestaurantById(req.auth!.restaurantId);
    res.json({ restaurant });
  } catch (err) {
    next(err);
  }
});

dashboardRouter.patch('/restaurant/profile', async (req, res, next) => {
  try {
    const input = updateProfileSchema.parse(req.body);
    const restaurant = await updateRestaurantProfile(req.auth!.restaurantId, input);
    res.json({ message: 'Restaurant profile updated.', restaurant });
  } catch (err) {
    next(err);
  }
});

dashboardRouter.patch('/restaurant/ordering-mode', async (req, res, next) => {
  try {
    const input = updateOrderingModeSchema.parse(req.body);
    const restaurant = await updateRestaurantOrderingMode(req.auth!.restaurantId, input);
    res.json({
      message: `Ordering mode updated to ${restaurant.orderingMode}.`,
      restaurant,
    });
  } catch (err) {
    next(err);
  }
});

dashboardRouter.patch('/account', async (req, res, next) => {
  try {
    const input = updateAccountSchema.parse(req.body);
    const owner = await updateOwnerAccount(req.auth!.ownerId, input);
    res.json({ message: 'Account details updated.', owner });
  } catch (err) {
    next(err);
  }
});

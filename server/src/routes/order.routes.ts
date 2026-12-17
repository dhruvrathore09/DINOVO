import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  listRestaurantOrders,
  listWaiterCalls,
  updateRestaurantOrderStatus,
  updateWaiterCallStatus,
} from '../services/order.service.js';
import {
  updateOrderStatusSchema,
  updateWaiterCallStatusSchema,
} from '../validators/order.validator.js';

export const orderRouter = Router();

orderRouter.use(requireAuth);

orderRouter.get('/waiter-calls', async (req, res, next) => {
  try {
    const calls = await listWaiterCalls(req.auth!.restaurantId);
    res.json({ waiterCalls: calls });
  } catch (err) {
    next(err);
  }
});

orderRouter.patch('/waiter-calls/:id', async (req, res, next) => {
  try {
    const { status } = updateWaiterCallStatusSchema.parse(req.body);
    const call = await updateWaiterCallStatus(req.auth!.restaurantId, req.params.id, status);
    res.json({ message: `Waiter call marked ${status}.`, waiterCall: call });
  } catch (err) {
    next(err);
  }
});

orderRouter.get('/orders', async (req, res, next) => {
  try {
    const rawSince = typeof req.query.since === 'string' ? req.query.since : undefined;
    const parsedSince = rawSince ? new Date(rawSince) : undefined;
    const since =
      parsedSince && !Number.isNaN(parsedSince.getTime()) ? parsedSince : undefined;
    const orders = await listRestaurantOrders(req.auth!.restaurantId, prisma, since);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

orderRouter.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const { status } = updateOrderStatusSchema.parse(req.body);
    const order = await updateRestaurantOrderStatus(
      req.auth!.restaurantId,
      req.params.id,
      status
    );
    res.json({ message: `Order updated to ${status}.`, order });
  } catch (err) {
    next(err);
  }
});

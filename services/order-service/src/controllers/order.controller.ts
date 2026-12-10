
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import * as orderService
  from "../services/order.service";

import {
  createOrderSchema,
  orderIdSchema,
  paginationSchema,
} from "../validators/order.validator";

export async function createOrder(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data =
      createOrderSchema.parse(req.body);

    const order =
      await orderService.createOrder({
        ...data,
        customer_id: res.locals.user.userId,
      });

    if (order.status === "FAILED") {
      return res.status(409).json({
        success: false,
        message: order.failure_reason,
        data: order,
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });

  } catch (error) {
    next(error);
  }
}

export async function getOrderById(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id =
      orderIdSchema.parse(req.params.id);

    const user = res.locals.user;

    const order =
      await orderService.verifyOrderAccess(
        id,
        user.userId,
        user.role
      );

    res.status(200).json({
      success: true,
      data: order,
    });

  } catch (error) {
    next(error);
  }
}

export async function getOrders(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { page, limit } =
      paginationSchema.parse(req.query);

    const user = res.locals.user;

    const result =
      user.role === "ADMIN"
        ? await orderService.getOrders(
            page,
            limit
          )
        : await orderService.getCustomerOrders(
            user.userId,
            page,
            limit
          );

    res.status(200).json({
      success: true,
      ...result,
    });

  } catch (error) {
    next(error);
  }
}

export async function confirmOrder(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id =
      orderIdSchema.parse(req.params.id);

    const user = res.locals.user;

    await orderService.verifyOrderAccess(
      id,
      user.userId,
      user.role
    );

    const order =
      await orderService.confirmOrder(id);

    res.status(200).json({
      success: true,
      data: order,
    });

  } catch (error) {
    next(error);
  }
}

export async function cancelOrder(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id =
      orderIdSchema.parse(req.params.id);

    const user = res.locals.user;

    await orderService.verifyOrderAccess(
      id,
      user.userId,
      user.role
    );

    const order =
      await orderService.cancelOrder(id);

    res.status(200).json({
      success: true,
      data: order,
    });

  } catch (error) {
    next(error);
  }
}

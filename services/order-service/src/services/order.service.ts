
import * as orderRepository
  from "../repositories/order.repository";

import * as inventoryClient
  from "../clients/inventory.client";

import { AppError } from "../errors";

import { withOrderLock } from "../utils/order-lock";

import type {
  CreateOrderInput,
} from "../validators/order.validator";

function validateExistingOrder(
  order: any,
  data: CreateOrderInput
) {
  const item = order.items[0];

  if (
    order.customer_id !== data.customer_id ||
    order.items.length !== 1 ||
    item?.product_id !== data.product_id ||
    item?.quantity !== data.quantity
  ) {
    throw new AppError(
      409,
      "Idempotency key reused with different data"
    );
  }
}

// Caller must already hold the order lock.
export async function reservePendingOrderLocked(
  orderId: string,
  data: CreateOrderInput
) {
  const currentOrder = await getOrderById(orderId);

  validateExistingOrder(currentOrder, data);

  if (currentOrder.status !== "PENDING") {
    return currentOrder;
  }

  let reservation;

  try {
    reservation = await inventoryClient.reserveStock(
      currentOrder.id,
      data.product_id,
      data.quantity
    );
  } catch (error) {
    if (
      error instanceof AppError &&
      error.statusCode === 409 &&
      error.message === "Insufficient available stock"
    ) {
      return orderRepository.updateOrderStatus(
        currentOrder.id,
        "PENDING",
        "FAILED",
        error.message
      );
    }

    throw error;
  }

  if (
    reservation.order_id !== currentOrder.id ||
    reservation.product_id !== data.product_id ||
    reservation.quantity !== data.quantity
  ) {
    throw new AppError(
      502,
      "Reservation response mismatch"
    );
  }

  if (reservation.status !== "PENDING") {
    throw new AppError(
      409,
      "Reservation requires reconciliation"
    );
  }

  return orderRepository.updateOrderStatus(
    currentOrder.id,
    "PENDING",
    "RESERVED"
  );
}

export async function createOrder(
  data: CreateOrderInput
) {
  let order = await orderRepository.getOrderByKey(
    data.idempotency_key,
    data.customer_id
  );

  if (!order) {
    const product = await inventoryClient.getProduct(
      data.product_id
    );

    const orderId = await orderRepository.createOrder(
      data,
      product
    );

    order = orderId
      ? await orderRepository.getOrderById(orderId)
      : await orderRepository.getOrderByKey(
          data.idempotency_key,
          data.customer_id
        );
  }

  if (!order) {
    throw new AppError(
      500,
      "Unable to retrieve order"
    );
  }

  validateExistingOrder(order, data);

  const orderId: string = order.id;

  return withOrderLock(orderId, () =>
    reservePendingOrderLocked(orderId, data)
  );
}

export async function getOrderById(id: string) {
  const order = await orderRepository.getOrderById(id);

  if (!order) {
    throw new AppError(404, "Order not found");
  }

  return order;
}

export async function getOrders(
  page: number,
  limit: number
) {
  const offset = (page - 1) * limit;

  const orders = await orderRepository.getOrders(
    limit,
    offset
  );

  return {
    page,
    limit,
    count: orders.length,
    orders,
  };
}

// Caller must already hold the order lock.
export async function finalizeOrderLocked(
  id: string,
  action: "confirm" | "cancel"
) {
  const actionStatus =
    action === "confirm"
      ? "CONFIRMING"
      : "CANCELLING";

  const finalStatus =
    action === "confirm"
      ? "CONFIRMED"
      : "CANCELLED";

  let order = await getOrderById(id);

  if (order.status === finalStatus) {
    return order;
  }

  if (order.status === "RESERVED") {
    await orderRepository.claimOrderAction(
      id,
      actionStatus
    );

    order = await getOrderById(id);
  }

  if (order.status === finalStatus) {
    return order;
  }

  if (order.status !== actionStatus) {
    throw new AppError(
      409,
      `Cannot ${action} order in ${order.status} status`
    );
  }

  if (order.items.length !== 1) {
    throw new AppError(
      500,
      "Unsupported order item count"
    );
  }

  const item = order.items[0];

  const reservation =
    action === "confirm"
      ? await inventoryClient.confirmStock(
          order.id,
          item.product_id
        )
      : await inventoryClient.releaseStock(
          order.id,
          item.product_id
        );

  if (
    reservation.order_id !== order.id ||
    reservation.product_id !== item.product_id ||
    reservation.quantity !== item.quantity ||
    reservation.status !== finalStatus
  ) {
    throw new AppError(
      502,
      "Inventory response mismatch"
    );
  }

  return orderRepository.updateOrderStatus(
    order.id,
    actionStatus,
    finalStatus
  );
}

export async function confirmOrder(id: string) {
  return withOrderLock(id, () =>
    finalizeOrderLocked(id, "confirm")
  );
}

export async function cancelOrder(id: string) {
  return withOrderLock(id, () =>
    finalizeOrderLocked(id, "cancel")
  );
}

export async function verifyOrderAccess(
  orderId: string,
  userId: string,
  role: string
) {
  const order = await getOrderById(orderId);

  if (
    role !== "ADMIN" &&
    order.customer_id !== userId
  ) {
    throw new AppError(404, "Order not found");
  }

  return order;
}

export async function getCustomerOrders(
  customerId: string,
  page: number,
  limit: number
) {
  const offset = (page - 1) * limit;

  const orders =
    await orderRepository.getOrdersByCustomer(
      customerId,
      limit,
      offset
    );

  return {
    page,
    limit,
    count: orders.length,
    orders,
  };
}

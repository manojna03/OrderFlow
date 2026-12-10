
import * as orderRepository
  from "../repositories/order.repository";

import * as orderService
  from "./order.service";

import { AppError } from "../errors";

import { withOrderLock }
  from "../utils/order-lock";

export async function getRecoveryCandidates(
  minimumAgeSeconds: number = 30,
  limit: number = 20
) {
  return orderRepository.getRecoverableOrders(
    minimumAgeSeconds,
    limit
  );
}

async function handleRecoveryFailure(
  candidate: orderRepository.RecoveryCandidate,
  error: unknown
) {
  const message =
    error instanceof AppError
      ? error.message
      : "Unexpected recovery error";

  const result =
    await orderRepository.recordRecoveryFailure(
      candidate,
      message
    );

  if (!result) {
    console.log(
      `[Recovery] ${candidate.id}: stale update skipped`
    );

    return;
  }

  if (result.recovery_exhausted) {
    console.error(
      `[Recovery] Retry limit reached for ${candidate.id}. Manual review required.`
    );
  } else {
    console.warn(
      `[Recovery] ${candidate.id}, ` +
      `attempt ${result.recovery_attempts}, ` +
      `next retry: ${result.next_recovery_at}`
    );
  }
}

export async function recoverOrder(
  orderId: string,
  minimumAgeSeconds: number = 30
) {
  try {
    return await withOrderLock(orderId, async () => {
      // Recheck eligibility while holding the lock.
      const candidate =
        await orderRepository.getEligibleRecoveryCandidate(
          orderId,
          minimumAgeSeconds
        );

      if (!candidate) {
        console.log(
          `[Recovery] ${orderId}: no longer eligible`
        );

        return null;
      }

      try {
        const order =
          await orderService.getOrderById(orderId);

        switch (order.status) {
          case "PENDING": {
            if (order.items.length !== 1) {
              throw new AppError(
                500,
                "Unsupported order item count"
              );
            }

            const item = order.items[0];

            return await orderService.reservePendingOrderLocked(
              order.id,
              {
                customer_id: order.customer_id,
                product_id: item.product_id,
                quantity: item.quantity,
                idempotency_key: order.idempotency_key,
              }
            );
          }

          case "CONFIRMING":
            return await orderService.finalizeOrderLocked(
              order.id,
              "confirm"
            );

          case "CANCELLING":
            return await orderService.finalizeOrderLocked(
              order.id,
              "cancel"
            );

          default:
            return null;
        }
      } catch (error) {
        // Record failure before releasing the lock.
        await handleRecoveryFailure(candidate, error);

        return null;
      }
    });
  } catch (error) {
    if (
      error instanceof AppError &&
      error.statusCode === 409 &&
      error.message === "Order is currently being processed"
    ) {
      console.log(
        `[Recovery] ${orderId}: busy, skipping`
      );

      return null;
    }

    throw error;
  }
}

import { pool } from "../db";
import { AppError } from "../services/product.service";

import type {
  ReserveStockInput,
  ReservationActionInput,
} from "../validators/reservation.validator";


export async function reserveStock(
  data: ReserveStockInput
) {
  const client = await pool.connect();

  let transactionActive = false;
  let destroyConnection = false;

  try {
    await client.query("BEGIN");

    transactionActive = true;

    // Lock the product row.
    const productResult = await client.query(
      `SELECT *
       FROM inventory.products
       WHERE id = $1
       FOR UPDATE`,
      [data.product_id]
    );

    const product = productResult.rows[0];

    if (!product) {
      throw new AppError(
        404,
        "Product not found"
      );
    }

    // Check for an existing reservation.
    const existingResult = await client.query(
      `SELECT *
       FROM inventory.reservations
       WHERE order_id = $1
       AND product_id = $2`,
      [data.order_id, data.product_id]
    );

    const existing = existingResult.rows[0];

    if (existing) {
      if (existing.quantity !== data.quantity) {
        throw new AppError(
          409,
          "Reservation quantity conflict"
        );
      }

      if (existing.status === "CANCELLED") {
        throw new AppError(
          409,
          "Reservation already cancelled"
        );
      }

      await client.query("COMMIT");

      transactionActive = false;

      return existing;
    }

    // Check for a previously rejected reservation.
    const rejectionResult = await client.query(
      `SELECT quantity, reason
       FROM inventory.reservation_rejections
       WHERE order_id = $1
       AND product_id = $2`,
      [data.order_id, data.product_id]
    );

    const rejection = rejectionResult.rows[0];

    if (rejection) {
      if (rejection.quantity !== data.quantity) {
        throw new AppError(
          409,
          "Reservation quantity conflict"
        );
      }

      await client.query("COMMIT");

      transactionActive = false;

      throw new AppError(
        409,
        rejection.reason
      );
    }

    // Verify stock availability.
    if (product.available_stock < data.quantity) {
      const reason = "Insufficient available stock";

      // Persist the rejection before returning an error.
      await client.query(
        `INSERT INTO inventory.reservation_rejections
         (order_id, product_id, quantity, reason)
         VALUES ($1, $2, $3, $4)`,
        [
          data.order_id,
          data.product_id,
          data.quantity,
          reason,
        ]
      );

      await client.query("COMMIT");

      transactionActive = false;

      throw new AppError(409, reason);
    }

    // Move available stock into reserved stock.
    await client.query(
      `UPDATE inventory.products
       SET available_stock = available_stock - $1,
           reserved_stock = reserved_stock + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [data.quantity, data.product_id]
    );

    // Create reservation.
    const reservationResult = await client.query(
      `INSERT INTO inventory.reservations
       (order_id, product_id, quantity, status)
       VALUES ($1, $2, $3, 'PENDING')
       RETURNING *`,
      [
        data.order_id,
        data.product_id,
        data.quantity,
      ]
    );

    await client.query("COMMIT");

    transactionActive = false;

    return reservationResult.rows[0];

  } catch (error) {
    if (transactionActive) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        destroyConnection = true;

        console.error(
          "Reservation rollback failed:",
          rollbackError
        );
      }
    }

    throw error;

  } finally {
    client.release(destroyConnection);
  }
}


async function finalizeReservation(
  data: ReservationActionInput,
  targetStatus: "CONFIRMED" | "CANCELLED"
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Maintain consistent lock ordering.
    const productResult = await client.query(
      `SELECT id
       FROM inventory.products
       WHERE id = $1
       FOR UPDATE`,
      [data.product_id]
    );

    if (!productResult.rows[0]) {
      throw new AppError(404, "Product not found");
    }

    const result = await client.query(
      `SELECT *
       FROM inventory.reservations
       WHERE order_id = $1
       AND product_id = $2
       FOR UPDATE`,
      [data.order_id, data.product_id]
    );

    const reservation = result.rows[0];

    if (!reservation) {
      throw new AppError(
        404,
        "Reservation not found"
      );
    }

    // Idempotent repeated request.
    if (reservation.status === targetStatus) {
      await client.query("COMMIT");
      return reservation;
    }

    if (reservation.status !== "PENDING") {
      throw new AppError(
        409,
        "Invalid reservation status transition"
      );
    }

    const quantity = reservation.quantity;

    if (targetStatus === "CONFIRMED") {
      await client.query(
        `UPDATE inventory.products
         SET reserved_stock = reserved_stock - $1,
             updated_at = NOW()
         WHERE id = $2`,
        [quantity, data.product_id]
      );
    } else {
      await client.query(
        `UPDATE inventory.products
         SET available_stock = available_stock + $1,
             reserved_stock = reserved_stock - $1,
             updated_at = NOW()
         WHERE id = $2`,
        [quantity, data.product_id]
      );
    }

    const updated = await client.query(
      `UPDATE inventory.reservations
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [targetStatus, reservation.id]
    );

    await client.query("COMMIT");

    return updated.rows[0];

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;

  } finally {
    client.release();
  }
}

export function confirmReservation(
  data: ReservationActionInput
) {
  return finalizeReservation(data, "CONFIRMED");
}

export function releaseReservation(
  data: ReservationActionInput
) {
  return finalizeReservation(data, "CANCELLED");
}

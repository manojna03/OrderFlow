
import { pool } from "../db";

import type {
  CreateOrderInput,
} from "../validators/order.validator";
import { insertOutboxEvent } from "./outbox.repository";

import type {
  OrderEvent,
  OrderEventType,
} from "../../../../shared/messaging/events";
type ProductSnapshot = {
  id: string;
  name: string;
  price: string;
};

export async function getOrderById(id: string) {
  const result = await pool.query(
    `SELECT o.*,
       COALESCE(
         (
           SELECT json_agg(
             to_jsonb(i) ||
             jsonb_build_object(
               'unit_price', i.unit_price::text,
               'subtotal', i.subtotal::text
             )
           )
           FROM orders.order_items i
           WHERE i.order_id = o.id
         ),
         '[]'::json
       ) AS items
     FROM orders.orders o
     WHERE o.id = $1`,
    [id]
  );

  return result.rows[0] ?? null;
}


export async function getOrderByKey(
  key: string,
  customerId: string
) {
  const result = await pool.query(
    `SELECT id
     FROM orders.orders
     WHERE idempotency_key = $1
     AND customer_id = $2`,
    [key, customerId]
  );

  if (!result.rows[0]) {
    return null;
  }

  return getOrderById(result.rows[0].id);
}



export async function createOrder(
  data: CreateOrderInput,
  product: ProductSnapshot
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO orders.orders (
        customer_id,
        idempotency_key,
        status,
        total_amount
      )
      VALUES (
        $1,
        $2,
        'PENDING',
        $3::numeric * $4::integer
      )
      ON CONFLICT (customer_id, idempotency_key)
      DO NOTHING
      RETURNING id`,
      [
        data.customer_id,
        data.idempotency_key,
        product.price,
        data.quantity,
      ]
    );

    const order = result.rows[0];

    if (!order) {
      await client.query("COMMIT");
      return null;
    }

    await client.query(
      `INSERT INTO orders.order_items (
        order_id,
        product_id,
        product_name,
        quantity,
        unit_price
      )
      VALUES ($1, $2, $3, $4, $5)`,
      [
        order.id,
        product.id,
        product.name,
        data.quantity,
        product.price,
      ]
    );

    await client.query("COMMIT");

    return order.id as string;

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;

  } finally {
    client.release();
  }
}



export async function updateOrderStatus(
  id: string,
  expectedStatus: string,
  status: string,
  failureReason: string | null = null
) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
      UPDATE orders.orders
SET
  status = $1,
  failure_reason = $2,
  updated_at = NOW(),
  recovery_attempts = 0,
  next_recovery_at = NOW(),
  last_recovery_error = NULL,
  recovery_exhausted = FALSE
WHERE id = $3
AND status = $4
RETURNING *
      `,
      [
        status,
        failureReason,
        id,
        expectedStatus,
      ]
    );

    const order = result.rows[0];

    if (order) {
      const eventTypes: Record<
        string,
        OrderEventType
      > = {
        RESERVED: "order.reserved",
        CONFIRMED: "order.confirmed",
        CANCELLED: "order.cancelled",
        FAILED: "order.failed",
      };

      const eventType = eventTypes[status];

      if (eventType) {
        await insertOutboxEvent(
          client,
          eventType,
          {
            order_id: order.id,
            customer_id: order.customer_id,
            total_amount: order.total_amount,
            status: status as OrderEvent["data"]["status"],
          }
        );
      }
    }

    await client.query("COMMIT");

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;

  } finally {
    client.release();
  }

  return getOrderById(id);
}


export async function getOrders(
  limit: number,
  offset: number
) {
  const result = await pool.query(
    `SELECT o.*,
       COALESCE(
         (
           SELECT json_agg(
             to_jsonb(i) ||
             jsonb_build_object(
               'unit_price', i.unit_price::text,
               'subtotal', i.subtotal::text
             )
           )
           FROM orders.order_items i
           WHERE i.order_id = o.id
         ),
         '[]'::json
       ) AS items
     FROM orders.orders o
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  return result.rows;
}


export async function claimOrderAction(
  id: string,
  actionStatus: "CONFIRMING" | "CANCELLING"
) {
  const result = await pool.query(
    `UPDATE orders.orders
     SET status = $1,
         updated_at = NOW()
     WHERE id = $2
       AND status = 'RESERVED'
     RETURNING id`,
    [actionStatus, id]
  );

  return result.rowCount === 1;
}


export async function getOrdersByCustomer(
  customerId: string,
  limit: number,
  offset: number
) {
  const result = await pool.query(
    `SELECT o.*,
       COALESCE(
         (
           SELECT json_agg(
             to_jsonb(i) ||
             jsonb_build_object(
               'unit_price', i.unit_price::text,
               'subtotal', i.subtotal::text
             )
           )
           FROM orders.order_items i
           WHERE i.order_id = o.id
         ),
         '[]'::json
       ) AS items
     FROM orders.orders o
     WHERE o.customer_id = $1
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT $2 OFFSET $3`,
    [customerId, limit, offset]
  );

  return result.rows;
}



export type RecoveryCandidate = {
  id: string;
  status: "PENDING" | "CONFIRMING" | "CANCELLING";
  recovery_attempts: number;
  updated_at: string;
};

export async function getRecoverableOrders(
  minimumAgeSeconds: number = 30,
  limit: number = 20
): Promise<RecoveryCandidate[]> {
  const result = await pool.query<RecoveryCandidate>(
    `SELECT
        id,
        status,
        recovery_attempts,
        updated_at::text AS updated_at
     FROM orders.orders
     WHERE status IN (
       'PENDING',
       'CONFIRMING',
       'CANCELLING'
     )
     AND recovery_exhausted = FALSE
     AND next_recovery_at <= NOW()
     AND updated_at <= NOW() -
         ($1::integer * INTERVAL '1 second')
     ORDER BY next_recovery_at ASC,
              updated_at ASC,
              id ASC
     LIMIT $2`,
    [minimumAgeSeconds, limit]
  );

  return result.rows;
}

export async function recordRecoveryFailure(
  candidate: RecoveryCandidate,
  errorMessage: string
) {
  const maxAttempts = 5;

  const nextAttempt =
    candidate.recovery_attempts + 1;

  const delaySeconds = Math.min(
    5 * Math.pow(2, nextAttempt - 1),
    60
  );

  const result = await pool.query(
    `UPDATE orders.orders
     SET recovery_attempts =
           recovery_attempts + 1,

         last_recovery_error = $1,

         next_recovery_at = NOW() +
           ($2::integer * INTERVAL '1 second'),

         recovery_exhausted =
           (recovery_attempts + 1 >= $3)

     WHERE id = $4
       AND status = $5
       AND recovery_attempts = $6
       AND updated_at = $7::timestamptz
       AND recovery_exhausted = FALSE

     RETURNING
       id,
       status,
       recovery_attempts,
       next_recovery_at,
       recovery_exhausted`,
    [
      errorMessage.slice(0, 1000),
      delaySeconds,
      maxAttempts,
      candidate.id,
      candidate.status,
      candidate.recovery_attempts,
      candidate.updated_at,
    ]
  );

  return result.rows[0] ?? null;
}

export async function getEligibleRecoveryCandidate(
  orderId: string,
  minimumAgeSeconds: number = 30
): Promise<RecoveryCandidate | null> {
  const result = await pool.query<RecoveryCandidate>(
    `
    SELECT
      id,
      status,
      recovery_attempts,
      updated_at::text AS updated_at
    FROM orders.orders
    WHERE id = $1
      AND status IN (
        'PENDING',
        'CONFIRMING',
        'CANCELLING'
      )
      AND recovery_exhausted = FALSE
      AND next_recovery_at <= NOW()
      AND updated_at <= NOW() -
          ($2::integer * INTERVAL '1 second')
    `,
    [orderId, minimumAgeSeconds]
  );

  return result.rows[0] ?? null;
}


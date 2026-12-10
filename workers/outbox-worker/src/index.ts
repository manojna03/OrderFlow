
import { workerPool } from
  "../../../shared/database/worker-db";

import {
  connectRabbitMQ,
  closeRabbitMQ,
} from "../../../shared/messaging/rabbitmq";

import { setupTopology } from
  "../../../shared/messaging/topology";

import { publishOrderEvent } from
  "../../../shared/messaging/publisher";

import { orderEventSchema } from
  "../../../shared/messaging/events";

const POLL_INTERVAL = 2000;
const MAX_ATTEMPTS = 5;

let stopping = false;

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function processNextEvent() {
  const client = await workerPool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
      SELECT *
      FROM orders.outbox_events
      WHERE status = 'PENDING'
      AND next_attempt_at <= NOW()
      ORDER BY created_at, event_id
      LIMIT 1
      FOR UPDATE SKIP LOCKED
      `
    );

    const row = result.rows[0];

    if (!row) {
      await client.query("COMMIT");
      return false;
    }

    try {
      const event =
        orderEventSchema.parse(row.payload);

      const channel = await connectRabbitMQ();

      await setupTopology(channel);

      await publishOrderEvent(event);

    } catch (error) {
      const attempts = row.attempts + 1;

      const nextStatus =
        attempts >= MAX_ATTEMPTS
          ? "FAILED"
          : "PENDING";

      const retryDelay = Math.min(
        2 ** attempts,
        60
      );

      const message =
        error instanceof Error
          ? error.message
          : "Unknown publishing error";

      await client.query(
        `
        UPDATE orders.outbox_events
        SET
          status = $1,
          attempts = $2,
          last_error = $3,
          next_attempt_at =
            NOW() + ($4 * INTERVAL '1 second')
        WHERE event_id = $5
        `,
        [
          nextStatus,
          attempts,
          message,
          retryDelay,
          row.event_id,
        ]
      );

      await client.query("COMMIT");

      console.error(
        "Outbox publishing failed:",
        row.event_id,
        nextStatus
      );

      return true;
    }

    await client.query(
      `
      UPDATE orders.outbox_events
      SET
        status = 'PUBLISHED',
        attempts = attempts + 1,
        published_at = NOW(),
        last_error = NULL
      WHERE event_id = $1
      `,
      [row.event_id]
    );

    await client.query("COMMIT");

    console.log(
      "Outbox event published:",
      row.event_id
    );

    return true;

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;

  } finally {
    client.release();
  }
}

async function main() {
  await workerPool.query("SELECT 1");

  console.log("Outbox Worker started");

  while (!stopping) {
    try {
      const processed =
        await processNextEvent();

      if (!processed) {
        await sleep(POLL_INTERVAL);
      }

    } catch (error) {
      console.error(
        "Outbox processing error:",
        error
      );

      await sleep(POLL_INTERVAL);
    }
  }

  try {
    await closeRabbitMQ();
  } finally {
    await workerPool.end();
  }

  console.log("Outbox Worker stopped");
}

process.on("SIGINT", () => {
  stopping = true;
});

process.on("SIGTERM", () => {
  stopping = true;
});

main().catch((error) => {
  console.error("Outbox Worker failed:", error);
  process.exit(1);
});


import { consumeOrderEvents } from
  "../../../shared/messaging/consumer";

import { NOTIFICATION_QUEUE } from
  "../../../shared/messaging/topology";

import { workerPool } from
  "../../../shared/database/worker-db";

import type { OrderEvent } from
  "../../../shared/messaging/events";

async function processNotification(
  event: OrderEvent
) {
  const messages = {
    RESERVED: "Your order has been reserved.",
    CONFIRMED: "Your order has been confirmed.",
    CANCELLED: "Your order has been cancelled.",
    FAILED: "Your order could not be processed.",
  };

  const message = messages[event.data.status];

  const result = await workerPool.query(
    `
    INSERT INTO workers.notifications (
      event_id,
      event_type,
      order_id,
      customer_id,
      message
    )
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (event_id) DO NOTHING
    RETURNING event_id
    `,
    [
      event.event_id,
      event.event_type,
      event.data.order_id,
      event.data.customer_id,
      message,
    ]
  );

  if (result.rowCount === 0) {
    console.log(
      "Duplicate notification ignored:",
      event.event_id
    );

    return;
  }

  console.log("Notification created:", {
    order_id: event.data.order_id,
    message,
  });
}

const shutdownController = new AbortController();

function shutdown() {
  console.log("Stopping Notification Worker...");
  shutdownController.abort();
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

async function main() {
  try {
    await workerPool.query("SELECT 1");

    console.log("Notification Worker started");

    await consumeOrderEvents(
      NOTIFICATION_QUEUE,
      processNotification,
      shutdownController.signal
    );
  } finally {
    await workerPool.end();
    console.log("Notification Worker stopped");
  }
}

main().catch((error) => {
  console.error("Notification Worker failed:", error);
  process.exitCode = 1;
});

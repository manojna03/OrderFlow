
import { consumeOrderEvents } from
  "../../../shared/messaging/consumer";

import { AUDIT_QUEUE } from
  "../../../shared/messaging/topology";

import { workerPool } from
  "../../../shared/database/worker-db";

import type { OrderEvent } from
  "../../../shared/messaging/events";

async function processAudit(
  event: OrderEvent
) {
  const result = await workerPool.query(
    `
    INSERT INTO workers.audit_logs (
      event_id,
      event_type,
      order_id,
      payload,
      occurred_at
    )
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (event_id) DO NOTHING
    RETURNING event_id
    `,
    [
      event.event_id,
      event.event_type,
      event.data.order_id,
      JSON.stringify(event),
      event.occurred_at,
    ]
  );

  if (result.rowCount === 0) {
    console.log(
      "Duplicate audit event ignored:",
      event.event_id
    );

    return;
  }

  console.log("Audit event recorded:", {
    event_id: event.event_id,
    event_type: event.event_type,
    order_id: event.data.order_id,
  });
}

const shutdownController = new AbortController();

function shutdown() {
  console.log("Stopping Audit Worker...");
  shutdownController.abort();
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

async function main() {
  try {
    await workerPool.query("SELECT 1");

    console.log("Audit Worker started");

    await consumeOrderEvents(
      AUDIT_QUEUE,
      processAudit,
      shutdownController.signal
    );
  } finally {
    await workerPool.end();
    console.log("Audit Worker stopped");
  }
}

main().catch((error) => {
  console.error("Audit Worker failed:", error);
  process.exitCode = 1;
});

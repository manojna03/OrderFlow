
import type { PoolClient } from "pg";

import {
  createOrderEvent,
  type OrderEvent,
  type OrderEventType,
} from "../../../../shared/messaging/events";

export async function insertOutboxEvent(
  client: PoolClient,
  eventType: OrderEventType,
  data: OrderEvent["data"]
) {
  const event = createOrderEvent(
    eventType,
    data
  );

  await client.query(
    `
    INSERT INTO orders.outbox_events (
      event_id,
      aggregate_id,
      event_type,
      payload,
      status
    )
    VALUES ($1, $2, $3, $4, 'PENDING')
    `,
    [
      event.event_id,
      event.data.order_id,
      event.event_type,
      JSON.stringify(event),
    ]
  );

  return event;
}

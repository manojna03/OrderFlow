
import { randomUUID } from "node:crypto";

import {
  connectRabbitMQ,
  closeRabbitMQ,
} from "../shared/messaging/rabbitmq";

import {
  setupTopology,
  ORDER_EXCHANGE,
} from "../shared/messaging/topology";

import { publishOrderEvent } from
  "../shared/messaging/publisher";

import type { OrderEvent } from
  "../shared/messaging/events";

async function main() {
  try {
    const channel = await connectRabbitMQ();

    await setupTopology(channel);

    const event: OrderEvent = {
      event_id: randomUUID(),
      event_type: "order.confirmed",
      version: 1,
      occurred_at: new Date().toISOString(),
      source: "order-service",
      data: {
        order_id: randomUUID(),
        customer_id: randomUUID(),
        total_amount: "2499.00",
        status: "CONFIRMED",
      },
    };

    console.log("TEST EVENT ID:", event.event_id);

    console.log("Publishing the same event three times");

    for (let i = 1; i <= 3; i++) {
      await publishOrderEvent(event);
      console.log(`Published copy ${i}`);
    }

    console.log("Publishing invalid event");

    channel.publish(
      ORDER_EXCHANGE,
      "order.confirmed",
      Buffer.from(
        JSON.stringify({
          invalid: true,
          test: "dlq-verification",
        })
      ),
      {
        persistent: true,
        contentType: "application/json",
      }
    );

    await channel.waitForConfirms();

    console.log("All test messages published");

  } finally {
    await closeRabbitMQ();
  }
}

main().catch((error) => {
  console.error("Messaging test failed:", error);
  process.exitCode = 1;
});

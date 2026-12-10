
import { randomUUID } from "crypto";

import {
  connectRabbitMQ,
  closeRabbitMQ,
} from "./rabbitmq";

import { setupTopology } from "./topology";
import { createOrderEvent } from "./events";
import { publishOrderEvent } from "./publisher";

async function main() {
  try {
    const channel = await connectRabbitMQ();

    await setupTopology(channel);

    const event = createOrderEvent(
      "order.confirmed",
      {
        order_id: randomUUID(),
        customer_id: randomUUID(),
        total_amount: "4998.00",
        status: "CONFIRMED",
      }
    );

    console.log("Publishing test event:", event);

    await publishOrderEvent(event);

    console.log("Test publishing successful");
  } finally {
    await closeRabbitMQ();
  }
}

main().catch((error) => {
  console.error("Publishing failed:", error);
  process.exitCode = 1;
});

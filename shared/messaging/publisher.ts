
import { connectRabbitMQ } from "./rabbitmq";

import { ORDER_EXCHANGE } from "./topology";

import {
  orderEventSchema,
  type OrderEvent,
} from "./events";

export async function publishOrderEvent(
  event: OrderEvent
): Promise<void> {
  const validatedEvent =
    orderEventSchema.parse(event);

  const channel = await connectRabbitMQ();

  const payload = Buffer.from(
    JSON.stringify(validatedEvent)
  );

  await new Promise<void>((resolve, reject) => {
    channel.publish(
      ORDER_EXCHANGE,
      validatedEvent.event_type,
      payload,
      {
        persistent: true,
        contentType: "application/json",
        messageId: validatedEvent.event_id,
        type: validatedEvent.event_type,
        timestamp: Math.floor(Date.now() / 1000),
      },
      (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      }
    );
  });

  console.log(
    `Event published: ${validatedEvent.event_type}`,
    validatedEvent.event_id
  );
}

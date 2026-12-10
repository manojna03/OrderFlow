
import { setTimeout as delay } from "node:timers/promises";

import {
  connectRabbitMQ,
  closeRabbitMQ,
} from "./rabbitmq";

import { setupTopology } from "./topology";

import {
  orderEventSchema,
  type OrderEvent,
} from "./events";

const RECONNECT_DELAY_MS = 3000;

export async function consumeOrderEvents(
  queueName: string,
  handler: (event: OrderEvent) => Promise<void>,
  signal?: AbortSignal
) {
  while (!signal?.aborted) {
    const inFlight = new Set<Promise<void>>();

    try {
      const channel = await connectRabbitMQ();

      let resolveDisconnected!: () => void;

      const disconnected = new Promise<void>((resolve) => {
        resolveDisconnected = resolve;
      });

      const onDisconnect = () => resolveDisconnected();

      channel.once("close", onDisconnect);
      channel.once("error", onDisconnect);

      signal?.addEventListener("abort", onDisconnect, {
        once: true,
      });

      try {
        if (signal?.aborted) {
          break;
        }

        await setupTopology(channel);
        await channel.prefetch(5);

        const consumer = await channel.consume(
          queueName,
          (message) => {
            if (!message) {
              console.warn("Consumer cancelled:", queueName);
              resolveDisconnected();
              return;
            }

            const task = (async () => {
              try {
                const payload = JSON.parse(
                  message.content.toString()
                );

                const event = orderEventSchema.parse(payload);

                if (
                  event.event_type !==
                  `order.${event.data.status.toLowerCase()}`
                ) {
                  throw new Error("Event status mismatch");
                }

                await handler(event);

                channel.ack(message);

                console.log(
                  "Event acknowledged:",
                  event.event_id
                );

              } catch (error) {
                console.error("Event processing failed:", error);

                try {
                  channel.nack(message, false, false);
                } catch (nackError) {
                  console.error(
                    "Unable to reject message:",
                    nackError
                  );
                }
              }
            })();

            inFlight.add(task);

            void task.finally(() => {
              inFlight.delete(task);
            });
          },
          { noAck: false }
        );

        console.log(`Listening for events on ${queueName}`);

        if (!signal?.aborted) {
          await disconnected;
        }

        if (signal?.aborted) {
          await channel.cancel(consumer.consumerTag)
            .catch(() => {});
        }

      } finally {
        signal?.removeEventListener("abort", onDisconnect);

        channel.removeListener("close", onDisconnect);
        channel.removeListener("error", onDisconnect);
      }

    } catch (error) {
      console.error(
        `Consumer connection failed for ${queueName}:`,
        error
      );

    } finally {
      await Promise.allSettled([...inFlight]);
      await closeRabbitMQ();
    }

    if (!signal?.aborted) {
      console.log(
        `Reconnecting ${queueName} in 3 seconds...`
      );

      await delay(
        RECONNECT_DELAY_MS,
        undefined,
        { signal }
      ).catch((error) => {
        if (!signal?.aborted) {
          throw error;
        }
      });
    }
  }

  console.log(`Consumer stopped: ${queueName}`);
}

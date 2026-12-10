
import type { Channel } from "amqplib";

export const ORDER_EXCHANGE = "orderflow.events";

export const DEAD_LETTER_EXCHANGE =
  "orderflow.dlx";

export const NOTIFICATION_QUEUE =
  "orderflow.notifications";

export const AUDIT_QUEUE =
  "orderflow.audit";

export const NOTIFICATION_DLQ =
  "orderflow.notifications.dlq";

export const AUDIT_DLQ =
  "orderflow.audit.dlq";

export async function setupTopology(
  channel: Channel
) {
  await channel.assertExchange(
    ORDER_EXCHANGE,
    "topic",
    { durable: true }
  );

  await channel.assertExchange(
    DEAD_LETTER_EXCHANGE,
    "direct",
    { durable: true }
  );

  await channel.assertQueue(
    NOTIFICATION_DLQ,
    { durable: true }
  );

  await channel.assertQueue(
    AUDIT_DLQ,
    { durable: true }
  );

  await channel.bindQueue(
    NOTIFICATION_DLQ,
    DEAD_LETTER_EXCHANGE,
    "notification.failed"
  );

  await channel.bindQueue(
    AUDIT_DLQ,
    DEAD_LETTER_EXCHANGE,
    "audit.failed"
  );

  await channel.assertQueue(
    NOTIFICATION_QUEUE,
    {
      durable: true,
      arguments: {
        "x-dead-letter-exchange":
          DEAD_LETTER_EXCHANGE,

        "x-dead-letter-routing-key":
          "notification.failed",
      },
    }
  );

  await channel.assertQueue(
    AUDIT_QUEUE,
    {
      durable: true,
      arguments: {
        "x-dead-letter-exchange":
          DEAD_LETTER_EXCHANGE,

        "x-dead-letter-routing-key":
          "audit.failed",
      },
    }
  );

  await channel.bindQueue(
    NOTIFICATION_QUEUE,
    ORDER_EXCHANGE,
    "order.*"
  );

  await channel.bindQueue(
    AUDIT_QUEUE,
    ORDER_EXCHANGE,
    "order.*"
  );

  console.log(
    "RabbitMQ exchanges and queues configured"
  );
}

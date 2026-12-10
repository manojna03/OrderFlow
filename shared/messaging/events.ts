
import { randomUUID } from "crypto";
import { z } from "zod";

export const orderEventTypeSchema = z.enum([
  "order.reserved",
  "order.confirmed",
  "order.cancelled",
  "order.failed",
]);

export type OrderEventType = z.infer<
  typeof orderEventTypeSchema
>;

export const orderEventSchema = z.object({
  event_id: z.string().uuid(),

  event_type: orderEventTypeSchema,

  version: z.literal(1),

  occurred_at: z.string().datetime(),

  source: z.literal("order-service"),

  data: z.object({
    order_id: z.string().uuid(),
    customer_id: z.string().uuid(),

    total_amount: z.string().regex(
      /^\d+\.\d{2}$/
    ),

    status: z.enum([
      "RESERVED",
      "CONFIRMED",
      "CANCELLED",
      "FAILED",
    ]),
  }),
});

export type OrderEvent = z.infer<
  typeof orderEventSchema
>;

export function createOrderEvent(
  eventType: OrderEventType,
  data: OrderEvent["data"]
): OrderEvent {
  if (
    eventType !==
    `order.${data.status.toLowerCase()}`
  ) {
    throw new Error(
      "Event type and order status mismatch"
    );
  }

  return orderEventSchema.parse({
    event_id: randomUUID(),
    event_type: eventType,
    version: 1,
    occurred_at: new Date().toISOString(),
    source: "order-service",
    data,
  });
}

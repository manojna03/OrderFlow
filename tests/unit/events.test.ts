
import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";

import {
  createOrderEvent,
  orderEventSchema,
  orderEventTypeSchema,
  type OrderEvent,
  type OrderEventType,
} from "../../shared/messaging/events";

const validData: OrderEvent["data"] = {
  order_id: randomUUID(),
  customer_id: randomUUID(),
  total_amount: "2499.00",
  status: "CONFIRMED",
};

describe("Order event creation", () => {
  it("creates a valid confirmed event", () => {
    const event = createOrderEvent(
      "order.confirmed",
      validData
    );

    expect(event.event_type).toBe("order.confirmed");
    expect(event.version).toBe(1);
    expect(event.source).toBe("order-service");
    expect(event.data).toEqual(validData);

    expect(
      orderEventSchema.safeParse(event).success
    ).toBe(true);
  });

  const eventCases: [
    OrderEventType,
    OrderEvent["data"]["status"]
  ][] = [
    ["order.reserved", "RESERVED"],
    ["order.confirmed", "CONFIRMED"],
    ["order.cancelled", "CANCELLED"],
    ["order.failed", "FAILED"],
  ];

  it.each(eventCases)(
    "creates event %s for status %s",
    (eventType, status) => {
      const event = createOrderEvent(eventType, {
        ...validData,
        status,
      });

      expect(event.event_type).toBe(eventType);
      expect(event.data.status).toBe(status);
    }
  );

  it("generates unique event IDs", () => {
    const first = createOrderEvent(
      "order.confirmed",
      validData
    );

    const second = createOrderEvent(
      "order.confirmed",
      validData
    );

    expect(first.event_id).not.toBe(second.event_id);
  });

  it("rejects event type and status mismatch", () => {
    expect(() =>
      createOrderEvent("order.cancelled", validData)
    ).toThrow("Event type and order status mismatch");
  });

  it("rejects unsupported event types", () => {
    expect(
      orderEventTypeSchema.safeParse("order.deleted").success
    ).toBe(false);
  });
});

describe("Order event schema", () => {
  const validEvent = createOrderEvent(
    "order.confirmed",
    validData
  );

  it.each(["2499", "2499.0", "-10.00", "abc", "10.123"])(
    "rejects invalid total amount: %s",
    (total_amount) => {
      expect(
        orderEventSchema.safeParse({
          ...validEvent,
          data: {
            ...validData,
            total_amount,
          },
        }).success
      ).toBe(false);
    }
  );

  it("rejects invalid event ID", () => {
    expect(
      orderEventSchema.safeParse({
        ...validEvent,
        event_id: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects unsupported version", () => {
    expect(
      orderEventSchema.safeParse({
        ...validEvent,
        version: 2,
      }).success
    ).toBe(false);
  });

  it("rejects invalid event source", () => {
    expect(
      orderEventSchema.safeParse({
        ...validEvent,
        source: "unknown-service",
      }).success
    ).toBe(false);
  });

  it("rejects invalid timestamp", () => {
    expect(
      orderEventSchema.safeParse({
        ...validEvent,
        occurred_at: "invalid-date",
      }).success
    ).toBe(false);
  });

  it("rejects invalid customer ID", () => {
    expect(
      orderEventSchema.safeParse({
        ...validEvent,
        data: {
          ...validData,
          customer_id: "invalid",
        },
      }).success
    ).toBe(false);
  });

  it("rejects unsupported order status", () => {
    expect(
      orderEventSchema.safeParse({
        ...validEvent,
        data: {
          ...validData,
          status: "UNKNOWN",
        },
      }).success
    ).toBe(false);
  });

  it("rejects malformed event payload", () => {
    expect(
      orderEventSchema.safeParse({
        invalid: true,
      }).success
    ).toBe(false);
  });
});

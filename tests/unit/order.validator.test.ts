
import { describe, it, expect } from "vitest";

import {
  createOrderSchema,
  orderIdSchema,
  paginationSchema,
} from "../../services/order-service/src/validators/order.validator";

const validOrder = {
  product_id: "13693577-835c-4c29-abad-26814155e84e",
  quantity: 5,
  idempotency_key: "test-order-001",
};

describe("Order validation", () => {
  it("accepts a valid order", () => {
    expect(
      createOrderSchema.safeParse(validOrder).success
    ).toBe(true);
  });

  it("rejects invalid product UUID", () => {
    expect(
      createOrderSchema.safeParse({
        ...validOrder,
        product_id: "invalid-id",
      }).success
    ).toBe(false);
  });

  it.each([0, -1, 1.5, 1000001, "5"])(
    "rejects invalid quantity: %s",
    (quantity) => {
      expect(
        createOrderSchema.safeParse({
          ...validOrder,
          quantity,
        }).success
      ).toBe(false);
    }
  );

  it.each([1, 1000000])(
    "accepts boundary quantity: %s",
    (quantity) => {
      expect(
        createOrderSchema.safeParse({
          ...validOrder,
          quantity,
        }).success
      ).toBe(true);
    }
  );

  it.each(["", "   ", "a".repeat(256)])(
    "rejects invalid idempotency key",
    (idempotency_key) => {
      expect(
        createOrderSchema.safeParse({
          ...validOrder,
          idempotency_key,
        }).success
      ).toBe(false);
    }
  );

  it("trims idempotency key", () => {
    const result = createOrderSchema.parse({
      ...validOrder,
      idempotency_key: "  test-key  ",
    });

    expect(result.idempotency_key).toBe("test-key");
  });

  it("rejects unexpected fields", () => {
    expect(
      createOrderSchema.safeParse({
        ...validOrder,
        status: "CONFIRMED",
      }).success
    ).toBe(false);
  });

  it("rejects missing required fields", () => {
    expect(
      createOrderSchema.safeParse({}).success
    ).toBe(false);
  });

  it("accepts valid order UUID", () => {
    expect(
      orderIdSchema.safeParse(validOrder.product_id).success
    ).toBe(true);
  });

  it("rejects invalid order UUID", () => {
    expect(
      orderIdSchema.safeParse("123").success
    ).toBe(false);
  });
});

describe("Order pagination", () => {
  it("applies default pagination", () => {
    expect(paginationSchema.parse({})).toEqual({
      page: 1,
      limit: 10,
    });
  });

  it("converts query strings to numbers", () => {
    expect(
      paginationSchema.parse({
        page: "2",
        limit: "20",
      })
    ).toEqual({
      page: 2,
      limit: 20,
    });
  });

  it.each([
    { page: 0 },
    { page: -1 },
    { page: 1.5 },
    { page: 1000001 },
    { limit: 0 },
    { limit: 101 },
    { limit: "abc" },
  ])("rejects invalid pagination: %j", (input) => {
    expect(
      paginationSchema.safeParse(input).success
    ).toBe(false);
  });
});

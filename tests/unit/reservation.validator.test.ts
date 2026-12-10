
import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";

import {
  reserveStockSchema,
  reservationActionSchema,
} from "../../services/inventory-service/src/validators/reservation.validator";

const validReservation = {
  order_id: randomUUID(),
  product_id: randomUUID(),
  quantity: 5,
};

describe("Inventory reservation validation", () => {
  it("accepts a valid reservation", () => {
    expect(
      reserveStockSchema.safeParse(validReservation).success
    ).toBe(true);
  });

  it.each([0, -1, 1.5, 2147483648, "5"])(
    "rejects invalid reservation quantity: %s",
    (quantity) => {
      expect(
        reserveStockSchema.safeParse({
          ...validReservation,
          quantity,
        }).success
      ).toBe(false);
    }
  );

  it.each([1, 2147483647])(
    "accepts boundary quantity: %s",
    (quantity) => {
      expect(
        reserveStockSchema.safeParse({
          ...validReservation,
          quantity,
        }).success
      ).toBe(true);
    }
  );

  it("rejects invalid order ID", () => {
    expect(
      reserveStockSchema.safeParse({
        ...validReservation,
        order_id: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects invalid product ID", () => {
    expect(
      reserveStockSchema.safeParse({
        ...validReservation,
        product_id: "invalid",
      }).success
    ).toBe(false);
  });

  it("rejects unexpected fields", () => {
    expect(
      reserveStockSchema.safeParse({
        ...validReservation,
        status: "CONFIRMED",
      }).success
    ).toBe(false);
  });
});

describe("Reservation action validation", () => {
  it("accepts valid action input", () => {
    expect(
      reservationActionSchema.safeParse({
        order_id: validReservation.order_id,
        product_id: validReservation.product_id,
      }).success
    ).toBe(true);
  });

  it("rejects missing product ID", () => {
    expect(
      reservationActionSchema.safeParse({
        order_id: validReservation.order_id,
      }).success
    ).toBe(false);
  });

  it("rejects unexpected quantity field", () => {
    expect(
      reservationActionSchema.safeParse(
        validReservation
      ).success
    ).toBe(false);
  });
});

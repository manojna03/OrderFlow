
import {
  describe,
  it,
  expect,
  afterAll,
} from "vitest";

import { randomUUID } from "node:crypto";

import {
  withOrderLock,
  closeOrderLockPool,
} from "../../services/order-service/src/utils/order-lock";

describe("Distributed order locking", () => {
  afterAll(async () => {
    await closeOrderLockPool();
  });

  it("acquires an order lock successfully", async () => {
    const orderId = randomUUID();

    const result = await withOrderLock(
      orderId,
      async () => "success"
    );

    expect(result).toBe("success");
  });

  it("prevents simultaneous processing of the same order", async () => {
    const orderId = randomUUID();

    await withOrderLock(orderId, async () => {
      await expect(
        withOrderLock(
          orderId,
          async () => "duplicate"
        )
      ).rejects.toMatchObject({
        statusCode: 409,
        message: "Order is currently being processed",
      });
    });
  });

  it("allows different orders to be processed concurrently", async () => {
    const firstId = randomUUID();
    const secondId = randomUUID();

    await withOrderLock(firstId, async () => {
      const result = await withOrderLock(
        secondId,
        async () => "second-order"
      );

      expect(result).toBe("second-order");
    });
  });

  it("releases the lock after successful processing", async () => {
    const orderId = randomUUID();

    await withOrderLock(
      orderId,
      async () => "first"
    );

    const result = await withOrderLock(
      orderId,
      async () => "second"
    );

    expect(result).toBe("second");
  });

  it("releases the lock after processing failure", async () => {
    const orderId = randomUUID();

    await expect(
      withOrderLock(orderId, async () => {
        throw new Error("Simulated failure");
      })
    ).rejects.toThrow("Simulated failure");

    const result = await withOrderLock(
      orderId,
      async () => "recovered"
    );

    expect(result).toBe("recovered");
  });

  it("treats uppercase and lowercase UUIDs as the same lock", async () => {
    const orderId = randomUUID();

    await withOrderLock(orderId, async () => {
      await expect(
        withOrderLock(
          orderId.toUpperCase(),
          async () => "duplicate"
        )
      ).rejects.toMatchObject({
        statusCode: 409,
      });
    });
  });
});

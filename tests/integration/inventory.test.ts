
import {
  describe,
  it,
  expect,
  beforeAll,
} from "vitest";

import { randomUUID } from "node:crypto";

import {
  api,
  inventoryApi,
  authHeader,
  getAdminToken,
  createTestProduct,
  getProduct,
  uniqueKey,
} from "../helpers/test-client";

describe("Inventory integration", () => {
  let adminToken: string;

  beforeAll(async () => {
    adminToken = await getAdminToken();
  });

  it("creates and retrieves a product", async () => {
    const product = await createTestProduct(
      adminToken,
      100
    );

    const retrieved = await getProduct(product.id);

    expect(retrieved.id).toBe(product.id);
    expect(retrieved.available_stock).toBe(100);
    expect(retrieved.reserved_stock).toBe(0);
  });

  it("rejects duplicate SKU", async () => {
    const product = await createTestProduct(adminToken);

    await api
      .post("/products")
      .set("Authorization", authHeader(adminToken))
      .send({
        name: "Duplicate Product",
        sku: product.sku,
        price: 100,
        available_stock: 10,
      })
      .expect(409);
  });

  it("rejects negative price", async () => {
    await api
      .post("/products")
      .set("Authorization", authHeader(adminToken))
      .send({
        name: "Invalid Product",
        sku: uniqueKey(),
        price: -100,
      })
      .expect(400);
  });

  it("updates stock correctly", async () => {
    const product = await createTestProduct(
      adminToken,
      100
    );

    await api
      .patch(`/products/${product.id}/stock`)
      .set("Authorization", authHeader(adminToken))
      .send({ quantity: 25 })
      .expect(200);

    const updated = await getProduct(product.id);

    expect(updated.available_stock).toBe(125);
  });

  it("returns 404 for missing product", async () => {
    await api
      .get(`/products/${randomUUID()}`)
      .expect(404);
  });

  it("returns paginated products", async () => {
    const response = await api
      .get("/products?page=1&limit=5")
      .expect(200);

    expect(response.body.page).toBe(1);
    expect(response.body.limit).toBe(5);

    expect(
      response.body.products.length
    ).toBeLessThanOrEqual(5);
  });

  it("rejects invalid pagination", async () => {
    await api
      .get("/products?page=0&limit=101")
      .expect(400);
  });

  it("prevents unauthorized internal reservations", async () => {
    const response = await inventoryApi
      .post("/inventory/reserve")
      .send({
        order_id: randomUUID(),
        product_id: randomUUID(),
        quantity: 1,
      });

    expect([401, 403]).toContain(response.status);
  });

  it("prevents overselling under concurrent requests", async () => {
    const product = await createTestProduct(
      adminToken,
      10
    );

    const token = process.env.INTERNAL_SERVICE_TOKEN;

    if (!token) {
      throw new Error(
        "INTERNAL_SERVICE_TOKEN is missing"
      );
    }

    const orderIds = [
      randomUUID(),
      randomUUID(),
    ];

    const results = await Promise.all(
      orderIds.map(orderId =>
        inventoryApi
          .post("/inventory/reserve")
          .set("x-service-token", token)
          .send({
            order_id: orderId,
            product_id: product.id,
            quantity: 7,
          })
      )
    );

    try {
      const statuses = results
        .map(result => result.status)
        .sort((a, b) => a - b);

      expect(statuses).toEqual([200, 409]);

      const updated = await getProduct(product.id);

      expect(updated.available_stock).toBe(3);
      expect(updated.reserved_stock).toBe(7);
    } finally {
      for (let i = 0; i < results.length; i++) {
        if (results[i].status === 200) {
          await inventoryApi
            .post("/inventory/release")
            .set("x-service-token", token)
            .send({
              order_id: orderIds[i],
              product_id: product.id,
            })
            .expect(200);
        }
      }
    }

    const restored = await getProduct(product.id);

    expect(restored.available_stock).toBe(10);
    expect(restored.reserved_stock).toBe(0);
  });
});

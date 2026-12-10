
import {
  describe,
  it,
  expect,
  beforeAll,
} from "vitest";

import {
  api,
  authHeader,
  createTestCustomer,
  getAdminToken,
  createTestProduct,
  getProduct,
  uniqueKey,
} from "../helpers/test-client";

describe("Order integration", () => {
  let customer: Awaited<
    ReturnType<typeof createTestCustomer>
  >;

  let otherCustomer: Awaited<
    ReturnType<typeof createTestCustomer>
  >;

  let adminToken: string;

  beforeAll(async () => {
    customer = await createTestCustomer();
    otherCustomer = await createTestCustomer();
    adminToken = await getAdminToken();
  });

  async function createOrder(
    productId: string,
    quantity: number,
    key = uniqueKey("order")
  ) {
    return api
      .post("/orders")
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .send({
        product_id: productId,
        quantity,
        idempotency_key: key,
      });
  }

  async function cancelOrder(id: string) {
    return api
      .post(`/orders/${id}/cancel`)
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .expect(200);
  }

  it("creates an order and reserves inventory", async () => {
    const product = await createTestProduct(
      adminToken,
      20
    );

    const response = await createOrder(
      product.id,
      5
    );

    expect(response.status).toBe(200);

    const order = response.body.data;

    try {
      expect(order.status).toBe("RESERVED");
      expect(order.total_amount).toBe("500.00");

      const updated = await getProduct(product.id);

      expect(updated.available_stock).toBe(15);
      expect(updated.reserved_stock).toBe(5);
    } finally {
      await cancelOrder(order.id);
    }
  });

  it("prevents duplicate orders using idempotency", async () => {
    const product = await createTestProduct(
      adminToken,
      20
    );

    const key = uniqueKey("idempotency");

    const first = await createOrder(
      product.id,
      5,
      key
    );

    expect(first.status).toBe(200);

    try {
      const second = await createOrder(
        product.id,
        5,
        key
      );

      expect(second.status).toBe(200);

      expect(second.body.data.id).toBe(
        first.body.data.id
      );

      const updated = await getProduct(product.id);

      expect(updated.available_stock).toBe(15);
      expect(updated.reserved_stock).toBe(5);
    } finally {
      await cancelOrder(first.body.data.id);
    }
  });

  it("rejects idempotency key reuse with different data", async () => {
    const product = await createTestProduct(adminToken);
    const key = uniqueKey("conflict");

    const first = await createOrder(
      product.id,
      2,
      key
    );

    expect(first.status).toBe(200);

    try {
      const second = await createOrder(
        product.id,
        3,
        key
      );

      expect(second.status).toBe(409);
    } finally {
      await cancelOrder(first.body.data.id);
    }
  });

  it("handles insufficient stock", async () => {
    const product = await createTestProduct(
      adminToken,
      2
    );

    const response = await createOrder(
      product.id,
      5
    );

    expect(response.status).toBe(409);
    expect(response.body.data.status).toBe("FAILED");

    const updated = await getProduct(product.id);

    expect(updated.available_stock).toBe(2);
    expect(updated.reserved_stock).toBe(0);
  });

  it("cancels an order and restores inventory", async () => {
    const product = await createTestProduct(
      adminToken,
      20
    );

    const created = await createOrder(product.id, 5);

    expect(created.status).toBe(200);

    const cancelled = await cancelOrder(
      created.body.data.id
    );

    expect(cancelled.body.data.status).toBe("CANCELLED");

    const updated = await getProduct(product.id);

    expect(updated.available_stock).toBe(20);
    expect(updated.reserved_stock).toBe(0);
  });

  it("handles repeated cancellation safely", async () => {
    const product = await createTestProduct(
      adminToken,
      20
    );

    const created = await createOrder(product.id, 5);

    expect(created.status).toBe(200);

    const id = created.body.data.id;

    await cancelOrder(id);
    await cancelOrder(id);

    const updated = await getProduct(product.id);

    expect(updated.available_stock).toBe(20);
    expect(updated.reserved_stock).toBe(0);
  });

  it("prevents access to another customer's order", async () => {
    const product = await createTestProduct(adminToken);

    const created = await createOrder(product.id, 1);

    expect(created.status).toBe(200);

    const id = created.body.data.id;

    try {
      await api
        .get(`/orders/${id}`)
        .set(
          "Authorization",
          authHeader(otherCustomer.token)
        )
        .expect(404);
    } finally {
      await cancelOrder(id);
    }
  });

  it("allows administrator access to customer orders", async () => {
    const product = await createTestProduct(adminToken);

    const created = await createOrder(product.id, 1);

    expect(created.status).toBe(200);

    const id = created.body.data.id;

    try {
      await api
        .get(`/orders/${id}`)
        .set(
          "Authorization",
          authHeader(adminToken)
        )
        .expect(200);
    } finally {
      await cancelOrder(id);
    }
  });

  it("rejects confirmation of cancelled order", async () => {
    const product = await createTestProduct(adminToken);

    const created = await createOrder(product.id, 1);

    expect(created.status).toBe(200);

    const id = created.body.data.id;

    await cancelOrder(id);

    await api
      .post(`/orders/${id}/confirm`)
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .expect(409);
  });

  it("returns only the customer's own orders", async () => {
    const response = await api
      .get("/orders?page=1&limit=100")
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .expect(200);

    expect(response.body.orders.length).toBeGreaterThan(0);

    for (const order of response.body.orders) {
      expect(order.customer_id).toBe(customer.id);
    }
  });
});

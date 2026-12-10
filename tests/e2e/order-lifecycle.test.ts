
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

describe("End-to-end order lifecycle", () => {
  let customer: Awaited<
    ReturnType<typeof createTestCustomer>
  >;

  let adminToken: string;

  beforeAll(async () => {
    customer = await createTestCustomer();
    adminToken = await getAdminToken();
  });

  async function placeOrder(
    productId: string,
    quantity: number
  ) {
    const response = await api
      .post("/orders")
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .send({
        product_id: productId,
        quantity,
        idempotency_key: uniqueKey("e2e"),
      })
      .expect(200);

    return response.body.data;
  }

  it("completes the customer purchase lifecycle", async () => {
    const product = await createTestProduct(
      adminToken,
      50
    );

    const order = await placeOrder(
      product.id,
      5
    );

    expect(order.status).toBe("RESERVED");
    expect(order.total_amount).toBe("500.00");

    const reserved = await getProduct(product.id);

    expect(reserved.available_stock).toBe(45);
    expect(reserved.reserved_stock).toBe(5);

    const confirmed = await api
      .post(`/orders/${order.id}/confirm`)
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .expect(200);

    expect(
      confirmed.body.data.status
    ).toBe("CONFIRMED");

    const finalProduct = await getProduct(
      product.id
    );

    expect(finalProduct.available_stock).toBe(45);
    expect(finalProduct.reserved_stock).toBe(0);

    const retrieved = await api
      .get(`/orders/${order.id}`)
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .expect(200);

    expect(
      retrieved.body.data.status
    ).toBe("CONFIRMED");
  });

  it("handles repeated confirmation safely", async () => {
    const product = await createTestProduct(
      adminToken,
      20
    );

    const order = await placeOrder(
      product.id,
      5
    );

    for (let i = 0; i < 2; i++) {
      const response = await api
        .post(`/orders/${order.id}/confirm`)
        .set(
          "Authorization",
          authHeader(customer.token)
        )
        .expect(200);

      expect(
        response.body.data.status
      ).toBe("CONFIRMED");
    }

    const updated = await getProduct(product.id);

    expect(updated.available_stock).toBe(15);
    expect(updated.reserved_stock).toBe(0);
  });

  it("rejects cancellation after confirmation", async () => {
    const product = await createTestProduct(
      adminToken,
      20
    );

    const order = await placeOrder(
      product.id,
      5
    );

    await api
      .post(`/orders/${order.id}/confirm`)
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .expect(200);

    await api
      .post(`/orders/${order.id}/cancel`)
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .expect(409);

    const updated = await getProduct(product.id);

    expect(updated.available_stock).toBe(15);
    expect(updated.reserved_stock).toBe(0);
  });

  it("preserves inventory during competing confirm and cancel requests", async () => {
    const product = await createTestProduct(
      adminToken,
      20
    );

    const order = await placeOrder(
      product.id,
      5
    );

    const results = await Promise.all([
      api
        .post(`/orders/${order.id}/confirm`)
        .set(
          "Authorization",
          authHeader(customer.token)
        ),

      api
        .post(`/orders/${order.id}/cancel`)
        .set(
          "Authorization",
          authHeader(customer.token)
        ),
    ]);

    expect(
      results
        .map(result => result.status)
        .sort((a, b) => a - b)
    ).toEqual([200, 409]);

    const response = await api
      .get(`/orders/${order.id}`)
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .expect(200);

    const status = response.body.data.status;

    expect([
      "CONFIRMED",
      "CANCELLED",
    ]).toContain(status);

    const updated = await getProduct(product.id);

    expect(updated.reserved_stock).toBe(0);

    expect(updated.available_stock).toBe(
      status === "CONFIRMED" ? 15 : 20
    );
  });
});

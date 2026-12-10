
import {
  describe,
  it,
  expect,
  beforeAll,
} from "vitest";

import {
  api,
  userApi,
  createTestCustomer,
  authHeader,
  getAdminToken,
} from "../helpers/test-client";

describe("Authentication and authorization", () => {
  let customer: Awaited<
    ReturnType<typeof createTestCustomer>
  >;

  let adminToken: string;

  beforeAll(async () => {
    customer = await createTestCustomer();
    adminToken = await getAdminToken();
  });

  it("registers a customer successfully", () => {
    expect(customer.id).toBeTruthy();
    expect(customer.token).toBeTruthy();
  });

  it("rejects duplicate registration", async () => {
    await userApi
      .post("/auth/register")
      .send({
        name: "Duplicate Customer",
        email: customer.email,
        password: customer.password,
      })
      .expect(409);
  });

  it("rejects invalid email", async () => {
    await userApi
      .post("/auth/register")
      .send({
        name: "Test Customer",
        email: "invalid-email",
        password: "Password@123",
      })
      .expect(400);
  });

  it("rejects short passwords", async () => {
    await userApi
      .post("/auth/register")
      .send({
        name: "Test Customer",
        email: customer.email,
        password: "123",
      })
      .expect(400);
  });

  it("logs in with valid credentials", async () => {
    const response = await userApi
      .post("/auth/login")
      .send({
        email: customer.email,
        password: customer.password,
      })
      .expect(200);

    expect(
      response.body.data.access_token
    ).toBeTruthy();

    expect(
      response.body.data.user.password_hash
    ).toBeUndefined();
  });

  it("rejects incorrect password", async () => {
    await userApi
      .post("/auth/login")
      .send({
        email: customer.email,
        password: "Incorrect@123",
      })
      .expect(401);
  });

  it("retrieves authenticated profile", async () => {
    const response = await api
      .get("/auth/me")
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .expect(200);

    expect(response.body.data.id).toBe(customer.id);
    expect(response.body.data.role).toBe("CUSTOMER");

    expect(
      response.body.data.password_hash
    ).toBeUndefined();
  });

  it("rejects missing authentication", async () => {
    await api.get("/auth/me").expect(401);
  });

  it("rejects invalid token", async () => {
    await api
      .get("/auth/me")
      .set("Authorization", "Bearer invalid-token")
      .expect(401);
  });

  it("prevents customers from listing users", async () => {
    await api
      .get("/users")
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .expect(403);
  });

  it("allows administrators to list users", async () => {
    await api
      .get("/users")
      .set(
        "Authorization",
        authHeader(adminToken)
      )
      .expect(200);
  });

  it("prevents customers from creating products", async () => {
    await api
      .post("/products")
      .set(
        "Authorization",
        authHeader(customer.token)
      )
      .send({
        name: "Unauthorized Product",
        sku: "UNAUTHORIZED",
        price: 100,
        available_stock: 10,
      })
      .expect(403);
  });

  it("prevents unauthenticated order access", async () => {
    await api.get("/orders").expect(401);
  });
});

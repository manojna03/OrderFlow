
import request from "supertest";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";

dotenv.config();

export const api = request(
  process.env.TEST_GATEWAY_URL ||
  "http://127.0.0.1:3000"
);

export const inventoryApi = request(
  process.env.INVENTORY_SERVICE_URL ||
  "http://127.0.0.1:3001"
);

export const userApi = request(
  process.env.USER_SERVICE_URL ||
  "http://127.0.0.1:3003"
);

export function authHeader(token: string) {
  return `Bearer ${token}`;
}

export function uniqueKey(prefix = "test") {
  return `${prefix}-${randomUUID()}`;
}

export async function login(
  email: string,
  password: string
): Promise<string> {
  const response = await userApi
    .post("/auth/login")
    .send({ email, password })
    .expect(200);

  return response.body.data.access_token;
}

export async function createTestCustomer() {
  const email = `${randomUUID()}@example.com`;
  const password = "OrderFlowTest@123";

  const response = await userApi
    .post("/auth/register")
    .send({
      name: "Integration Test Customer",
      email,
      password,
    })
    .expect(201);

  const token = await login(email, password);

  return {
    id: response.body.data.id as string,
    email,
    password,
    token,
  };
}

export async function getAdminToken() {
  const email = process.env.TEST_ADMIN_EMAIL;
  const password = process.env.TEST_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "Test admin credentials are not configured"
    );
  }

  return login(email, password);
}

export async function createTestProduct(
  adminToken: string,
  stock = 100
) {
  const response = await api
    .post("/products")
    .set("Authorization", authHeader(adminToken))
    .send({
      name: "Integration Test Product",
      description: "Automated testing fixture",
      sku: uniqueKey("TEST"),
      price: 100,
      available_stock: stock,
    })
    .expect(201);

  return response.body.data;
}

export async function getProduct(id: string) {
  const response = await api
    .get(`/products/${id}`)
    .expect(200);

  return response.body.data;
}

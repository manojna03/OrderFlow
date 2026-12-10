import dotenv from "dotenv";
import { z } from "zod";
import { AppError } from "../errors";

dotenv.config();
const INTERNAL_SERVICE_TOKEN =
  process.env.INTERNAL_SERVICE_TOKEN;

if (
  !INTERNAL_SERVICE_TOKEN ||
  INTERNAL_SERVICE_TOKEN.length < 64
) {
  throw new Error(
    "A strong INTERNAL_SERVICE_TOKEN is required"
  );
}

const internalServiceToken: string = INTERNAL_SERVICE_TOKEN;

const BASE_URL =
  process.env.INVENTORY_SERVICE_URL ||
  "http://127.0.0.1:3001";

const productSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  price: z.string().regex(/^\d+\.\d{2}$/),
  available_stock: z.number().int(),
});

const reservationSchema = z.object({
  id: z.string().uuid(),
  order_id: z.string().uuid(),
  product_id: z.string().uuid(),
  quantity: z.number().int().positive(),
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "CANCELLED",
  ]),
});

async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestInit = {}
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(
      `${BASE_URL}${path}`,
      {
        ...options,

        headers: {
  "Content-Type": "application/json",
  ...options.headers,
  "x-service-token": internalServiceToken,
},

        signal: AbortSignal.timeout(5000),
      }
    );
  } catch {
    throw new AppError(
      503,
      "Inventory Service unavailable"
    );
  }

  let body;

  try {
    body = await response.json();
  } catch {
    throw new AppError(
      502,
      "Invalid Inventory Service response"
    );
  }

  if (!response.ok) {
    if (
      response.status === 404 ||
      response.status === 409
    ) {
      throw new AppError(
        response.status,
        typeof body?.message === "string"
          ? body.message
          : "Inventory request failed"
      );
    }

    throw new AppError(
      502,
      "Inventory Service request failed"
    );
  }

  const result = schema.safeParse(body?.data);

  if (!result.success || body?.success !== true) {
    throw new AppError(
      502,
      "Invalid Inventory Service response"
    );
  }

  return result.data;
}

export function getProduct(productId: string) {
  return request(
    `/products/${productId}`,
    productSchema
  );
}

export function reserveStock(
  orderId: string,
  productId: string,
  quantity: number
) {
  return request(
    "/inventory/reserve",
    reservationSchema,
    {
      method: "POST",
      body: JSON.stringify({
        order_id: orderId,
        product_id: productId,
        quantity,
      }),
    }
  );
}

export function confirmStock(
  orderId: string,
  productId: string
) {
  return request(
    "/inventory/confirm",
    reservationSchema,
    {
      method: "POST",
      body: JSON.stringify({
        order_id: orderId,
        product_id: productId,
      }),
    }
  );
}

export function releaseStock(
  orderId: string,
  productId: string
) {
  return request(
    "/inventory/release",
    reservationSchema,
    {
      method: "POST",
      body: JSON.stringify({
        order_id: orderId,
        product_id: productId,
      }),
    }
  );
}

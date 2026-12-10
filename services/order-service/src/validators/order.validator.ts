
import { z } from "zod";

export const createOrderSchema = z.object({
  product_id: z.string().uuid(),

  quantity: z.number()
    .int()
    .positive()
    .max(1000000),

  idempotency_key: z.string()
    .trim()
    .min(1)
    .max(255),
}).strict();

export const orderIdSchema =
  z.string().uuid();

export const paginationSchema = z.object({
  page: z.coerce.number()
    .int()
    .min(1)
    .max(1000000)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(10),
});

export type CreateOrderInput =
  z.infer<typeof createOrderSchema> & {
    customer_id: string;
  };


import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().trim().min(1).max(255),

  description: z.string().trim().max(5000).optional(),

  sku: z.string().trim().min(1).max(100),

  price: z.number()
    .nonnegative()
    .max(9999999999.99)
    .multipleOf(0.01),

  available_stock: z.number()
    .int()
    .min(0)
    .max(2147483647)
    .default(0),
}).strict();

export const updateStockSchema = z.object({
  quantity: z.number()
    .int()
    .positive()
    .max(2147483647),
}).strict();

export const productIdSchema = z.string().uuid();

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1)
    .max(1000000).default(1),

  limit: z.coerce.number().int().min(1)
    .max(100).default(10),
});

export type CreateProductInput = z.infer<
  typeof createProductSchema
>;


import { z } from "zod";

export const reserveStockSchema = z.object({
  order_id: z.string().uuid(),

  product_id: z.string().uuid(),

  quantity: z.number()
    .int()
    .positive()
    .max(2147483647),
}).strict();

export const reservationActionSchema = z.object({
  order_id: z.string().uuid(),

  product_id: z.string().uuid(),
}).strict();

export type ReserveStockInput = z.infer<
  typeof reserveStockSchema
>;

export type ReservationActionInput = z.infer<
  typeof reservationActionSchema
>;


import { z } from "zod";

const passwordSchema = z.string()
  .min(8, "Password must contain at least 8 characters")
  .refine(
    password => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 bytes"
  );

export const registerSchema = z.object({
  name: z.string()
    .trim()
    .min(2)
    .max(255),

  email: z.string()
    .trim()
    .toLowerCase()
    .email()
    .max(255),

  password: passwordSchema,
}).strict();

export const loginSchema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .email()
    .max(255),

  password: passwordSchema,
}).strict();

export type RegisterInput = z.infer<
  typeof registerSchema
>;

export type LoginInput = z.infer<
  typeof loginSchema
>;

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

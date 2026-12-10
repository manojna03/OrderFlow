
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { z } from "zod";

dotenv.config();

const SECRET = process.env.JWT_SECRET;

if (!SECRET || SECRET.length < 64) {
  throw new Error(
    "A strong JWT_SECRET is required"
  );
}

const secret: string = SECRET;

const ISSUER =
  process.env.JWT_ISSUER ||
  "orderflow-user-service";

const AUDIENCE =
  process.env.JWT_AUDIENCE ||
  "orderflow-api";

const EXPIRES_IN = (
  process.env.JWT_EXPIRES_IN || "1h"
) as SignOptions["expiresIn"];

export type UserRole = "CUSTOMER" | "ADMIN";

const payloadSchema = z.object({
  sub: z.string().uuid(),
  role: z.enum(["CUSTOMER", "ADMIN"]),
  exp: z.number().int(),
});

export function generateToken(
  userId: string,
  role: UserRole
): string {
  return jwt.sign(
    { role },
    secret,
    {
      algorithm: "HS256",
      subject: userId,
      issuer: ISSUER,
      audience: AUDIENCE,
      expiresIn: EXPIRES_IN,
    }
  );
}

export function verifyToken(token: string) {
  const decoded = jwt.verify(
    token,
    secret,
    {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    }
  );

  const payload = payloadSchema.parse(decoded);

  return {
    userId: payload.sub,
    role: payload.role,
  };
}

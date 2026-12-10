
import dotenv from "dotenv";

import { timingSafeEqual } from "crypto";

import type {
  Request,
  Response,
  NextFunction,
} from "express";

dotenv.config();

const secret = process.env.INTERNAL_SERVICE_TOKEN;

if (!secret || secret.length < 64) {
  throw new Error(
    "A strong INTERNAL_SERVICE_TOKEN is required"
  );
}

const expectedToken = Buffer.from(secret);

export function authenticateInternal(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const token = req.headers["x-service-token"];

  if (typeof token !== "string") {
    return res.status(401).json({
      success: false,
      message: "Internal authentication required",
    });
  }

  const receivedToken = Buffer.from(token);

  if (
    receivedToken.length !== expectedToken.length ||
    !timingSafeEqual(receivedToken, expectedToken)
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid service credentials",
    });
  }

  next();
}

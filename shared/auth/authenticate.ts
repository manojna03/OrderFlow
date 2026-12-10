
import dotenv from "dotenv";
import { z } from "zod";

import type {
  Request,
  Response,
  NextFunction,
} from "express";

dotenv.config();

const USER_SERVICE_URL =
  process.env.USER_SERVICE_URL ||
  "http://127.0.0.1:3003";

const userSchema = z.object({
  success: z.literal(true),
  data: z.object({
    id: z.string().uuid(),
    role: z.enum(["CUSTOMER", "ADMIN"]),
    is_active: z.literal(true),
  }),
});

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authorization =
    req.headers.authorization;

  if (
    !authorization ||
    !/^Bearer \S+$/i.test(authorization)
  ) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  try {
    const response = await fetch(
      `${USER_SERVICE_URL}/auth/me`,
      {
        headers: { Authorization: authorization },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.status === 401) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    if (!response.ok) {
      return res.status(503).json({
        success: false,
        message: "Authentication service unavailable",
      });
    }

    const result = userSchema.safeParse(
      await response.json()
    );

    if (!result.success) {
      return res.status(502).json({
        success: false,
        message: "Invalid authentication response",
      });
    }

    res.locals.user = {
      userId: result.data.data.id,
      role: result.data.data.role,
    };

    next();

  } catch {
    return res.status(503).json({
      success: false,
      message: "Authentication service unavailable",
    });
  }
}

export function requireAdmin(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  if (!res.locals.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (res.locals.user.role !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  next();
}

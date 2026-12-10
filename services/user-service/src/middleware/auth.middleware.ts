
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { verifyToken }
  from "../../../../shared/auth/jwt";

import * as userRepository
  from "../repositories/user.repository";

import { AppError } from "../errors";

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authorization =
    req.headers.authorization;

  if (!authorization) {
    return next(
      new AppError(401, "Authentication required")
    );
  }

  const parts = authorization.split(" ");

  if (
    parts.length !== 2 ||
    parts[0].toLowerCase() !== "bearer" ||
    !parts[1]
  ) {
    return next(
      new AppError(401, "Invalid authorization header")
    );
  }

  let identity;

  try {
    identity = verifyToken(parts[1]);
  } catch {
    return next(
      new AppError(401, "Invalid or expired token")
    );
  }

  try {
    const user =
      await userRepository.getUserById(
        identity.userId
      );

    if (!user || !user.is_active) {
      return next(
        new AppError(401, "Account unavailable")
      );
    }

    res.locals.user = {
      userId: user.id,
      role: user.role,
    };

    next();

  } catch (error) {
    next(error);
  }
}

export function requireAdmin(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  if (!res.locals.user) {
    return next(
      new AppError(401, "Authentication required")
    );
  }

  if (res.locals.user.role !== "ADMIN") {
    return next(
      new AppError(403, "Admin access required")
    );
  }

  next();
}

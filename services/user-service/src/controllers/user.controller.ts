
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import * as authService
  from "../services/auth.service";

import { paginationSchema }
  from "../validators/auth.validator";

export async function getUsers(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { page, limit } =
      paginationSchema.parse(req.query);

    const result =
      await authService.getUsers(page, limit);

    res.status(200).json({
      success: true,
      ...result,
    });

  } catch (error) {
    next(error);
  }
}

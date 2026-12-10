
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import * as authService
  from "../services/auth.service";

import {
  registerSchema,
  loginSchema,
} from "../validators/auth.validator";

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data =
      registerSchema.parse(req.body);

    const user =
      await authService.register(data);

    res.status(201).json({
      success: true,
      data: user,
    });

  } catch (error) {
    next(error);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data =
      loginSchema.parse(req.body);

    const result =
      await authService.login(data);

    res.status(200).json({
      success: true,
      data: result,
    });

  } catch (error) {
    next(error);
  }
}

export async function getProfile(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const user =
      await authService.getProfile(
        res.locals.user.userId
      );

    res.status(200).json({
      success: true,
      data: user,
    });

  } catch (error) {
    next(error);
  }
}

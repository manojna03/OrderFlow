import type {
  Request,
  Response,
  NextFunction,
} from "express";

import * as reservationService
  from "../services/reservation.service";

import {
  reserveStockSchema,
  reservationActionSchema,
} from "../validators/reservation.validator";

export async function reserveStock(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = reserveStockSchema.parse(req.body);

    const reservation =
      await reservationService.reserveStock(data);

    res.status(200).json({
      success: true,
      data: reservation,
    });

  } catch (error) {
    next(error);
  }
}

export async function confirmReservation(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data =
      reservationActionSchema.parse(req.body);

    const reservation =
      await reservationService.confirmReservation(data);

    res.status(200).json({
      success: true,
      data: reservation,
    });

  } catch (error) {
    next(error);
  }
}

export async function releaseReservation(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data =
      reservationActionSchema.parse(req.body);

    const reservation =
      await reservationService.releaseReservation(data);

    res.status(200).json({
      success: true,
      data: reservation,
    });

  } catch (error) {
    next(error);
  }
}

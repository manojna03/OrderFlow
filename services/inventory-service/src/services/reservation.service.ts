import * as reservationRepository
  from "../repositories/reservation.repository";

import type {
  ReserveStockInput,
  ReservationActionInput,
} from "../validators/reservation.validator";
import { invalidateProductCache } from "./product-cache.service";

export async function reserveStock(
  data: ReserveStockInput
) {
  const reservation =
    await reservationRepository.reserveStock(data);

  await invalidateProductCache(data.product_id);

  return reservation;
}

export async function confirmReservation(
  data: ReservationActionInput
) {
  const reservation =
    await reservationRepository.confirmReservation(data);

  await invalidateProductCache(data.product_id);

  return reservation;
}

export async function releaseReservation(
  data: ReservationActionInput
) {
  const reservation =
    await reservationRepository.releaseReservation(data);

  await invalidateProductCache(data.product_id);

  return reservation;
}


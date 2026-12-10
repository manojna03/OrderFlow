
import { Router } from "express";
import { authenticateInternal }
  from "../middleware/internal.middleware";
import * as reservationController
  from "../controllers/reservation.controller";

const router = Router();
router.use(authenticateInternal);
router.post(
  "/reserve",
  reservationController.reserveStock
);

router.post(
  "/confirm",
  reservationController.confirmReservation
);

router.post(
  "/release",
  reservationController.releaseReservation
);

export default router;

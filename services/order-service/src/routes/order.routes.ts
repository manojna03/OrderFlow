
import { Router } from "express";

import * as orderController
  from "../controllers/order.controller";

import { authenticate }
  from "../../../../shared/auth/authenticate";

const router = Router();

router.use(authenticate);

router.post("/", orderController.createOrder);

router.get("/", orderController.getOrders);

router.get("/:id", orderController.getOrderById);

router.post(
  "/:id/confirm",
  orderController.confirmOrder
);

router.post(
  "/:id/cancel",
  orderController.cancelOrder
);

export default router;

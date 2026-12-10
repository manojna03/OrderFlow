
import { Router } from "express";

import * as productController
  from "../controllers/product.controller";

import {
  authenticate,
  requireAdmin,
} from "../../../../shared/auth/authenticate";

const router = Router();

router.post(
  "/",
  authenticate,
  requireAdmin,
  productController.createProduct
);

router.get(
  "/",
  productController.getProducts
);

router.get(
  "/:id",
  productController.getProductById
);

router.patch(
  "/:id/stock",
  authenticate,
  requireAdmin,
  productController.addStock
);

export default router;

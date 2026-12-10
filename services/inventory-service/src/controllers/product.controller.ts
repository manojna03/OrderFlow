
import type {
  Request,
  Response,
  NextFunction
} from "express";

import * as productService
  from "../services/product.service";

import {
  createProductSchema,
  updateStockSchema,
  productIdSchema,
  paginationSchema,
} from "../validators/product.validator";

export async function createProduct(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = createProductSchema.parse(req.body);

    const product =
      await productService.createProduct(data);

    res.status(201).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProducts(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { page, limit } =
      paginationSchema.parse(req.query);

    const result =
      await productService.getProducts(page, limit);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getProductById(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id = productIdSchema.parse(req.params.id);

    const product =
      await productService.getProductById(id);

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

export async function addStock(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const id = productIdSchema.parse(req.params.id);

    const { quantity } =
      updateStockSchema.parse(req.body);

    const product =
      await productService.addStock(id, quantity);

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
}

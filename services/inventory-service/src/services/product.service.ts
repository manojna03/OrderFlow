
import * as productRepository
  from "../repositories/product.repository";
import {
  getCachedProduct,
  cacheProduct,
  invalidateProductCache,
} from "./product-cache.service";
import type {
  CreateProductInput
} from "../validators/product.validator";

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "AppError";
  }
}

export async function createProduct(
  data: CreateProductInput
) {
  return productRepository.createProduct(data);
}

export async function getProducts(
  page: number,
  limit: number
) {
  const offset = (page - 1) * limit;

  const products =
    await productRepository.getProducts(limit, offset);

  return {
    page,
    limit,
    count: products.length,
    products,
  };
}
export async function getProductById(id: string) {
  const cachedProduct = await getCachedProduct(id);

  if (cachedProduct) {
    return cachedProduct;
  }

  const product =
    await productRepository.getProductById(id);

  if (!product) {
    throw new AppError(404, "Product not found");
  }

  await cacheProduct(id, product);

  return product;
}

export async function addStock(
  id: string,
  quantity: number
) {
  const product =
    await productRepository.addStock(id, quantity);

  if (!product) {
    throw new AppError(404, "Product not found");
  }

  await invalidateProductCache(id);

  return product;
}


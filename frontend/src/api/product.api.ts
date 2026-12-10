
import { api } from "./client";
import type { ApiResponse, Product } from "../types/api";

export interface ProductListResponse {
  success: boolean;
  page: number;
  limit: number;
  count: number;
  products: Product[];
}

export interface CreateProductInput {
  name: string;
  description?: string;
  sku: string;
  price: number;
  available_stock: number;
}

export async function getProducts(
  page = 1,
  limit = 12
): Promise<ProductListResponse> {
  const response = await api.get<ProductListResponse>(
    "/products",
    { params: { page, limit } }
  );

  return response.data;
}

export async function getProduct(
  id: string
): Promise<Product> {
  const response = await api.get<ApiResponse<Product>>(
    `/products/${id}`
  );

  return response.data.data;
}

export async function createProduct(
  input: CreateProductInput
): Promise<Product> {
  const response = await api.post<ApiResponse<Product>>(
    "/products",
    input
  );

  return response.data.data;
}

export async function addStock(
  id: string,
  quantity: number
): Promise<Product> {
  const response = await api.patch<ApiResponse<Product>>(
    `/products/${id}/stock`,
    { quantity }
  );

  return response.data.data;
}

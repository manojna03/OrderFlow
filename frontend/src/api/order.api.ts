
import { api } from "./client";
import type { ApiResponse, Order } from "../types/api";

export interface CreateOrderInput {
  product_id: string;
  quantity: number;
  idempotency_key: string;
}

export interface OrderListResponse {
  success: boolean;
  page: number;
  limit: number;
  count: number;
  orders: Order[];
}

export async function getOrders(
  page = 1,
  limit = 10
): Promise<OrderListResponse> {
  const response = await api.get<OrderListResponse>(
    "/orders",
    { params: { page, limit } }
  );

  return response.data;
}

export async function getOrder(
  id: string
): Promise<Order> {
  const response = await api.get<ApiResponse<Order>>(
    `/orders/${id}`
  );

  return response.data.data;
}

export async function createOrder(
  input: CreateOrderInput
): Promise<Order> {
  const response = await api.post<ApiResponse<Order>>(
    "/orders",
    input
  );

  return response.data.data;
}

export async function confirmOrder(
  id: string
): Promise<Order> {
  const response = await api.post<ApiResponse<Order>>(
    `/orders/${id}/confirm`
  );

  return response.data.data;
}

export async function cancelOrder(
  id: string
): Promise<Order> {
  const response = await api.post<ApiResponse<Order>>(
    `/orders/${id}/cancel`
  );

  return response.data.data;
}

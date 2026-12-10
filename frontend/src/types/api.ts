
export type UserRole = "CUSTOMER" | "ADMIN";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  sku: string;
  price: string;
  available_stock: number;
  reserved_stock: number;
  created_at: string;
  updated_at: string;
}

export type OrderStatus =
  | "PENDING"
  | "RESERVED"
  | "CONFIRMING"
  | "CANCELLING"
  | "CONFIRMED"
  | "CANCELLED"
  | "FAILED";

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: string;
  subtotal: string;
}

export interface Order {
  id: string;
  customer_id: string;
  idempotency_key: string;
  status: OrderStatus;
  total_amount: string;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

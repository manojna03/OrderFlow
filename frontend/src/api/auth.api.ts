
import { api } from "./client";

import type {
  ApiResponse,
  LoginInput,
  LoginResponse,
  RegisterInput,
  User,
} from "../types/api";

export async function login(
  input: LoginInput
): Promise<LoginResponse> {
  const response = await api.post<
    ApiResponse<LoginResponse>
  >("/auth/login", input);

  return response.data.data;
}

export async function register(
  input: RegisterInput
): Promise<User> {
  const response = await api.post<
    ApiResponse<User>
  >("/auth/register", input);

  return response.data.data;
}

export async function getProfile(): Promise<User> {
  const response = await api.get<
    ApiResponse<User>
  >("/auth/me");

  return response.data.data;
}

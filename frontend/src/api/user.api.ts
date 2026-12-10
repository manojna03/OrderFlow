
import { api } from "./client";
import type { User } from "../types/api";

export interface UserListResponse {
  success: boolean;
  page: number;
  limit: number;
  count: number;
  users: User[];
}

export async function getUsers(
  page = 1,
  limit = 10
): Promise<UserListResponse> {
  const response = await api.get<UserListResponse>(
    "/users",
    { params: { page, limit } }
  );

  return response.data;
}

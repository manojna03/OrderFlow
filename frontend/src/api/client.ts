
import axios from "axios";

export const TOKEN_KEY = "orderflow_access_token";

export const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:3000",

  timeout: 15000,

  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,

  (error) => {
    const url = error.config?.url;

    if (
      error.response?.status === 401 &&
      url !== "/auth/login" &&
      url !== "/auth/register"
    ) {
      sessionStorage.removeItem(TOKEN_KEY);

      window.dispatchEvent(
        new Event("orderflow:unauthorized")
      );
    }

    return Promise.reject(error);
  }
);

export function getErrorMessage(
  error: unknown
): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      error.message ||
      "Request failed"
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong";
}

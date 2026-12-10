
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

import type {
  User,
  LoginInput,
  RegisterInput,
} from "../types/api";

import * as authApi from "../api/auth.api";

import { TOKEN_KEY } from "../api/client";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;

  login: (input: LoginInput) => Promise<User>;

  register: (
    input: RegisterInput
  ) => Promise<User>;

  logout: () => void;
}

const AuthContext =
  createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
    const queryClient = useQueryClient();
  const [user, setUser] =
    useState<User | null>(null);

  const [loading, setLoading] =
    useState(true);

  const logout = useCallback(() => {
  sessionStorage.removeItem(TOKEN_KEY);
  queryClient.clear();
  setUser(null);
}, [queryClient]);

  useEffect(() => {
    let active = true;

    async function initializeAuth() {
      const token =
        sessionStorage.getItem(TOKEN_KEY);

      try {
        if (token) {
          const profile =
            await authApi.getProfile();

          if (active) {
            setUser(profile);
          }
        }
      } catch {
        if (active) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initializeAuth();

    window.addEventListener(
      "orderflow:unauthorized",
      logout
    );

    return () => {
      active = false;

      window.removeEventListener(
        "orderflow:unauthorized",
        logout
      );
    };
  }, [logout]);

  async function login(input: LoginInput) {
    const result = await authApi.login(input);
    queryClient.clear();
    sessionStorage.setItem(
      TOKEN_KEY,
      result.access_token
    );

    setUser(result.user);

    return result.user;
  }

  async function register(
    input: RegisterInput
  ) {
    await authApi.register(input);

    return login({
      email: input.email,
      password: input.password,
    });
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "ADMIN",
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider"
    );
  }

  return context;
}

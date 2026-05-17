import { api } from "@/lib/api";
import type { LoginFormValues, RegisterFormValues } from "./auth.schemas";

/**
 * @type User
 * @description Authenticated user object. Must match backend response from GET /auth/me and POST /auth/register.
 */
export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

/**
 * @service authService
 * @description Handles auth API calls: login, register, fetch current user, logout.
 */
export const authService = {
  async login(
    data: Pick<LoginFormValues, "email" | "password">,
  ): Promise<User> {
    const response = await api.post<User>("/auth/login", data);
    return response.data;
  },

  async register(
    data: Pick<RegisterFormValues, "name" | "email" | "password">,
  ): Promise<User> {
    const response = await api.post<User>("/auth/register", data);
    return response.data;
  },

  async me(): Promise<User> {
    const response = await api.get<User>("/auth/me");
    return response.data;
  },

  async logout(): Promise<void> {
    await api.post("/auth/logout");
  },
};

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { isAxiosError } from "axios";
import { authService, type User } from "../modules/auth/auth.service";
import type {
  LoginFormValues,
  RegisterFormValues,
} from "../modules/auth/auth.schemas";

export const ME_QUERY_KEY = ["me"] as const;

/**
 * @function getErrorMessage
 * @description Extracts user-friendly error message from Axios error response. Handles NestJS ValidationPipe array format.
 */
function getErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) return message[0];
    if (typeof message === "string") return message;
  }
  return fallback;
}

// queries

/**
 * @hook useMe
 * @description Fetches current authenticated user. Always refetches on mount to ensure auth state is fresh.
 */
export function useMe() {
  return useQuery<User | null>({
    queryKey: ME_QUERY_KEY,
    queryFn: async () => {
      try {
        return await authService.me();
      } catch {
        return null;
      }
    },
    staleTime: 0,
    refetchOnMount: "always",
  });
}

// mutations

/**
 * @hook useLogin
 * @description Mutation for user login. Sets auth state and redirects to dashboard on success.
 */
export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Pick<LoginFormValues, "email" | "password">) =>
      authService.login(data),

    onSuccess: (user) => {
      queryClient.setQueryData(ME_QUERY_KEY, user);
      toast.success(`Bem-vindo de volta, ${user.name}!`);
      window.location.href = "/";
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Falha no login. Tente novamente."));
    },
  });
}

/**
 * @hook useRegister
 * @description Mutation for user registration. Sets auth state and redirects to dashboard on success.
 */
export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      data: Pick<RegisterFormValues, "name" | "email" | "password">,
    ) => authService.register(data),

    onSuccess: (user) => {
      queryClient.setQueryData(ME_QUERY_KEY, user);
      toast.success(`Bem-vindo ao TaskFlow, ${user.name}!`);
      window.location.href = "/";
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error, "Falha no cadastro. Tente novamente."),
      );
    },
  });
}

/**
 * @hook useLogout
 * @description Mutation for user logout. Clears auth state and redirects to login page.
 */
export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authService.logout(),

    onSuccess: () => {
      queryClient.setQueryData(ME_QUERY_KEY, null);
      router.push("/login");
    },

    onError: () => {
      queryClient.setQueryData(ME_QUERY_KEY, null);
      router.push("/login");
    },
  });
}

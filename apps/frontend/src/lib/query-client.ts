import { QueryClient } from "@tanstack/react-query";

/**
 * @constant queryClient
 * @description TanStack Query client with 60s staleTime and retry disabled for predictable behavior.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // consider data fresh for 1 minute — avoids redundant re-fetches on mount.
      staleTime: 60 * 1000,
      retry: false,
    },
  },
});

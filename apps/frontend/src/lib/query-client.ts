import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // consider data fresh for 1 minute — avoids redundant re-fetches on mount.
      staleTime: 60 * 1000,
      retry: false,
    },
  },
});

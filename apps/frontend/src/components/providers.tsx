"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/modules/auth/auth-provider";
import { Toaster } from "@/components/ui/sonner";
import { useState } from "react";
import { ThemeProvider } from "next-themes";

/**
 * @component Providers
 * @description Root providers wrapper: TanStack Query, Auth, Theme, and Toast notifications.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  // create the queryclient inside the component
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: false,
          },
        },
      }),
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
        <Toaster richColors position="top-right" />
      </QueryClientProvider>
    </ThemeProvider>
  );
}

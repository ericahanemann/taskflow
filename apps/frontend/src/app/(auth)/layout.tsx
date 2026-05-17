"use client";

import { useCurrentUser } from "@/modules/auth/auth-provider";
import { AuthHeroCard } from "@/modules/auth/components/auth-hero-card";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

/**
 * @component AuthLayout
 * @description Protects auth routes and renders the split auth layout.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useCurrentUser();
  const router = useRouter();

  useEffect(() => {
    // if already logged in, redirect to dashboard
    if (!isLoading && user) {
      router.replace("/");
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
        Verificando sessao...
      </div>
    );
  }

  // if user is logged in, don't show auth pages while redirecting
  if (user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Redirecionando...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Left card is hidden on mobile/tablet */}
      <div className="hidden w-1/2 items-center justify-center px-4 py-0 lg:flex">
        <AuthHeroCard />
      </div>
      {/* Right: form */}
      <div className="flex w-full items-center justify-center bg-background px-4 py-0 lg:w-1/2">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}

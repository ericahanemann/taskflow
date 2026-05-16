"use client";

import { useCurrentUser } from "@/modules/auth/auth-provider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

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
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}

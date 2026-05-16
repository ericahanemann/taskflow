"use client";

import { useCurrentUser } from "@/modules/auth/auth-provider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useCurrentUser();
  const router = useRouter();

  useEffect(() => {
    // undefined = still loading, do nothing yet.
    // null = query resolved, no session - redirect.
    if (!isLoading && user === null) {
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  if (isLoading || user === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
}

"use client";

import { useCurrentUser } from "@/modules/auth/auth-provider";
import { useLogout } from "@/hooks/use-auth";
import { AppSidebar } from "@/components/app-sidebar";
import { LoadingScreen } from "@/components/loading-screen";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { BarChart3, KanbanSquare, Loader2, LogOut } from "lucide-react";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Dashboard",
    icon: BarChart3,
  },
  {
    href: "/board",
    label: "Quadro",
    icon: KanbanSquare,
  },
] as const;

function isActivePath(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname.startsWith(href);
}

/**
 * @component ProtectedLayout
 * @description Layout wrapper for authenticated routes. Validates session, redirects unauthenticated users, and renders sidebar + main content.
 */
export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useCurrentUser();
  const logoutMutation = useLogout();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // undefined = still loading, do nothing yet.
    // null = query resolved, no session - redirect.
    if (!isLoading && user === null) {
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  if (isLoading || user === undefined) {
    return <LoadingScreen message="Verificando sessao..." />;
  }

  if (!user) {
    return <LoadingScreen message="Redirecionando para o login..." />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      <AppSidebar user={user} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="border-b bg-background/80 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex items-center justify-between gap-2">
            <p className="logo-font text-base">TaskFlow</p>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="border-destructive"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
            >
              {logoutMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogOut className="size-4" />
              )}
              Sair
            </Button>
          </div>

          <nav className="mt-3 flex gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActivePath(pathname, item.href);

              return (
                <Button
                  key={item.href}
                  asChild
                  variant={active ? "secondary" : "ghost"}
                  size="sm"
                  className="justify-start"
                >
                  <Link href={item.href}>
                    <Icon className="size-4" />
                    {item.label}
                  </Link>
                </Button>
              );
            })}
          </nav>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

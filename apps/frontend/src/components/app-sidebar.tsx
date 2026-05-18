"use client";

import { useLogout } from "@/hooks/use-auth";
import type { User } from "@/modules/auth/auth.service";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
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

interface AppSidebarProps {
  user: User;
}

/**
 * @component AppSidebar
 * @description Main navigation sidebar for protected routes. Shows logo, navigation links, theme toggle, user info, and logout action.
 */
export function AppSidebar({ user }: AppSidebarProps) {
  const logoutMutation = useLogout();
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 overflow-y-auto border-r bg-background p-4 md:flex md:flex-col">
      <div className="flex items-center justify-between gap-2">
        <p className="logo-font text-lg">TaskFlow</p>
        <ThemeToggle />
      </div>

      <Separator className="my-4" />

      <nav className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActivePath(pathname, item.href);

          return (
            <Button
              key={item.href}
              asChild
              variant={active ? "secondary" : "ghost"}
              className={cn("w-full justify-start", active && "font-semibold")}
            >
              <Link href={item.href}>
                <Icon className="size-4" />
                {item.label}
              </Link>
            </Button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <Separator />

        <div className="rounded-lg border bg-muted/50 p-3">
          <p className="text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full justify-center border-white bg-transparent text-destructive hover:bg-destructive/10 hover:text-destructive"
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
    </aside>
  );
}

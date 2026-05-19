"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

/**
 * @component ThemeToggle
 * @description Button to toggle between dark and light theme using next-themes.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  const isHydrated = resolvedTheme !== undefined;
  const isDark = resolvedTheme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
      title={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
      disabled={!isHydrated}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      <span className={isHydrated ? "visible" : "invisible"}>
        {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
      </span>
    </Button>
  );
}

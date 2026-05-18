import { cn } from "@/lib/utils";

interface LoadingScreenProps {
  message?: string;
  className?: string;
}

/**
 * @component LoadingScreen
 * @description Fullscreen loading state with pulsing TaskFlow logo and optional message.
 */
export function LoadingScreen({
  message = "Carregando...",
  className,
}: LoadingScreenProps) {
  return (
    <div
      className={cn(
        "flex min-h-screen flex-col items-center justify-center gap-4 bg-background",
        className,
      )}
    >
      <div className="animate-pulse">
        <p className="logo-font text-4xl tracking-wide text-neon">TaskFlow</p>
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

import { cn } from "@/lib/utils";

/** Wordmark only: the name "Escro", optionally followed by a muted subtitle. */
export function Brand({ subtitle, subtitleClassName }: { subtitle?: string; subtitleClassName?: string }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className="text-base font-semibold tracking-tight">Escro</span>
      {subtitle && <span className={cn("text-sm text-muted-foreground", subtitleClassName)}>{subtitle}</span>}
    </span>
  );
}

import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/** Own simple mark (not the Escro logo): line icon in a light circle + name. */
export function Brand({
  subtitle,
  subtitleClassName,
}: {
  subtitle?: string;
  subtitleClassName?: string;
}) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className="flex size-8 items-center justify-center rounded-full bg-secondary text-accent"
      >
        <ShieldCheck className="size-4" />
      </span>
      <span className="text-base font-semibold tracking-tight">Escro</span>
      {subtitle && (
        <span
          className={cn("text-sm text-muted-foreground", subtitleClassName)}
        >
          {subtitle}
        </span>
      )}
    </span>
  );
}

import { Badge } from "@/components/ui/badge";
import type { LinkState } from "@/lib/cases";

const states: Record<LinkState, { label: string; variant: "muted" | "outline" | "destructive" | "success" }> = {
  none: { label: "Bez odkazu", variant: "muted" },
  active: { label: "Čeká na vyplnění", variant: "outline" },
  expired: { label: "Odkaz vypršel", variant: "destructive" },
  submitted: { label: "Odesláno", variant: "success" },
};

export function PartyStateBadge({ state }: { state: LinkState }) {
  return <Badge variant={states[state].variant}>{states[state].label}</Badge>;
}

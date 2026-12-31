import { Badge } from "@/components/ui/badge";
import type { Party } from "@/db/schema";

export type PartyFillState = "waiting" | "draft" | "submitted";

/** How far a party got with its form: not started, started (draft saved) or submitted. */
export function partyFillState(party: Pick<Party, "submittedAt"> & { hasDraft: boolean }): PartyFillState {
  if (party.submittedAt) return "submitted";
  return party.hasDraft ? "draft" : "waiting";
}

const states: Record<PartyFillState, { label: string; variant: "muted" | "warning" | "success" }> = {
  waiting: { label: "Čeká", variant: "muted" },
  draft: { label: "Rozpracováno", variant: "warning" },
  submitted: { label: "Odesláno", variant: "success" },
};

export function PartyStateBadge({ state }: { state: PartyFillState }) {
  return <Badge variant={states[state].variant}>{states[state].label}</Badge>;
}

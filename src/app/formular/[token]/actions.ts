"use server";

import { resolvePartyLink, savePartyDraft, submitPartyForm, type DraftSaveResult } from "@/lib/cases";
import { verifyAddress } from "@/lib/ruian";
import { mapAddresses, sanitizeDraft, validatePartyForm, type FieldErrors, type StepId } from "@/lib/validation/party";

// The token is the only credential: every action resolves it again and never trusts the client's side or step.

export async function saveDraft(token: unknown, values: unknown): Promise<{ status: DraftSaveResult }> {
  if (typeof token !== "string") return { status: "invalid" };
  return { status: await savePartyDraft(token, sanitizeDraft(values)) };
}

export type SubmitState =
  | { status: "submitted" | "duplicate"; submittedAt: string }
  | { status: "invalid" | "expired" | "revoked" }
  | { status: "error"; errors: FieldErrors; step: StepId };

export async function submitForm(token: unknown, values: unknown): Promise<SubmitState> {
  if (typeof token !== "string") return { status: "invalid" };
  const link = await resolvePartyLink(token);
  if (link.state === "submitted") return { status: "duplicate", submittedAt: link.submittedAt.toISOString() };
  if (link.state !== "active") return { status: link.state };

  const result = validatePartyForm(link.side, sanitizeDraft(values));
  if (!result.ok) return { status: "error", errors: result.errors, step: result.step };

  // Addresses picked from RÚIAN are re-checked here; forged codes or an outage leave them unverified.
  const data = await mapAddresses(result.data, verifyAddress);
  const submitted = await submitPartyForm(token, data);
  return "submittedAt" in submitted
    ? { status: submitted.status, submittedAt: submitted.submittedAt.toISOString() }
    : { status: submitted.status };
}
